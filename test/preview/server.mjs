// Dev-only preview server: serves the built client bundle inside a minimal standalone harness and
// answers /api/github-lite from the real GithubLite service (with the mock gh CLI) so the UI can be
// reviewed without touching the live DSH page. Never part of the installed plugin runtime.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GithubLite } from '../../lib/github.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const previewDir = path.join(root, 'test', '.tmp-preview');
const WORKSPACE = path.resolve(root, '..');
const PLUGIN_DIR = root;
const PORT = Number(process.env.GHL_PREVIEW_PORT || 54799);
process.env.MOCK_GH_LOG = path.join(previewDir, 'mock-gh-writes.jsonl');

const registry = { list: () => [{ id: 'ws1', title: 'workspace', path: WORKSPACE }] };
const ctx = { get(name) { return name === 'workspaceRegistry' ? registry : undefined; } };
const cfg = {
  ghPath: path.join(root, 'test', 'mock-gh.cmd'), gitPath: 'git', readOnly: false, approvalMode: 'high',
  auditEnabled: true, auditMaxMB: 4, dataDir: path.join(previewDir, 'data'),
};
const service = new GithubLite(ctx, cfg);

// Seed a few audit records for the preview (in the preview temp dir, not the real DSH data dir).
service.audit.clear({});
const seed = [
  { tool: 'github_pr', action: 'merge', risk: 'high', decision: 'approved', outcome: 'ok', repo: 'octocat/hello-world', workspace: WORKSPACE, cwd: PLUGIN_DIR, args: { action: 'merge', pr_number: 9, merge_method: 'squash', delete_branch: true, repo: 'octocat/hello-world' } },
  { tool: 'github_pr', action: 'comment', risk: 'write', decision: null, outcome: 'ok', repo: 'octocat/hello-world', workspace: WORKSPACE, cwd: PLUGIN_DIR, args: { action: 'comment', pr_number: 9, body: 'LGTM — thanks for the fix!', repo: 'octocat/hello-world' } },
  { tool: 'github_label', action: 'delete', risk: 'high', decision: 'rejected', outcome: 'error', error: 'APPROVAL_REJECTED: 用户拒绝了这次操作', repo: 'octocat/hello-world', workspace: WORKSPACE, cwd: PLUGIN_DIR, args: { action: 'delete', name: 'stale', repo: 'octocat/hello-world' } },
];
for (const [i, s] of seed.entries()) {
  service.audit.record(s);
  // spacing so relative times look natural
}
// give records slightly different timestamps/ids for UI (editing the preview file only)
try {
  const f = service.audit.filePath;
  const rows = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const now = Date.now();
  rows.forEach((r, i) => { r.ts = now - [3 * 60000, 42 * 60000, 3 * 3600000][i % 3]; r.id = ['a1b2c3d4e5f6', 'b2c3d4e5f6a7', 'c3d4e5f6a7b8'][i % 3]; });
  fs.writeFileSync(f, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');
} catch (err) { console.warn('seed timestamps failed', err.message); }

function auditList(params) {
  const ws = params.workspace || null;
  return service.audit.list({ workspace: ws, cwd: params.cwd });
}

async function runOp(op, p) {
  switch (op) {
    case 'overview': return service.getOverview({ force: p.force === true });
    case 'repo': return service.getRepoOverview({ cwd: p.cwd, relativePath: p.relativePath, force: p.force === true });
    case 'commits': return service.getCommits({ cwd: p.cwd, relativePath: p.relativePath, skip: p.skip, limit: p.limit });
    case 'pr': return service.getPrDetail({ repo: p.repo, number: p.number });
    case 'issue': return service.getIssueDetail({ repo: p.repo, number: p.number });
    case 'run': return service.getRunDetail({ repo: p.repo, id: p.id });
    case 'run-log': return service.getFailedLog({ repo: p.repo, id: p.id });
    case 'commit': return service.getCommitDetail({ cwd: p.cwd, relativePath: p.relativePath, sha: p.sha });
    case 'file-diff': return service.getFileDiff({ cwd: p.cwd, relativePath: p.relativePath, path: p.path, sha: p.sha, staged: p.staged === true });
    case 'orgs': return service.getOrgs();
    case 'org': return service.getOrgOverview(p.org);
    case 'switch-branch': return { preview: true, branch: p.branch, files: [], ahead: 0, behind: 0 };
    case 'audit': return auditList(p);
    case 'audit-delete': return { removed: service.audit.remove(p.ids) };
    case 'audit-clear': return { cleared: service.audit.clear({ cwd: p.scope === 'workspace' ? p.cwd : undefined }) };
    case 'config-get': return {
      config: { ghPath: service.cfg.ghPath, readOnly: false, approvalMode: 'high', auditEnabled: true, auditMaxMB: 4 },
      auditFile: service.audit.filePath, ghResolved: service.gh.ghPath, ghSource: service.gh.ghSource, version: '1.0.1',
    };
    case 'config-set': return { saved: true, preview: true };
    default: return null;
  }
}

const MIME = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
function sendFile(res, file, extraHeaders = {}) {
  try {
    const buf = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...extraHeaders });
    res.end(buf);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found: ' + file); }
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'POST' && u.pathname === '/api/github-lite') {
      let raw = ''; for await (const chunk of req) raw += chunk;
      let body = {}; try { body = JSON.parse(raw || '{}'); } catch { /* ignore */ }
      console.log('[preview] op', body.op, JSON.stringify({ cwd: body.cwd, relativePath: body.relativePath, sha: body.sha, path: body.path, skip: body.skip }).slice(0, 160));
      try {
        const data = await runOp(String(body.op || ''), body);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, data }));
      } catch (err) {
        console.error('[preview] op', body.op, 'failed:', err && err.message);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: { code: err && err.code || 'error', message: err && err.message || String(err), hint: err && err.hint || '' } }));
      }
      return;
    }
    if (u.pathname === '/') return sendFile(res, path.join(here, 'index.html'));
    if (u.pathname === '/harness.css' || u.pathname === '/harness.js' || u.pathname === '/loader-bootstrap.js') return sendFile(res, path.join(here, u.pathname.slice(1)));
    if (u.pathname === '/client.js') return sendFile(res, path.join(root, 'client.js'));
    if (u.pathname.startsWith('/react/')) return sendFile(res, path.join(previewDir, 'react', path.basename(u.pathname)));
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found');
  } catch (err) {
    console.error('[preview] server error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('error: ' + (err && err.message));
  }
});
server.listen(PORT, '127.0.0.1', () => console.log(`[preview] http://127.0.0.1:${PORT}/  workspace=${WORKSPACE}`));
