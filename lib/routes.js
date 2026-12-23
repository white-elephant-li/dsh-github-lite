/**
 * Web UI API: a single owner-only JSON endpoint `/api/github-lite`.
 * The browser posts { op, ...params }; every op maps to a GithubLite service method.
 */
import { GhError } from './gh.js';
import { GitError } from './git.js';

const STATUS_TEXT = {
  401: 'DSH 登录已失效，请重新连接',
  403: '当前身份无权访问 GitHub 工作台（仅宿主所有者可用）',
  503: 'DSH 认证服务暂不可用，请稍后重试',
};

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readJson(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new GhError('请求体过大', 'bad-request', ''));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolve({});
      try {
        const v = JSON.parse(text);
        resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {});
      } catch {
        reject(new GhError('请求体不是合法 JSON', 'bad-request', ''));
      }
    });
    req.on('error', reject);
  });
}

function admission(ctx, req, peer) {
  try {
    if (peer === undefined) {
      const connection = ctx.get('connection');
      if (!connection || typeof connection.admit !== 'function') return 503;
      const result = connection.admit(req);
      if (result && 'rejection' in result) {
        return result.rejection === 401 || result.rejection === 403 ? result.rejection : 503;
      }
      peer = result?.peer;
    }
    if (!peer?.principal || !peer?.signal) return 503;
    if (peer.signal.aborted !== false) return 401;
    return peer.principal.kind === 'owner' ? 0 : 403;
  } catch {
    return 503;
  }
}

const CONFIG_KEYS = {
  ghPath: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300,
  readOnly: (v) => typeof v === 'boolean',
  approvalMode: (v) => ['high', 'all', 'off'].includes(v),
  auditEnabled: (v) => typeof v === 'boolean',
  auditMaxMB: (v) => Number.isFinite(Number(v)) && Number(v) >= 1 && Number(v) <= 64,
};

export function registerRoutes(c, webServer, service, ctx) {
  const runOp = async (op, p) => {
    switch (op) {
      case 'overview': return service.getOverview({ force: p.force === true });
      case 'repo': return service.getRepoOverview({ cwd: p.cwd, relativePath: p.relativePath, force: p.force === true });
      case 'switch-branch': return service.switchBranch({ cwd: p.cwd, relativePath: p.relativePath, branch: p.branch });
      case 'commits': return service.getCommits({ cwd: p.cwd, relativePath: p.relativePath, skip: p.skip, limit: p.limit });
      case 'pr': return service.getPrDetail({ repo: p.repo, number: p.number });
      case 'issue': return service.getIssueDetail({ repo: p.repo, number: p.number });
      case 'run': return service.getRunDetail({ repo: p.repo, id: p.id });
      case 'run-log': return service.getFailedLog({ repo: p.repo, id: p.id });
      case 'commit': return service.getCommitDetail({ cwd: p.cwd, relativePath: p.relativePath, sha: p.sha });
      case 'file-diff': return service.getFileDiff({ cwd: p.cwd, relativePath: p.relativePath, path: p.path, sha: p.sha, staged: p.staged === true });
      case 'orgs': return service.getOrgs();
      case 'org': return service.getOrgOverview(p.org);
      case 'audit': {
        const ws = p.workspace || null;
        return service.audit.list({ workspace: ws, cwd: p.cwd, filter: p.filter });
      }
      case 'audit-delete': return { removed: service.audit.remove(p.ids) };
      case 'audit-clear': return { cleared: service.audit.clear({ cwd: p.scope === 'workspace' ? p.cwd : undefined }) };
      case 'config-get': return {
        config: {
          ghPath: service.cfg.ghPath, readOnly: service.cfg.readOnly === true, approvalMode: service.cfg.approvalMode,
          auditEnabled: service.cfg.auditEnabled !== false, auditMaxMB: service.cfg.auditMaxMB,
        },
        auditFile: service.audit.filePath,
        ghResolved: service.gh.ghPath,
        ghSource: service.gh.ghSource,
        version: '1.0.1',
      };
      case 'config-set': {
        const patch = p.patch && typeof p.patch === 'object' ? p.patch : {};
        const clean = {};
        for (const [k, v] of Object.entries(patch)) {
          const check = CONFIG_KEYS[k];
          if (!check) throw new GhError(`不支持的配置项：${k}`, 'bad-request', '');
          const value = k === 'auditMaxMB' ? Number(v) : v;
          if (!check(value)) throw new GhError(`配置项 ${k} 的值不合法`, 'bad-request', '');
          clean[k] = value;
        }
        const entry = ctx?.fiber?.entry;
        const editor = ctx.get('configEditor');
        if (!entry || !editor || typeof editor.edit !== 'function') {
          throw new GhError('当前 profile 不支持写入插件配置（configEditor 不可用）', 'config-unavailable', '请直接在 profile 的 cordis 配置中修改 github-lite 行。');
        }
        await editor.edit(entry, (current) => ({ ...current, ...clean }));
        service.clearCache();
        return { saved: true, reloading: true, patch: clean };
      }
      default:
        throw new GhError(`未知操作：${String(op || '')}`, 'bad-request', '');
    }
  };

  const handler = async (req, res, peer) => {
    const denied = admission(ctx, req, peer);
    if (denied) {
      req.resume?.();
      sendJson(res, denied, { ok: false, error: { code: denied === 401 ? 'unauthorized' : denied === 403 ? 'forbidden' : 'unavailable', message: STATUS_TEXT[denied], hint: '' } });
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: '仅支持 POST', hint: '' } });
      return;
    }
    let body;
    try {
      body = await readJson(req);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: { code: 'bad-request', message: err.message, hint: '' } });
      return;
    }
    try {
      const data = await runOp(String(body.op || ''), body);
      sendJson(res, 200, { ok: true, data });
    } catch (err) {
      if (err instanceof GhError || err instanceof GitError) {
        sendJson(res, 200, { ok: false, error: { code: err.code || 'error', message: err.message, hint: err.hint || '' } });
      } else {
        service.log(`API ${body.op} 失败：${err?.stack || err}`);
        sendJson(res, 500, { ok: false, error: { code: 'internal', message: `内部错误：${err?.message || err}`, hint: '' } });
      }
    }
  };

  if (typeof c.effect === 'function') {
    c.effect(() => webServer.register({ kind: 'exact', path: '/api/github-lite', auth: 'required', handler }), 'github-lite: api route');
  } else {
    webServer.register({ kind: 'exact', path: '/api/github-lite', auth: 'required', handler });
  }
}

export async function runGhCommand(service, cfg, rawInput) {
  const parts = String(rawInput || '').trim().split(/\s+/).filter(Boolean);
  const sub = (parts[0] || 'status').toLowerCase();
  if (sub === 'help' || sub === '-h' || sub === '--help') {
    return [
      '/gh status  — 诊断 gh 安装/登录、当前工作区仓库与待办概览',
      '/gh help    — 显示本帮助',
      '',
      '更多能力请在对话中直接让 Agent 使用 github_pr / github_issue / github_run / github_repo 等工具，或打开左侧 GitHub 工作台。',
    ].join('\n');
  }
  if (sub !== 'status') return `未知子命令 "${sub}"。用法：/gh status | /gh help`;
  const resolved = service.gh.ghPath;
  const sourceLabel = { PATH: 'PATH', fallback: '自动发现', config: '配置路径' }[service.gh.ghSource] || '未找到';
  const resolvedNote = resolved && resolved !== cfg.ghPath ? `（解析为 ${resolved} · ${sourceLabel}）` : `（${sourceLabel}）`;
  const lines = [`dsh-github-lite v1.0.1 · ghPath=${cfg.ghPath}${resolvedNote} · readOnly=${cfg.readOnly ? 'on' : 'off'} · approval=${cfg.approvalMode}`];
  try {
    const ver = await service.gh.run(['--version'], { allowFailure: true });
    lines.push(`gh: ${(ver.stdout || ver.stderr || '').split(/\r?\n/)[0] || '未知'}`);
  } catch (err) {
    lines.push(`gh: 未检测到（${err.message}）`);
    return lines.join('\n');
  }
  const auth = await service.gh.run(['auth', 'status'], { allowFailure: true });
  lines.push(`登录: ${(auth.stdout || auth.stderr || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2).join(' | ') || '未知'}`);
  try {
    const acc = await service.account();
    lines.push(`账号: @${acc.login}${acc.name ? `（${acc.name}）` : ''}`);
  } catch (err) {
    lines.push(`账号: 读取失败 — ${err.message}`);
  }
  try {
    const ws = service.listWorkspaces();
    lines.push(`工作区: ${ws.length} 个`);
    const scan = await service.scanWorkspaces();
    for (const w of scan.slice(0, 8)) {
      if (w.isGit) lines.push(`  · ${w.title}: ${w.repo || '本地 Git（未关联 GitHub）'} @ ${w.branch || 'detached'} · 改动 ${w.dirty}`);
      else lines.push(`  · ${w.title}: ${w.localRepoCount} 个本地仓库${w.complete ? '' : '（扫描不完整）'}`);
    }
  } catch (err) {
    lines.push(`工作区: 读取失败 — ${err.message}`);
  }
  try {
    const ov = await service.getOverview();
    lines.push(`待办: 我创建的开放 PR ${ov.pulls.length} · 指派给我的 Issue ${ov.issues.filter((i) => i.assigned).length}`);
  } catch { /* keep the rest */ }
  return lines.join('\n');
}
