/**
 * dsh-github-lite — Host entry.
 *
 * Registers:
 *  - Agent tools (PR / Issue / Actions / Repo / Release / Label / Secret / Status / API / Help)
 *  - a `tools/pre-execute` approval hook using the official `ctx.approval` service (when present)
 *  - a `tools/result` audit hook for write actions
 *  - the owner-only Web UI API (/api/github-lite)
 *  - the /gh slash command
 *
 * No npm dependencies; all GitHub access reuses the local `gh` login.
 */
import { GhError } from './lib/gh.js';
import { GithubLite } from './lib/github.js';
import { buildTools, classifyRisk, isWriteCall } from './lib/tools.js';
import { registerRoutes, runGhCommand } from './lib/routes.js';

export const name = 'dsh-github-lite';
export const inject = ['tools'];

const DEFAULTS = {
  ghPath: 'gh',
  gitPath: 'git',
  defaultTimeoutMs: 30000,
  maxOutputChars: 24000,
  defaultListLimit: 20,
  cacheTtlMs: 15000,
  readOnly: false,
  approvalMode: 'high',
  auditEnabled: true,
  auditMaxMB: 4,
  proxyUrl: '',
  dataDir: '',
};

export function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cfg = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (src[key] !== undefined && src[key] !== null) cfg[key] = src[key];
  }
  cfg.ghPath = String(cfg.ghPath || 'gh');
  cfg.gitPath = String(cfg.gitPath || 'git');
  cfg.readOnly = cfg.readOnly === true;
  cfg.approvalMode = ['high', 'all', 'off'].includes(cfg.approvalMode) ? cfg.approvalMode : 'high';
  cfg.auditEnabled = cfg.auditEnabled !== false;
  cfg.auditMaxMB = Math.min(64, Math.max(1, Number(cfg.auditMaxMB) || 4));
  cfg.defaultTimeoutMs = Math.max(1000, Number(cfg.defaultTimeoutMs) || 30000);
  cfg.maxOutputChars = Math.max(1000, Number(cfg.maxOutputChars) || 24000);
  cfg.defaultListLimit = Math.min(100, Math.max(1, Number(cfg.defaultListLimit) || 20));
  cfg.cacheTtlMs = Math.max(1000, Number(cfg.cacheTtlMs) || 15000);
  return cfg;
}

function resolveEffectivePolicy(approval, agent) {
  try {
    const session = agent?.session;
    if (!session || typeof approval?.overrideOf !== 'function') return undefined;
    const override = approval.overrideOf(session);
    if (override === 'ask' || override === 'never') return override;
    const configured = approval?.config?.policy;
    return configured === 'ask' || configured === 'never' ? configured : undefined;
  } catch {
    return undefined;
  }
}

function clipReason(text, max = 1000) {
  const s = String(text || '').replace(/\r/g, '');
  return s.length <= max ? s : s.slice(0, max - 2) + '……';
}

function approvalReason(tool, args) {
  const action = String(args.action || (tool === 'github_api' ? String(args.method || 'GET').toUpperCase() : ''));
  const num = args.pr_number ?? args.issue_number ?? args.run_id ?? '';
  const target = `${tool} · ${action}${num !== '' ? ` #${num}` : ''}${args.repo ? ` · ${args.repo}` : ''}`;
  const lines = [`即将执行：${target}`];
  if (args.title) lines.push(`标题：${String(args.title).slice(0, 200)}`);
  const body = args.body ?? args.notes ?? args.comment ?? args.description ?? args.message;
  if (body) lines.push(`正文：${String(body).replace(/\s+/g, ' ').slice(0, 400)}`);
  if (tool === 'github_issue' && action === 'close' && args.reason) lines.push(`关闭原因：${args.reason}`);
  if (tool === 'github_pr' && action === 'merge') lines.push(`合并方式：${args.merge_method || 'merge'}${args.delete_branch ? '（并删除源分支）' : ''}`);
  if (tool === 'github_label' && action === 'delete') lines.push(`将删除标签：${args.name || ''}（会影响已关联的 Issue/PR）`);
  if (tool === 'github_release' && action === 'delete') lines.push(`将删除 Release：${args.tag || ''}${args.cleanup_tag ? '（并清理 Git Tag）' : ''}`);
  if (tool === 'github_pr' && action === 'checkout' && args.force) lines.push('注意：将强制覆盖本地工作区改动。');
  lines.push('这是通过 dsh-github-lite 发给 GitHub 的真实写操作。批准执行一次，或拒绝。');
  return clipReason(lines.join('\n'));
}

/** Copy of tool arguments that is safe to persist in the local audit log (never keep secret material). */
export function sanitizeAuditArgs(tool, args) {
  const a = args && typeof args === 'object' ? args : {};
  if (tool === 'github_secret' && String(a.action) === 'set' && a.value !== undefined) {
    return { ...a, value: '***' };
  }
  return a;
}

export function apply(ctx, rawConfig = {}) {
  const cfg = normalizeConfig(rawConfig);
  const service = new GithubLite(ctx, cfg);

  /** callId → decision recorded when the approval prompt was answered. */
  const decisions = new Map();
  /** callIds approved through the host approval dialog; bypasses confirm:true once. */
  const approved = new Set();
  service.wasApproved = (callId) => typeof callId === 'string' && approved.has(callId);

  ctx.provide?.('githubLite', service);

  // ---------------------------------------------------------------- tools
  const tools = buildTools(service, cfg);
  for (const tool of tools) ctx.tools.register(tool);
  if (cfg.readOnly) console.log('[dsh-github-lite] readOnly=true：已从工具枚举中移除写操作与 github_api。');

  // ---------------------------------------------------------------- approval gate
  ctx.on('tools/pre-execute', async (exec, next) => {
    const tool = String(exec?.name || '');
    if (!tool.startsWith('github_')) return next();
    const args = exec?.arguments && typeof exec.arguments === 'object' ? exec.arguments : {};
    let forwarded = false;
    const forward = () => { forwarded = true; return next(); };
    try {
      if (!isWriteCall(tool, args)) return forward();
      const mode = cfg.approvalMode || 'high';
      if (mode === 'off') return forward();
      const risk = classifyRisk(tool, args);
      if (mode === 'high' && risk !== 'high') return forward();
      const approval = service.service('approval');
      if (!approval || typeof approval.request !== 'function') return forward();
      const policy = resolveEffectivePolicy(approval, exec?.agent);
      if (policy === 'never') return forward();
      if (exec?.signal?.aborted) return { kind: 'cancel' };
      const callId = typeof exec?.callId === 'string' ? exec.callId : '';
      const askedAt = Date.now();
      let outcome;
      try {
        outcome = await approval.request({
          agent: exec?.agent,
          toolName: tool,
          ...(callId ? { callId } : {}),
          reason: approvalReason(tool, args),
          ...(exec?.signal ? { signal: exec.signal } : {}),
        });
      } catch (err) {
        // No open turn / no answerer: do not kill the tool; its own confirm gate still protects high-risk actions.
        service.log(`审核请求失败，本次跳过审核：${err?.message || err}`);
        return forward();
      }
      const record = (decision) => { if (callId) decisions.set(callId, { decision, askedAt }); };
      if (outcome === 'allowed-once') {
        if (callId) approved.add(callId);
        record('approved');
        return forward();
      }
      if (outcome === 'rejected') {
        record('rejected');
        return {
          kind: 'deny',
          reason: '用户拒绝了这次 GitHub 写操作，执行已取消。不要重试同一动作；请先询问用户意图。',
          info: { name: 'ApprovalError', code: 'APPROVAL_REJECTED' },
        };
      }
      if (outcome === 'cancelled') {
        record('cancelled');
        return { kind: 'cancel' };
      }
      record('unavailable');
      return forward();
    } catch (err) {
      if (forwarded) throw err;
      service.log(`审核闸门异常，本次跳过审核：${err?.message || err}`);
      return next();
    }
  });

  // ---------------------------------------------------------------- audit hook
  ctx.on('tools/result', (exec, result) => {
    try {
      const tool = String(exec?.name || '');
      if (!tool.startsWith('github_')) return;
      const args = exec?.arguments && typeof exec.arguments === 'object' ? exec.arguments : {};
      const callId = typeof exec?.callId === 'string' ? exec.callId : '';
      const decision = callId ? decisions.get(callId)?.decision || null : null;
      if (callId) decisions.delete(callId);
      if (!isWriteCall(tool, args)) return;
      if (callId) approved.delete(callId);
      const failed = result?.isError === true || result?.error != null;
      let errMsg = null;
      if (failed) {
        errMsg = result?.error?.message || (typeof result?.error === 'string' ? result.error : '') || (Array.isArray(result?.content) ? result.content.map((b) => b?.text || '').join(' ').slice(0, 500) : '执行失败');
      }
      const cwd = service.resolveCwd(exec);
      const ws = service.workspaceForPath(cwd);
      service.audit.record({
        tool, action: String(args.action || (tool === 'github_api' ? String(args.method || 'GET').toUpperCase() : '')),
        repo: args.repo || (tool === 'github_label' ? '' : ''),
        workspace: ws?.path || cwd, cwd,
        risk: classifyRisk(tool, args) === 'high' ? 'high' : 'write',
        decision, outcome: failed ? 'error' : 'ok', error: errMsg,
        args: sanitizeAuditArgs(tool, args),
      });
    } catch (err) {
      service.log(`审计记录失败（不影响工具结果）：${err?.message || err}`);
    }
  });

  // ---------------------------------------------------------------- Web UI API
  ctx.inject(['webServer'], (c) => {
    try {
      registerRoutes(c, c.get('webServer'), service, ctx);
    } catch (err) {
      service.log(`注册 Web API 失败：${err?.message || err}`);
    }
  });

  // ---------------------------------------------------------------- /gh command
  ctx.inject(['commands'], (c) => {
    const commands = c.get('commands');
    if (!commands || typeof commands.register !== 'function') return;
    const register = () => commands.register({
      name: 'gh',
      description: 'GitHub 工作台：/gh status（诊断与概览）· /gh help',
      input: { hint: 'status | help' },
      async handler(inv) {
        try {
          const text = await runGhCommand(service, cfg, inv.rawInput);
          return { kind: 'success', text };
        } catch (err) {
          return { kind: 'error', text: err instanceof GhError ? err.message : `执行失败：${err?.message || err}` };
        }
      },
    });
    if (typeof c.effect === 'function') c.effect(register, 'github-lite: /gh command');
    else register();
  });

  if (typeof ctx.effect === 'function') {
    ctx.effect(() => () => {
      approved.clear();
      decisions.clear();
      service.clearCache();
    }, 'github-lite: lifecycle cleanup');
  }
}
