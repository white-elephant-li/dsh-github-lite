/**
 * Local write-action log. One JSONL file under ~/.dsh/data/dsh-github-lite/.
 * Deliberately simple: append per record, trim oldest records beyond the byte budget,
 * never send anything to a remote service.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes } from 'node:crypto';

export function dataDir(cfg = {}) {
  if (cfg.dataDir) return cfg.dataDir;
  const base = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return path.join(base, 'data', 'dsh-github-lite');
}

function summarize(tool, args) {
  const a = args || {};
  const num = a.pr_number ?? a.issue_number ?? a.number;
  const method = a.merge_method || a.method;
  const bits = [];
  if (tool === 'github_pr') {
    const map = {
      create: '创建 PR', edit: '编辑 PR', comment: '评论 PR', review: `提交 PR 审查（${a.review_decision || 'COMMENT'}）`,
      merge: `合并 PR #${num ?? ''}（${method || 'merge'}${a.delete_branch ? '，删源分支' : ''}）`,
      ready: a.undo ? 'PR 转回草稿' : 'PR 标记为可审阅', revert: '撤销 PR', update_branch: '更新 PR 分支',
      checkout: `检出 PR #${num ?? ''}`, close: '关闭 PR',
    };
    bits.push(map[a.action] || `PR ${a.action}`);
  } else if (tool === 'github_issue') {
    const map = { create: '创建 Issue', edit: '编辑 Issue', comment: `评论 Issue #${num ?? ''}`, close: `关闭 Issue #${num ?? ''}`, reopen: `重新打开 Issue #${num ?? ''}`, develop: `为 Issue #${num ?? ''} 创建开发分支` };
    bits.push(map[a.action] || `Issue ${a.action}`);
  } else if (tool === 'github_run') {
    bits.push({ rerun: '重跑失败的运行', cancel: '取消运行', trigger: `触发工作流 ${a.workflow || a.workflow_id || ''}` }[a.action] || `Actions ${a.action}`);
  } else if (tool === 'github_release') {
    bits.push({ create: `创建 Release ${a.tag || ''}`, upload: `上传 Release 资产 ${a.tag || ''}`, delete: `删除 Release ${a.tag || ''}`, download: `下载 Release 资产 ${a.tag || ''}` }[a.action] || `Release ${a.action}`);
  } else if (tool === 'github_label') {
    bits.push({ create: `创建标签 ${a.name || ''}`, edit: `编辑标签 ${a.name || ''}`, delete: `删除标签 ${a.name || ''}`, clone: `克隆标签（来自 ${a.source_repo || ''}）` }[a.action] || `标签 ${a.action}`);
  } else if (tool === 'github_secret') {
    bits.push({ set: `${a.kind === 'variable' ? '设置变量' : '设置密钥'} ${a.name || ''}`, delete: `删除${a.kind === 'variable' ? '变量' : '密钥'} ${a.name || ''}` }[a.action] || `密钥 ${a.action}`);
  } else if (tool === 'github_api') {
    bits.push(`API ${String(a.method || 'GET').toUpperCase()} ${String(a.endpoint || a.query || '').slice(0, 80)}`);
  } else {
    bits.push(`${tool} ${a.action || ''}`.trim());
  }
  const repo = a.repo || a.source_repo || '';
  return (bits.join(' · ') + (repo ? ` · ${repo}` : '')).trim();
}

function safeSlice(text, max = 4000) {
  const s = typeof text === 'string' ? text : JSON.stringify(text ?? null);
  if (s.length <= max) return { value: s, truncated: false };
  return { value: s.slice(0, max) + '…', truncated: true };
}

export function createAudit(cfg) {
  const dir = dataDir(cfg);
  const file = path.join(dir, 'audit.jsonl');
  let enabled = cfg.auditEnabled !== false;
  let maxBytes = Math.max(1, Number(cfg.auditMaxMB) || 4) * 1024 * 1024;
  let healthy = true;
  let lastError = null;

  function ensureDir() {
    fs.mkdirSync(dir, { recursive: true });
  }

  function readAllRaw() {
    try {
      if (!fs.existsSync(file)) return [];
      const text = fs.readFileSync(file, 'utf8');
      const out = [];
      let bad = 0;
      for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
          const rec = JSON.parse(line);
          if (rec && typeof rec === 'object' && rec.id) out.push(rec);
          else bad++;
        } catch { bad++; }
      }
      if (bad > 0) lastError = `已跳过 ${bad} 条损坏的记录`;
      else lastError = null;
      return out;
    } catch (err) {
      lastError = `读取操作记录失败：${err.message}`;
      healthy = false;
      return [];
    }
  }

  function writeAll(records) {
    ensureDir();
    const tmp = file + '.tmp';
    const body = records.map((r) => JSON.stringify(r)).join('\n') + (records.length ? '\n' : '');
    fs.writeFileSync(tmp, body, 'utf8');
    fs.renameSync(tmp, file);
  }

  function trimBudget() {
    try {
      if (!fs.existsSync(file)) return;
      const size = fs.statSync(file).size;
      if (size <= maxBytes) return;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
      let total = lines.reduce((n, l) => n + Buffer.byteLength(l) + 1, 0);
      let start = 0;
      while (start < lines.length && total > maxBytes * 0.75) {
        total -= Buffer.byteLength(lines[start]) + 1;
        start++;
      }
      const kept = [];
      for (let i = start; i < lines.length; i++) {
        try { kept.push(JSON.parse(lines[i])); } catch { /* skip corrupt tail line */ }
      }
      writeAll(kept);
    } catch (err) {
      lastError = `整理操作记录失败：${err.message}`;
    }
  }

  function record(entry) {
    if (!enabled) return null;
    try {
      ensureDir();
      const rec = {
        id: randomBytes(6).toString('hex'),
        ts: Date.now(),
        tool: entry.tool,
        action: entry.action || '',
        repo: entry.repo || '',
        workspace: entry.workspace || '',
        cwd: entry.cwd || '',
        risk: entry.risk === 'high' ? 'high' : 'write',
        summary: summarize(entry.tool, entry.args),
        decision: entry.decision || null,
        outcome: entry.outcome || 'ok',
        error: entry.error || null,
        args: safeSlice(entry.args),
      };
      fs.appendFileSync(file, JSON.stringify(rec) + '\n', 'utf8');
      trimBudget();
      healthy = true;
      return rec;
    } catch (err) {
      lastError = `写入操作记录失败：${err.message}`;
      healthy = false;
      return null;
    }
  }

  function list({ workspace, cwd, filter } = {}) {
    let records = readAllRaw();
    if (workspace) records = records.filter((r) => (cwd ? r.cwd === cwd : r.workspace === workspace) || r.workspace === workspace);
    if (filter === 'high') records = records.filter((r) => r.risk === 'high');
    records.sort((a, b) => b.ts - a.ts);
    return { records, enabled, maxBytes, healthy, lastError, total: records.length };
  }

  function remove(ids) {
    if (!Array.isArray(ids) || !ids.length) return 0;
    const set = new Set(ids.map(String));
    const records = readAllRaw();
    const kept = records.filter((r) => !set.has(r.id));
    writeAll(kept);
    return records.length - kept.length;
  }

  function clear({ cwd } = {}) {
    if (cwd) {
      const records = readAllRaw();
      const kept = records.filter((r) => r.cwd !== cwd);
      writeAll(kept);
      return records.length - kept.length;
    }
    try { if (fs.existsSync(file)) fs.writeFileSync(file, '', 'utf8'); } catch (err) { lastError = `清空失败：${err.message}`; }
    return -1;
  }

  function exportMarkdown(records) {
    const lines = ['# GitHub 操作记录', '', '| 时间 | 摘要 | 审核 | 结果 | 仓库 |', '| --- | --- | --- | --- | --- |'];
    const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const decisionText = { approved: '已批准', rejected: '已拒绝', cancelled: '已取消', unavailable: '无可用审核端' };
    for (const r of records) {
      lines.push(`| ${new Date(r.ts).toISOString()} | ${esc(r.summary)} | ${decisionText[r.decision] || '—'} | ${r.outcome === 'ok' ? '成功' : '失败'} | ${esc(r.repo)} |`);
    }
    return lines.join('\n') + '\n';
  }

  return {
    record, list, remove, clear, exportMarkdown, file,
    isEnabled: () => enabled,
    setEnabled(v) { enabled = !!v; },
    setMaxBytes(v) { maxBytes = Math.max(1, Number(v) || 4) * 1024 * 1024; },
    get filePath() { return file; },
  };
}
