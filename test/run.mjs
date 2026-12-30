/**
 * Host-side regression tests. Zero test framework: node test/run.mjs
 * Uses the bundled mock gh (no network, no GitHub login needed) and a temporary Git workspace.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ghl-test-'));
const workspace = path.join(tmp, 'workspace');
const appDir = path.join(workspace, 'demo-app');
fs.mkdirSync(path.join(workspace, 'plain-dir'), { recursive: true });
fs.mkdirSync(appDir, { recursive: true });

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
}
git(['init', '-b', 'main'], appDir);
git(['config', 'user.email', 'test@example.com'], appDir);
git(['config', 'user.name', 'Test User'], appDir);
git(['remote', 'add', 'origin', 'https://github.com/octocat/hello-world.git'], appDir);
fs.writeFileSync(path.join(appDir, 'README.md'), '# Demo app\n\nHello world.\n');
fs.writeFileSync(path.join(appDir, 'index.js'), 'export const answer = 42;\n');
git(['add', '.'], appDir);
git(['commit', '-m', 'feat: initial commit'], appDir);
fs.appendFileSync(path.join(appDir, 'README.md'), '\nUncommitted line.\n');
fs.writeFileSync(path.join(appDir, 'new-file.txt'), 'new file content\n');

const mockGh = path.join(ROOT, 'test', process.platform === 'win32' ? 'mock-gh.cmd' : 'mock-gh.sh');
const writeLog = path.join(tmp, 'mock-writes.jsonl');
process.env.MOCK_GH_LOG = writeLog;

const { normalizeConfig, sanitizeAuditArgs } = await import('../index.js');
const { resolveGhPath, ghFallbackCandidates, createGh, classifyGhError } = await import('../lib/gh.js');
const { GithubLite, extractFailureBlocks } = await import('../lib/github.js');
const { buildTools, classifyRisk, isWriteCall, requiresConfirm } = await import('../lib/tools.js');
const { runGhCommand } = await import('../lib/routes.js');
const { createAudit } = await import('../lib/audit.js');
const { discoverLocalRepos } = await import('../lib/git.js');

const cfg = normalizeConfig({
  ghPath: mockGh,
  gitPath: 'git',
  dataDir: path.join(tmp, 'data'),
  cacheTtlMs: 1000,
  auditEnabled: true,
  auditMaxMB: 2,
});
assert.equal(cfg.readOnly, false);
assert.equal(cfg.approvalMode, 'high');

const services = {
  workspaceRegistry: {
    list: () => [
      { id: 'w1', title: 'workspace', path: workspace, sessionIds: ['s1', 's2'] },
    ],
  },
};
const ctx = { get(name) { return services[name]; } };
const service = new GithubLite(ctx, cfg);

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ✓ ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err });
    console.log(`  ✗ ${name}\n    ${err?.stack || err}`);
  }
}

console.log('dsh-github-lite host tests');

await test('gh runner executes the mock CLI through the Windows shim', async () => {
  const r = await service.gh.run(['--version']);
  assert.match(r.stdout, /gh version 2\.70\.0/);
});

await test('gh resolution: PATH first, then well-known install locations, explicit path verbatim', async () => {
  // 1) A bare "gh" resolves through PATH when present (fake executable in a temp dir).
  const fakeBin = path.join(tmp, 'fakebin');
  fs.mkdirSync(fakeBin, { recursive: true });
  const fakeGh = path.join(fakeBin, process.platform === 'win32' ? 'gh.exe' : 'gh');
  fs.writeFileSync(fakeGh, '');
  const savedPath = process.env.PATH;
  try {
    process.env.PATH = fakeBin;
    const g = createGh({ ghPath: 'gh' });
    assert.equal(g.ghSource, 'PATH');
    assert.equal(g.ghPath, fakeGh);
    assert.equal(g.requestedGhPath, 'gh');
  } finally {
    process.env.PATH = savedPath;
  }
  // 2) An explicit path (contains a separator) is used verbatim, never rewritten.
  const explicitPath = path.join(tmp, 'custom', 'gh.exe');
  const explicit = resolveGhPath(explicitPath);
  assert.equal(explicit.source, 'config');
  assert.equal(explicit.path, explicitPath);
  // 3) GUI-launched hosts may inherit a PATH snapshot without the CLI on it. If gh is installed in a
  //    well-known location but missing from this process PATH, resolution must still find it.
  const existingFallback = ghFallbackCandidates().find((p) => fs.existsSync(p));
  const pathHasGh = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
    .some((d) => ['.exe', '.cmd', '.bat', ''].some((ext) => fs.existsSync(path.join(d.replace(/^"|"$/g, ''), 'gh' + ext))));
  const resolved = resolveGhPath('gh');
  if (existingFallback) {
    assert.notEqual(resolved.source, 'none', 'installed gh must be discoverable even when PATH lacks it');
    assert.ok(fs.existsSync(resolved.path), 'resolved gh path must exist');
    if (!pathHasGh) {
      assert.equal(resolved.source, 'fallback');
      assert.equal(resolved.path, existingFallback);
    }
  }
  assert.equal(resolveGhPath('definitely-not-an-installed-gh-binary').source, 'none');
  // A real "not logged in" message from gh must map to the auth guide, not to a generic failure.
  assert.equal(classifyGhError('You are not logged into any GitHub hosts. To log in, run: gh auth login', 1).code, 'gh-auth');
});

await test('overview aggregates account, workspaces, repos, pulls, issues', async () => {
  const ov = await service.getOverview({ force: true });
  assert.equal(ov.account.login, 'octocat');
  assert.equal(ov.authError, null);
  assert.ok(ov.repos.length >= 3);
  assert.ok(ov.pulls.length >= 1);
  assert.ok(ov.issues.length >= 2);
  const ws = ov.workspaces.find((w) => w.id === 'w1');
  assert.equal(ws.isGit, false);
  assert.equal(ws.localRepoCount, 1);
  assert.equal(ws.children[0].repo, 'octocat/hello-world');
  assert.equal(ws.complete, true);
});

await test('repo overview combines local git state with GitHub data', async () => {
  const r = await service.getRepoOverview({ cwd: workspace, force: true });
  assert.equal(r.repoName, 'octocat/hello-world');
  assert.equal(r.repo.nameWithOwner, 'octocat/hello-world');
  assert.equal(r.local.branch, 'main');
  assert.equal(r.local.files.length, 2);
  assert.ok(r.local.branches.some((b) => b.name === 'main' && b.current));
  assert.ok(r.local.commits.length >= 1);
  assert.equal(r.prs.length, 4);
  assert.equal(r.issues.length, 3);
  assert.equal(r.runs.length, 3);
  assert.equal(r.release.tagName, 'v1.2.0');
  assert.equal(r.errors.prs, null);
});

await test('repo overview rejects unregistered directories', async () => {
  await assert.rejects(() => service.getRepoOverview({ cwd: tmp }), (e) => e.code === 'forbidden-workspace');
});

await test('workspace registry: DSH 0.4 environments and DSH 0.3 path both resolve', async () => {
  // Legacy shape (DSH 0.3): Workspace.path.
  const legacy = service.listWorkspaces();
  assert.equal(legacy.length, 1);
  assert.equal(legacy[0].path, workspace);
  assert.deepEqual(legacy[0].paths, [workspace]);
  assert.equal(service.isRegisteredPath(appDir), true);
  assert.equal(service.isRegisteredPath(tmp), false);
  assert.equal(service.workspaceForPath(appDir).id, 'w1');
  assert.equal(service.resolveCwd({ agent: { id: 's1' } }), workspace);

  // DSH 0.4 shape: defaultEnvironmentId + environments store; a workspace may own several directories.
  const extraWorkspace = path.join(tmp, 'workspace-extra');
  const secondRepo = path.join(extraWorkspace, 'second-repo');
  fs.mkdirSync(secondRepo, { recursive: true });
  git(['init', '-b', 'main'], secondRepo);
  git(['config', 'user.email', 'test@example.com'], secondRepo);
  git(['config', 'user.name', 'Test User'], secondRepo);
  fs.writeFileSync(path.join(secondRepo, 'README.md'), '# Second repo\n');
  git(['add', '.'], secondRepo);
  git(['commit', '-m', 'feat: second repo'], secondRepo);

  const envId = 'env-1';
  const modernServices = {
    workspaceRegistry: {
      list: () => [{ id: 'w2', title: 'modern', defaultEnvironmentId: envId, sessionIds: ['s9'] }],
      environments: {
        mainDirectory: (id) => {
          if (id !== envId) throw new Error('unknown environment');
          return workspace;
        },
        get: (id) => (id === envId ? { id, resources: [{ kind: 'dir', path: workspace }, { kind: 'dir', path: extraWorkspace }] } : undefined),
      },
    },
    workingDirectory: {
      get: (session) => session?.cwd || path.join(workspace, 'demo-app'),
    },
  };
  const modernCtx = { get(name) { return modernServices[name]; } };
  const modern = new GithubLite(modernCtx, cfg);
  const list = modern.listWorkspaces();
  assert.equal(list.length, 1);
  assert.equal(list[0].path, workspace);
  assert.deepEqual(list[0].paths, [workspace, extraWorkspace]);
  assert.equal(modern.isRegisteredPath(secondRepo), true);
  assert.equal(modern.isRegisteredPath(tmp), false);
  const matched = modern.workspaceForPath(path.join(secondRepo, 'src'));
  assert.equal(matched.id, 'w2');
  assert.equal(matched.path, extraWorkspace);
  assert.equal(matched.workspacePath, workspace);
  // The Session's actual working directory is authoritative when the service provides it.
  assert.equal(modern.resolveCwd({ agent: { session: { cwd: secondRepo }, id: 'other' } }), secondRepo);
  // Without a Session object the workspace accounting still yields its main directory.
  assert.equal(modern.resolveCwd({ agent: { id: 's9' } }), workspace);
  const repo = await modern.getRepoOverview({ cwd: secondRepo, force: true });
  assert.equal(repo.local.root, secondRepo);
  assert.equal(repo.local.branch, 'main');
  assert.equal(repo.workspace.id, 'w2');
});

await test('PR detail returns files, checks, comments, reviews and diff', async () => {
  const d = await service.getPrDetail({ repo: 'octocat/hello-world', number: 131 });
  assert.equal(d.pr.number, 131);
  assert.equal(d.pr.isDraft, false);
  assert.equal(d.files.length, 4);
  assert.equal(d.checks.length, 3);
  assert.equal(d.checks[0].state, 'success');
  assert.equal(d.comments.length, 2);
  assert.equal(d.reviews.length, 2);
  assert.match(d.diff.patch, /diff --git a\/src\/rightbar\.ts/);
  assert.equal(d.diff.truncated, false);
});

await test('Issue detail returns markdown body and comments', async () => {
  const d = await service.getIssueDetail({ repo: 'octocat/hello-world', number: 12 });
  assert.equal(d.issue.title, 'Sidebar disappears when two repositories are open');
  assert.equal(d.comments.length, 2);
  assert.match(d.issue.body, /Steps to reproduce/);
});

await test('Run detail exposes jobs/steps and failure-anchored logs', async () => {
  const d = await service.getRunDetail({ repo: 'octocat/hello-world', id: 1122334456 });
  assert.equal(d.run.jobs.length, 3);
  assert.equal(d.run.jobs[1].steps[2].conclusion, 'failure');
  const log = await service.getFailedLog({ repo: 'octocat/hello-world', id: 1122334456 });
  assert.match(log.text, /FAIL/);
  assert.match(log.text, /AssertionError/);
  assert.equal(log.reason, 'anchors');
  assert.ok(log.blocks.length >= 1);
});

await test('failure extraction falls back to the tail when no anchor matches', async () => {
  const r = extractFailureBlocks('line one\nline two\nline three');
  assert.equal(r.reason, 'fallback-tail');
  assert.match(r.text, /line three/);
});

await test('local commit detail and file diff work without GitHub', async () => {
  const head = git(['rev-parse', 'HEAD'], appDir).trim();
  const c = await service.getCommitDetail({ cwd: workspace, sha: head });
  assert.equal(c.sha, head);
  assert.equal(c.files.length, 2);
  assert.match(c.subject, /initial commit/);
  assert.match(c.patch, /index\.js/);
  const d = await service.getFileDiff({ cwd: workspace, path: 'README.md' });
  assert.match(d.patch, /Uncommitted line/);
  const u = await service.getFileDiff({ cwd: workspace, path: 'new-file.txt' });
  assert.match(u.patch, /\+new file content/);
  const lg = await service.getCommits({ cwd: workspace, skip: 0, limit: 5 });
  assert.ok(lg.total >= 1, 'getCommits returns a total');
  assert.equal(lg.commits[0].sha, head, 'newest commit first');
  assert.ok(lg.commits[0].shortSha && lg.commits[0].subject, 'commit row has shortSha + subject');
});

await test('branch switch refuses a dirty worktree and succeeds after commit', async () => {
  await assert.rejects(() => service.switchBranch({ cwd: workspace, branch: 'feature/demo' }), (e) => e.code === 'dirty-worktree');
  git(['add', '.'], appDir);
  git(['commit', '-m', 'chore: hide test changes temporarily'], appDir);
  const created = git(['branch', 'feature/demo'], appDir).trim();
  assert.equal(created, '');
  const r = await service.switchBranch({ cwd: workspace, branch: 'feature/demo' });
  assert.equal(r.branch, 'feature/demo');
  const back = await service.switchBranch({ cwd: workspace, branch: 'main' });
  assert.equal(back.branch, 'main');
});

await test('orgs, org overview and global search return normalized rows', async () => {
  const orgs = await service.getOrgs();
  assert.equal(orgs[0].login, 'octo-org');
  const o = await service.getOrgOverview('octo-org');
  assert.ok(o.repos.length >= 1);
  assert.ok(o.pulls.length >= 1);
  const rr = await service.search('repos', 'workbench', { limit: 3 });
  assert.equal(rr[0].fullName, 'octocat/hello-world');
});

await test('audit store records, filters, removes, clears and exports markdown', async () => {
  const audit = createAudit({ ...cfg, dataDir: path.join(tmp, 'audit2') });
  audit.record({ tool: 'github_pr', action: 'merge', args: { action: 'merge', pr_number: 7, repo: 'a/b', merge_method: 'squash' }, repo: 'a/b', workspace, cwd: appDir, risk: 'high', decision: 'approved', outcome: 'ok' });
  audit.record({ tool: 'github_issue', action: 'comment', args: { action: 'comment', issue_number: 3, repo: 'a/b', body: 'hello' }, repo: 'a/b', workspace, cwd: appDir, risk: 'write', outcome: 'error', error: 'boom' });
  const all = audit.list({});
  assert.equal(all.total, 2);
  assert.match(all.records[0].summary, /PR #7|Issue #3/);
  assert.equal(audit.list({ filter: 'high' }).total, 1);
  assert.match(audit.exportMarkdown(all.records), /# GitHub 操作记录/);
  const removed = audit.remove([all.records[0].id]);
  assert.equal(removed, 1);
  assert.equal(audit.list({}).total, 1);
  audit.clear({});
  assert.equal(audit.list({}).total, 0);
});

await test('risk classification and confirm requirement', async () => {
  assert.equal(classifyRisk('github_pr', { action: 'list' }), 'read');
  assert.equal(classifyRisk('github_pr', { action: 'merge' }), 'high');
  assert.equal(classifyRisk('github_pr', { action: 'create' }), 'write');
  assert.equal(isWriteCall('github_api', { method: 'POST' }), true);
  assert.equal(isWriteCall('github_api', { method: 'GET' }), false);
  assert.equal(requiresConfirm('github_issue', { action: 'close' }), true);
  assert.equal(requiresConfirm('github_pr', { action: 'checkout', force: true }), true);
  assert.equal(requiresConfirm('github_pr', { action: 'checkout' }), false);
});

await test('tools register, execute reads, and guard high-risk writes with confirm', async () => {
  const tools = buildTools(service, cfg);
  assert.equal(tools.length, 10);
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
  assert.ok(byName.github_pr && byName.github_issue && byName.github_run && byName.github_repo && byName.github_release && byName.github_label && byName.github_secret && byName.github_status && byName.github_api && byName.github_help);
  const exec = { agent: { id: 's1' }, callId: 'call-read', signal: new AbortController().signal };
  const list = await byName.github_pr.execute({ action: 'list' }, exec);
  assert.match(list.markdown, /Pull Requests/);
  assert.equal(list.items.length, 2);
  const allPrs = await byName.github_pr.execute({ action: 'list', state: 'all' }, exec);
  assert.equal(allPrs.items.length, 4);
  const view = await byName.github_pr.execute({ action: 'view', pr_number: 131 }, exec);
  assert.match(view.markdown, /PR #131/);
  assert.match(view.markdown, /变更文件/);
  const checks = await byName.github_pr.execute({ action: 'checks', pr_number: 131 }, exec);
  assert.match(checks.markdown, /检查状态/);
  const diff = await byName.github_pr.execute({ action: 'diff', pr_number: 131, confirm: true }, exec);
  assert.match(diff.markdown, /```diff/);

  await assert.rejects(() => byName.github_pr.execute({ action: 'merge', pr_number: 131 }, exec), (e) => e.code === 'CONFIRM_REQUIRED');
  const approvedExec = { ...exec, callId: 'call-merge' };
  service.wasApproved = (id) => id === 'call-merge';
  const merged = await byName.github_pr.execute({ action: 'merge', pr_number: 131, merge_method: 'squash' }, approvedExec);
  assert.match(merged.markdown, /已合并 PR #131/);
  service.wasApproved = () => false;
  await assert.rejects(() => byName.github_issue.execute({ action: 'close', issue_number: 12 }, exec), (e) => e.code === 'CONFIRM_REQUIRED');
  const closed = await byName.github_issue.execute({ action: 'close', issue_number: 12, confirm: true, reason: 'completed' }, exec);
  assert.match(closed.markdown, /已关闭 Issue #12/);
});

await test('secret set keeps the value out of argv and uses stdin', async () => {
  const tools = buildTools(service, cfg);
  const secretTool = tools.find((t) => t.name === 'github_secret');
  const exec = { agent: { id: 's1' }, callId: 'call-secret', signal: new AbortController().signal };
  const before = fs.existsSync(writeLog) ? fs.readFileSync(writeLog, 'utf8').trim().split('\n').length : 0;
  const r = await secretTool.execute({ action: 'set', kind: 'secret', name: 'DEPLOY_KEY', value: 'super-secret-value-123', repo: 'octocat/hello-world' }, exec);
  assert.match(r.markdown, /已设置 Secret/);
  const lines = fs.readFileSync(writeLog, 'utf8').trim().split('\n');
  assert.ok(lines.length > before);
  const last = JSON.parse(lines[lines.length - 1]);
  assert.equal(last.kind, 'secret.set');
  assert.ok(last.args.includes('DEPLOY_KEY'));
  assert.ok(!last.args.some((a) => a.includes('super-secret-value-123')));
  // The local audit log must never receive the secret value either.
  const logged = sanitizeAuditArgs('github_secret', { action: 'set', kind: 'secret', name: 'DEPLOY_KEY', value: 'super-secret-value-123', repo: 'octocat/hello-world' });
  assert.equal(logged.value, '***');
  assert.equal(logged.name, 'DEPLOY_KEY');
  assert.ok(!JSON.stringify(logged).includes('super-secret-value-123'));
  assert.equal(sanitizeAuditArgs('github_secret', { action: 'list' }).value, undefined);
  const list = await secretTool.execute({ action: 'list', repo: 'octocat/hello-world' }, exec);
  assert.match(list.markdown, /DEPLOY_KEY/);
  const variable = await secretTool.execute({ action: 'get', kind: 'variable', name: 'NODE_ENV', repo: 'octocat/hello-world' }, exec);
  assert.equal(variable.value, 'production');
  await assert.rejects(() => secretTool.execute({ action: 'get', kind: 'secret', name: 'DEPLOY_KEY', repo: 'octocat/hello-world' }, exec), /无法读取/);
});

await test('issue develop creates and switches to a local branch', async () => {
  // Worktree is clean at this point (previous test committed everything and switched back to main).
  const tools = buildTools(service, cfg);
  const issueTool = tools.find((t) => t.name === 'github_issue');
  const exec = { agent: { id: 's1' }, callId: 'call-dev', signal: new AbortController().signal };
  const r = await issueTool.execute({ action: 'develop', issue_number: 12 }, exec);
  assert.match(r.branch, /^issue-12-/);
  assert.equal(git(['branch', '--show-current'], appDir).trim(), r.branch);
  git(['switch', 'main'], appDir);
});

await test('repo read tools work against the mock API', async () => {
  const tools = buildTools(service, cfg);
  const repo = tools.find((t) => t.name === 'github_repo');
  const exec = { agent: { id: 's1' }, callId: 'call-repo', signal: new AbortController().signal };
  const readme = await repo.execute({ action: 'readme' }, exec);
  assert.match(readme.markdown, /Hello World/);
  const file = await repo.execute({ action: 'read_file', path: 'src/index.ts' }, exec);
  assert.match(file.markdown, /export function hello/);
  const dir = await repo.execute({ action: 'read_dir', path: 'src' }, exec);
  assert.match(dir.markdown, /README\.md/);
  const local = await repo.execute({ action: 'list_local' }, exec);
  assert.match(local.markdown, /demo-app/);
  const search = await repo.execute({ action: 'search_code', query: 'Rightbar', repo: 'octocat/hello-world' }, exec);
  assert.match(search.markdown, /src\/rightbar\.ts/);
});

await test('tools honor readOnly mode (no github_api, no write actions)', async () => {
  const ro = buildTools(service, { ...cfg, readOnly: true });
  assert.equal(ro.find((t) => t.name === 'github_api'), undefined);
  const pr = ro.find((t) => t.name === 'github_pr');
  assert.deepEqual(pr.parameters.properties.action.enum, ['list', 'view', 'diff', 'checks', 'status']);
  const rel = ro.find((t) => t.name === 'github_release');
  assert.deepEqual(rel.parameters.properties.action.enum, ['list', 'view']);
  await assert.rejects(() => pr.execute({ action: 'merge', pr_number: 131, confirm: true }, { agent: { id: 's1' }, callId: 'x', signal: new AbortController().signal }), /只读/);
});

await test('api and help tools work', async () => {
  const tools = buildTools(service, cfg);
  const api = tools.find((t) => t.name === 'github_api');
  const help = tools.find((t) => t.name === 'github_help');
  const exec = { agent: { id: 's1' }, callId: 'call-api', signal: new AbortController().signal };
  const me = await api.execute({ action: 'rest', endpoint: 'user' }, exec);
  assert.match(me.markdown, /octocat/);
  const gql = await api.execute({ action: 'graphql', query: 'query { viewer { login } }' }, exec);
  assert.match(gql.markdown, /GraphQL 响应/);
  const o = await help.execute({ action: 'overview' }, exec);
  assert.match(o.markdown, /github_pr/);
});

await test('/gh status reports plugin, gh and workspace information', async () => {
  const text = await runGhCommand(service, cfg, 'status');
  assert.match(text, /dsh-github-lite v1\.0\.\d+/);
  assert.match(text, /（配置路径）/);
  assert.match(text, /gh version/);
  assert.match(text, /账号: @octocat/);
  assert.match(text, /工作区: 1 个/);
  const help = await runGhCommand(service, cfg, 'help');
  assert.match(help, /\/gh status/);
});

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ }
if (failed.length) process.exit(1);
