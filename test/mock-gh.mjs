#!/usr/bin/env node
/**
 * A deterministic stand-in for the GitHub CLI, used by tests and local UI demos.
 * It never touches the network. Point the plugin's `ghPath` at test/mock-gh.cmd (Windows)
 * or test/mock-gh.sh (POSIX) to preview the workbench without a GitHub login.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const logFile = process.env.MOCK_GH_LOG || path.join(HERE, '.mock-gh-writes.jsonl');
const now = Date.now();
const iso = (minutesAgo) => new Date(now - minutesAgo * 60000).toISOString();

function flag(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}
function has(name) { return args.includes(name); }
function print(value) {
  process.stdout.write(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  if (typeof value === 'string' && !value.endsWith('\n')) process.stdout.write('\n');
}
function fail(msg, code = 1) { process.stderr.write(msg + '\n'); process.exit(code); }
function recordWrite(kind) {
  try { fs.appendFileSync(logFile, JSON.stringify({ kind, args, at: new Date().toISOString() }) + '\n'); } catch { /* ignore */ }
}
function repoArg() { return flag('-R') || flag('--repo') || 'octocat/hello-world'; }
function limitArg(def = 20) { return Math.min(Number(flag('--limit') || flag('-L') || def) || def, 50); }

const ACCOUNT = { login: 'octocat', name: 'The Octocat', avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4', html_url: 'https://github.com/octocat' };
const REPOS = [
  { nameWithOwner: 'octocat/hello-world', description: 'My first repository on GitHub — a small demo project used to preview the workbench.', isPrivate: false, isFork: false, stargazerCount: 2481, updatedAt: iso(35), url: 'https://github.com/octocat/hello-world', visibility: 'public', language: 'TypeScript', forksCount: 1204 },
  { nameWithOwner: 'octocat/dsh-github-lite', description: 'A lightweight GitHub workbench for DeepSeek Harness', isPrivate: false, isFork: false, stargazerCount: 318, updatedAt: iso(180), url: 'https://github.com/octocat/dsh-github-lite', visibility: 'public', language: 'JavaScript', forksCount: 41 },
  { nameWithOwner: 'octocat/awesome-skills', description: 'Curated agent skills for everyday engineering', isPrivate: false, isFork: false, stargazerCount: 866, updatedAt: iso(1500), url: 'https://github.com/octocat/awesome-skills', visibility: 'public', language: 'Markdown', forksCount: 75 },
  { nameWithOwner: 'octocat/dotfiles', description: 'Personal shell and editor configuration', isPrivate: true, isFork: false, stargazerCount: 12, updatedAt: iso(5000), url: 'https://github.com/octocat/dotfiles', visibility: 'private', language: 'Shell', forksCount: 2 },
];
const REPO_INDEX = new Map(REPOS.map((r) => [r.nameWithOwner, r]));
function repoInfo(repo) { return REPO_INDEX.get(repo) || { ...REPOS[1], nameWithOwner: repo, url: `https://github.com/${repo}` }; }

const PR_BODY = '# Summary\n\nThis pull request adds the **GitHub lite workbench** to DSH.\n\n## Changes\n\n- Dashboard with *workspaces*, repositories, PRs and issues\n- Session sidebar with `Git`, `Changes`, `PRs`, `Issues` and `Actions`\n- Click any card to review its **description, comments, diff and checks**\n\n```js\nexport function hello() {\n  return "world";\n}\n```\n\n> Review with care — the diff is lazy-loaded per file.\n\n| Area | Status |\n| --- | --- |\n| Dashboard | ready |\n| Rightbar | ready |\n\n---\n\nCloses #12\n\n![build](https://github.com/octocat/hello-world/actions/workflows/ci.yml/badge.svg)';

const CHECKS_OK = [
  { __typename: 'CheckRun', name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334455', completedAt: iso(50) },
  { __typename: 'CheckRun', name: 'unit-tests (linux)', status: 'COMPLETED', conclusion: 'SUCCESS', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334455', completedAt: iso(48) },
  { __typename: 'CheckRun', name: 'lint', status: 'COMPLETED', conclusion: 'SUCCESS', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334455', completedAt: iso(52) },
];
const CHECKS_FAIL = [
  { __typename: 'CheckRun', name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334456', completedAt: iso(20) },
  { __typename: 'CheckRun', name: 'unit-tests (linux)', status: 'COMPLETED', conclusion: 'FAILURE', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334456', completedAt: iso(18) },
  { __typename: 'CheckRun', name: 'e2e', status: 'IN_PROGRESS', conclusion: '', workflowName: 'CI', detailsUrl: 'https://github.com/octocat/hello-world/actions/runs/1122334457', completedAt: '' },
];

const PULLS = [
  { number: 131, title: 'feat: add lightweight GitHub workbench dashboard', state: 'OPEN', isDraft: false, author: { login: 'octocat' }, createdAt: iso(190), updatedAt: iso(12), mergedAt: null, url: 'https://github.com/octocat/hello-world/pull/131', reviewDecision: 'APPROVED', mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', labels: [{ name: 'enhancement', color: 'a2eeef' }, { name: 'ui', color: '7057ff' }], statusCheckRollup: CHECKS_OK, comments: [{ author: { login: 'hubot' }, body: 'Looks great! One small nit about the empty state.', createdAt: iso(95), url: 'https://github.com/octocat/hello-world/pull/131#issuecomment-1' }, { author: { login: 'monalisa' }, body: 'Tested in dark mode, the diff colors read well. Ship it.', createdAt: iso(36), url: 'https://github.com/octocat/hello-world/pull/131#issuecomment-2' }], additions: 742, deletions: 118, changedFiles: 9, headRefName: 'feat/workbench', headRefOid: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', baseRefName: 'main', baseRefOid: '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567' },
  { number: 132, title: 'fix(actions): surface failing step logs inside the run detail modal', state: 'OPEN', isDraft: true, author: { login: 'monalisa' }, createdAt: iso(400), updatedAt: iso(80), mergedAt: null, url: 'https://github.com/octocat/hello-world/pull/132', reviewDecision: 'CHANGES_REQUESTED', mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY', labels: [{ name: 'bug', color: 'd73a4a' }], statusCheckRollup: CHECKS_FAIL, comments: [{ author: { login: 'octocat' }, body: 'Please keep the fallback to the log tail when no anchor matches.', createdAt: iso(70), url: '' }], additions: 96, deletions: 41, changedFiles: 3, headRefName: 'fix/run-logs', headRefOid: 'b2c3d4e5f60718293a4b5c6d7e8f901234567890a', baseRefName: 'main', baseRefOid: '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567' },
  { number: 128, title: 'docs: describe the review flow and keyboard shortcuts', state: 'MERGED', isDraft: false, author: { login: 'hubot' }, createdAt: iso(5000), updatedAt: iso(2600), mergedAt: iso(2600), url: 'https://github.com/octocat/hello-world/pull/128', reviewDecision: 'APPROVED', mergeable: 'UNKNOWN', mergeStateStatus: 'UNKNOWN', labels: [{ name: 'documentation', color: '0075ca' }], statusCheckRollup: CHECKS_OK, comments: [], additions: 210, deletions: 12, changedFiles: 4, headRefName: 'docs/review-flow', headRefOid: 'c3d4e5f60718293a4b5c6d7e8f901234567890ab', baseRefName: 'main', baseRefOid: '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567' },
  { number: 124, title: 'chore: drop the bundled screenshot pipeline', state: 'CLOSED', isDraft: false, author: { login: 'octocat' }, createdAt: iso(8000), updatedAt: iso(6200), mergedAt: null, url: 'https://github.com/octocat/hello-world/pull/124', reviewDecision: '', mergeable: 'UNKNOWN', mergeStateStatus: 'UNKNOWN', labels: [], statusCheckRollup: [], comments: [], additions: 15, deletions: 380, changedFiles: 6, headRefName: 'chore/drop-shots', headRefOid: 'd4e5f60718293a4b5c6d7e8f901234567890abcd', baseRefName: 'main', baseRefOid: '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567' },
];
const ISSUES = [
  { number: 12, title: 'Sidebar disappears when two repositories are open', state: 'OPEN', stateReason: '', author: { login: 'monalisa' }, createdAt: iso(3000), updatedAt: iso(45), closedAt: null, url: 'https://github.com/octocat/hello-world/issues/12', labels: [{ name: 'bug', color: 'd73a4a' }, { name: 'P1', color: 'b60205' }], assignees: [{ login: 'octocat' }], milestone: { title: 'v1.0' }, comments: [{ author: { login: 'hubot' }, body: 'I can reproduce this on Windows with two panes side by side.', createdAt: iso(200) }, { author: { login: 'octocat' }, body: 'Thanks — fixed by the new `repoChoice` key. Please verify on your machine.', createdAt: iso(46) }], body: '### Steps to reproduce\n\n1. Open a workspace with two repositories\n2. Expand the right sidebar\n3. Select the second repository\n\n### Expected\n\n* The sidebar keeps showing the selected repository\n* The branch selector still works\n\n```text\nError: repo context lost\n```\n\n![screenshot](https://user-images.githubusercontent.com/583231/1234567-screenshot.png)' },
  { number: 13, title: 'Add a one-click copy button for Agent prompts', state: 'OPEN', stateReason: '', author: { login: 'octocat' }, createdAt: iso(1500), updatedAt: iso(150), closedAt: null, url: 'https://github.com/octocat/hello-world/issues/13', labels: [{ name: 'enhancement', color: 'a2eeef' }, { name: 'good first issue', color: '7057ff' }], assignees: [{ login: 'octocat' }], milestone: null, comments: [{ author: { login: 'hubot' }, body: 'The help modal already has prompt cards; copying them is a small addition.', createdAt: iso(160) }], body: 'The help modal lists several prompts. It would be handy to copy them with one click.' },
  { number: 11, title: 'Document the gh scopes required for Projects', state: 'CLOSED', stateReason: 'COMPLETED', author: { login: 'octocat' }, createdAt: iso(4200), updatedAt: iso(3900), closedAt: iso(3900), url: 'https://github.com/octocat/hello-world/issues/11', labels: [{ name: 'documentation', color: '0075ca' }], assignees: [], milestone: null, comments: [], body: 'Add `gh auth refresh -s read:project` to the troubleshooting guide.' },
];

const RUNS = [
  { databaseId: 1122334457, name: 'CI', displayTitle: 'feat: add lightweight GitHub workbench dashboard', workflowName: 'CI', number: 457, status: 'in_progress', conclusion: '', event: 'pull_request', headBranch: 'feat/workbench', headSha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', createdAt: iso(9), updatedAt: iso(2), url: 'https://github.com/octocat/hello-world/actions/runs/1122334457' },
  { databaseId: 1122334456, name: 'CI', displayTitle: 'fix(actions): surface failing step logs inside the run detail modal', workflowName: 'CI', number: 456, status: 'completed', conclusion: 'failure', event: 'pull_request', headBranch: 'fix/run-logs', headSha: 'b2c3d4e5f60718293a4b5c6d7e8f901234567890a', createdAt: iso(41), updatedAt: iso(31), url: 'https://github.com/octocat/hello-world/actions/runs/1122334456' },
  { databaseId: 1122334455, name: 'CI', displayTitle: 'docs: describe the review flow and keyboard shortcuts', workflowName: 'CI', number: 455, status: 'completed', conclusion: 'success', event: 'push', headBranch: 'main', headSha: '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567', createdAt: iso(3400), updatedAt: iso(3390), url: 'https://github.com/octocat/hello-world/actions/runs/1122334455' },
];

const RUN_VIEW = {
  databaseId: 1122334456, name: 'CI', workflowName: 'CI', displayTitle: 'fix(actions): surface failing step logs inside the run detail modal', number: 456,
  status: 'completed', conclusion: 'failure', event: 'pull_request', headBranch: 'fix/run-logs', headSha: 'b2c3d4e5f60718293a4b5c6d7e8f901234567890a', createdAt: iso(41), startedAt: iso(41), updatedAt: iso(31), url: 'https://github.com/octocat/hello-world/actions/runs/1122334456', attempt: 2,
  jobs: [
    { databaseId: 9001, name: 'lint', status: 'completed', conclusion: 'success', startedAt: iso(41), completedAt: iso(39), steps: [{ number: 1, name: 'Set up job', status: 'completed', conclusion: 'success', startedAt: iso(41), completedAt: iso(41) }, { number: 2, name: 'Run eslint', status: 'completed', conclusion: 'success', startedAt: iso(40), completedAt: iso(39) }] },
    { databaseId: 9002, name: 'unit-tests (linux)', status: 'completed', conclusion: 'failure', startedAt: iso(41), completedAt: iso(35), steps: [{ number: 1, name: 'Set up job', status: 'completed', conclusion: 'success', startedAt: iso(41), completedAt: iso(41) }, { number: 2, name: 'Install dependencies', status: 'completed', conclusion: 'success', startedAt: iso(40), completedAt: iso(38) }, { number: 3, name: 'Run unit tests', status: 'completed', conclusion: 'failure', startedAt: iso(38), completedAt: iso(35) }, { number: 4, name: 'Upload coverage', status: 'completed', conclusion: 'skipped', startedAt: iso(35), completedAt: iso(35) }, { number: 5, name: 'Post Checkout', status: 'completed', conclusion: 'success', startedAt: iso(34), completedAt: iso(34) }] },
    { databaseId: 9003, name: 'e2e', status: 'in_progress', conclusion: '', startedAt: iso(40), completedAt: '', steps: [{ number: 1, name: 'Set up job', status: 'completed', conclusion: 'success', startedAt: iso(40), completedAt: iso(40) }, { number: 2, name: 'Run Playwright', status: 'in_progress', conclusion: '', startedAt: iso(39), completedAt: '' }] },
  ],
};
const FAILED_LOG = 'unit-tests (linux)\tRun unit tests\t2026-12-23T12:40:01.0000000Z ##[group]Run npm test\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:01.000000Z npm test\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:02.000000Z > dsh-github-lite@1.0.0 test\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:05.000000Z \nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z  FAIL  test/rightbar.test.mjs\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z   ● rightbar › keeps the selected repository\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z     expect(received).toBe(expected)\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z     Expected: "octocat/hello-world"\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z     Received: undefined\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z       at test/rightbar.test.mjs:42:21\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z \nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:06.000000Z AssertionError: expected undefined to be \'octocat/hello-world\'\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:09.000000Z npm ERR! Test failed.  See above for more details.\nunit-tests (linux)\tRun unit tests\t2026-12-23T12:40:09.0000000Z ##[error]Process completed with exit code 1.\n';
const PR_DIFF = 'diff --git a/src/rightbar.ts b/src/rightbar.ts\nindex 3f1a2b4..9c8d7e6 100644\n--- a/src/rightbar.ts\n+++ b/src/rightbar.ts\n@@ -12,7 +12,9 @@ export function Rightbar(props: Props) {\n   const [tab, setTab] = useState("git");\n-  const [repo, setRepo] = useState(null);\n+  const [repo, setRepo] = useState<Repo | null>(() => {\n+    return readSnapshot<Repo>(repoKey)(props.sessionId, props.cwd);\n+  });\n   const commits = useCommits(repo);\n   return (\n     <Tabs value={tab} onChange={setTab}>\n@@ -31,6 +33,8 @@ export function Rightbar(props: Props) {\n       <Tab value="prs" count={repo?.prs.length ?? 0} />\n+      <Tab value="changes" count={repo?.local.files.length ?? 0} />\n+      <Tab value="runs" count={repo?.runs.length ?? 0} />\n     </Tabs>\n   );\n }\n@@ -58,5 +62,5 @@ function pickRepo(repos: Repo[], chosen?: string) {\n-  return repos[0];\n+  return repos.find((r) => r.relativePath === chosen) ?? (repos.length === 1 ? repos[0] : null);\n }\n\ndiff --git a/src/ui/styles.css b/src/ui/styles.css\nindex 5df3a1c..2a7b4d9 100644\n--- a/src/ui/styles.css\n+++ b/src/ui/styles.css\n@@ -1,5 +1,13 @@\n .ghl-root {\n-  color: #111;\n+  color: var(--dsw-alias-label-primary);\n+  background: var(--dsw-alias-bg-base);\n }\n+\n+.ghl-pill {\n+  border-radius: 999px;\n+  padding: 2px 8px;\n+  font-size: 11px;\n+  border: 1px solid var(--dsw-alias-border-l1);\n+}\n+\n';

// ------------------------------------------------------------------ dispatch
const cmd = args[0];
try {
  if (cmd === '--version' || cmd === '-v') { print('gh version 2.70.0 (mock 2026-12-01)'); process.exit(0); }
  if (cmd === 'auth') { print('github.com\n  ✓ Logged in to github.com account octocat (keyring)\n  - Active account: true\n  - Token scopes: \'gist\', \'read:org\', \'repo\', \'workflow\''); process.exit(0); }

  if (cmd === 'api') {
    const endpoint = args.filter((a, i) => i > 0 && !a.startsWith('-') && args[i - 1] !== '-X' && args[i - 1] !== '-H' && args[i - 1] !== '-f' && args[i - 1] !== '-F' && args[i - 1] !== '--input' && args[i - 1] !== '--method')[0]?.replace(/^\//, '') || '';
    if (endpoint === 'user') { print(ACCOUNT); process.exit(0); }
    if (endpoint.startsWith('user/orgs')) { print([{ login: 'octo-org', avatar_url: '', description: 'A demo organization' }, { login: 'dsh-labs', avatar_url: '', description: 'DeepSeek Harness community projects' }]); process.exit(0); }
    if (endpoint.startsWith('orgs/')) {
      print(REPOS.filter((r) => r.isPrivate === false).map((r) => ({ full_name: r.nameWithOwner, description: r.description, private: r.isPrivate, stargazers_count: r.stargazerCount, language: r.language || 'TypeScript', updated_at: r.updatedAt, html_url: r.url })));
      process.exit(0);
    }
    if (endpoint.includes('/readme')) { print('# Hello World\n\nThis is the **demo README** for the workbench preview.\n\n- Install: `gh auth login`\n- Open the GitHub panel from the left sidebar\n'); process.exit(0); }
    if (endpoint.includes('/contents')) {
      if (args.some((a) => a.includes('application/vnd.github.raw'))) {
        print('export function hello(name: string) {\n  return `Hello, ${name}!`;\n}\n\n// TODO: add tests\n');
      } else {
        print([{ name: 'src', type: 'dir', size: 0, path: 'src', sha: 'abc123' }, { name: 'README.md', type: 'file', size: 2048, path: 'README.md', sha: 'def456' }, { name: 'package.json', type: 'file', size: 612, path: 'package.json', sha: 'ghi789' }]);
      }
      process.exit(0);
    }
    if (args.includes('graphql')) { print({ data: { revertPullRequest: { revertPullRequest: { pullRequest: { number: 140, url: 'https://github.com/octocat/hello-world/pull/140', title: 'Revert "feat: add lightweight GitHub workbench dashboard"' } } } } }); process.exit(0); }
    if (endpoint.includes('/pulls/') && endpoint.endsWith('/reviews')) { print({ id: 777, html_url: 'https://github.com/octocat/hello-world/pull/131#pullrequestreview-777' }); process.exit(0); }
    if (endpoint.includes('/update-branch')) { print({ message: 'Updating pull request branch.', url: 'https://api.github.com/repos/octocat/hello-world/pulls/131' }); process.exit(0); }
    print({ ok: true, endpoint, method: flag('-X') || 'GET' });
    process.exit(0);
  }

  if (cmd === 'repo') {
    const sub = args[1];
    if (sub === 'list') { print(REPOS.slice(0, limitArg()).map((r) => ({ nameWithOwner: r.nameWithOwner, description: r.description, isPrivate: r.isPrivate, isFork: r.isFork, stargazerCount: r.stargazerCount, updatedAt: r.updatedAt, url: r.url, visibility: r.visibility }))); process.exit(0); }
    if (sub === 'view') {
      const r = repoInfo(repoArg());
      print({ nameWithOwner: r.nameWithOwner, description: r.description, defaultBranchRef: { name: 'main' }, stargazerCount: r.stargazerCount, forkCount: r.forksCount || 0, isPrivate: r.isPrivate, url: r.url, viewerPermission: 'ADMIN', visibility: r.visibility || 'public', licenseInfo: { spdxId: 'MIT' }, primaryLanguage: { name: r.language || 'TypeScript' }, repositoryTopics: [{ name: 'dsh-plugin' }, { name: 'github' }, { name: 'workbench' }], pushedAt: r.updatedAt });
      process.exit(0);
    }
  }

  if (cmd === 'search') {
    const kind = args[1];
    const q = args[2] || '';
    if (kind === 'prs') {
      if (has('--review-requested')) { print([{ number: 4, title: 'docs: add architecture decision records', state: 'OPEN', isDraft: false, repository: { nameWithOwner: 'dsh-labs/docs' }, url: 'https://github.com/dsh-labs/docs/pull/4', updatedAt: iso(120), createdAt: iso(600), author: { login: 'monalisa' }, commentsCount: 2 }]); process.exit(0); }
      print([{ ...PULLS[0], repository: { nameWithOwner: 'octocat/hello-world' }, commentsCount: 2 }, { number: 7, title: 'feat: one-click copy for Agent prompts', state: 'OPEN', isDraft: false, repository: { nameWithOwner: 'octocat/dsh-github-lite' }, url: 'https://github.com/octocat/dsh-github-lite/pull/7', updatedAt: iso(260), createdAt: iso(1400), author: { login: 'octocat' }, commentsCount: 1 }].slice(0, limitArg()));
      process.exit(0);
    }
    if (kind === 'issues') {
      if (has('--owner')) { print(ISSUES.slice(0, 2).map((i) => ({ number: i.number, title: i.title, state: 'OPEN', repository: { nameWithOwner: 'octocat/hello-world' }, url: i.url, updatedAt: i.updatedAt, createdAt: i.createdAt, labels: i.labels, author: i.author, commentsCount: i.comments.length }))); process.exit(0); }
      if (has('--author')) { print(ISSUES.slice(1, 3).map((i) => ({ number: i.number, title: i.title, state: 'OPEN', repository: { nameWithOwner: 'octocat/hello-world' }, url: i.url, updatedAt: i.updatedAt, createdAt: i.createdAt, labels: i.labels, author: i.author, commentsCount: i.comments.length }))); process.exit(0); }
      print(ISSUES.slice(0, 2).map((i) => ({ number: i.number, title: i.title, state: 'OPEN', repository: { nameWithOwner: 'octocat/hello-world' }, url: i.url, updatedAt: i.updatedAt, createdAt: i.createdAt, labels: i.labels, author: i.author, commentsCount: i.comments.length })));
      process.exit(0);
    }
    if (kind === 'repos') { print(REPOS.slice(0, 3).map((r) => ({ fullName: r.nameWithOwner, description: r.description, stargazersCount: r.stargazerCount, updatedAt: r.updatedAt, url: r.url, language: r.language || 'TypeScript', isPrivate: r.isPrivate }))); process.exit(0); }
    if (kind === 'code') { print([{ path: 'src/rightbar.ts', repository: { nameWithOwner: q.includes('repo:') ? q.split('repo:')[1].split(' ')[0] : 'octocat/hello-world' }, url: 'https://github.com/octocat/hello-world/blob/main/src/rightbar.ts', textMatches: [{ fragment: 'export function Rightbar(props: Props) {' }] }, { path: 'test/rightbar.test.mjs', repository: { nameWithOwner: 'octocat/hello-world' }, url: 'https://github.com/octocat/hello-world/blob/main/test/rightbar.test.mjs', textMatches: [{ fragment: 'describe("rightbar"' }] }]); process.exit(0); }
    if (kind === 'commits') { print([{ sha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', message: 'feat: add lightweight GitHub workbench dashboard', repository: { nameWithOwner: 'octocat/hello-world' }, url: 'https://github.com/octocat/hello-world/commit/a1b2c3d' }]); process.exit(0); }
  }

  if (cmd === 'pr') {
    const sub = args[1];
    if (sub === 'list') {
      const state = flag('--state') || 'open';
      let rows = PULLS.map((p) => ({ ...p }));
      if (state === 'open') rows = rows.filter((p) => p.state === 'OPEN');
      else if (state === 'closed') rows = rows.filter((p) => p.state === 'CLOSED');
      else if (state === 'merged') rows = rows.filter((p) => p.state === 'MERGED');
      print(rows.slice(0, limitArg()));
      process.exit(0);
    }
    if (sub === 'view') {
      const n = Number(args[2]);
      const p = { ...(PULLS.find((x) => x.number === n) || PULLS[0]), body: PR_BODY, id: 'PR_kwDOA' + n + 'xyz', closedAt: null, assignees: [{ login: 'octocat' }], milestone: { title: 'v1.0' }, commits: [{ oid: 'a1b2c3d' }, { oid: 'b2c3d4e' }, { oid: 'c3d4e5f' }], files: [{ path: 'src/rightbar.ts', additions: 42, deletions: 7, changeType: 'MODIFIED' }, { path: 'src/ui/styles.css', additions: 18, deletions: 1, changeType: 'MODIFIED' }, { path: 'src/panels/dashboard.tsx', additions: 310, deletions: 54, changeType: 'ADDED' }, { path: 'docs/old-notes.md', additions: 0, deletions: 56, changeType: 'DELETED' }], reviews: [{ author: { login: 'hubot' }, body: 'Left two inline comments on the diff — overall direction is solid.', state: 'COMMENTED', submittedAt: iso(90) }, { author: { login: 'monalisa' }, body: 'LGTM after the latest push.', state: 'APPROVED', submittedAt: iso(30) }], closingIssuesReferences: [{ number: 12, title: 'Sidebar disappears when two repositories are open', url: 'https://github.com/octocat/hello-world/issues/12' }] };
      print(p);
      process.exit(0);
    }
    if (sub === 'diff') {
      if (has('--name-only')) print('src/rightbar.ts\nsrc/ui/styles.css');
      else print(PR_DIFF);
      process.exit(0);
    }
    if (sub === 'checks') { print((Number(args[2]) === 132 ? CHECKS_FAIL : CHECKS_OK).map((c) => ({ name: c.name, state: c.status === 'COMPLETED' ? c.conclusion : c.status, bucket: c.conclusion === 'SUCCESS' ? 'pass' : c.conclusion === 'FAILURE' ? 'fail' : 'pending', link: c.detailsUrl, workflow: c.workflowName, description: '' }))); process.exit(0); }
    if (sub === 'status') { print({ currentBranch: [PULLS[0]], createdBy: [], needsReview: [] }); process.exit(0); }
    if (['create', 'edit', 'comment', 'review', 'merge', 'ready', 'revert', 'close'].includes(sub)) {
      recordWrite('pr.' + sub);
      if (sub === 'create') print('https://github.com/octocat/hello-world/pull/140');
      else if (sub === 'merge') print('✓ Merged pull request #131 (Squash)');
      else print(`✓ ${sub} ok`);
      process.exit(0);
    }
    if (sub === 'checkout') { recordWrite('pr.checkout'); print('Switched to branch feat/workbench'); process.exit(0); }
  }

  if (cmd === 'issue') {
    const sub = args[1];
    if (sub === 'list') { print(ISSUES.slice(0, limitArg()).map((i) => ({ ...i }))); process.exit(0); }
    if (sub === 'view') { print(ISSUES.find((i) => i.number === Number(args[2])) || ISSUES[0]); process.exit(0); }
    if (['create', 'edit', 'comment', 'close', 'reopen'].includes(sub)) { recordWrite('issue.' + sub); print(sub === 'create' ? 'https://github.com/octocat/hello-world/issues/15' : `✓ issue ${sub} ok`); process.exit(0); }
  }

  if (cmd === 'run') {
    const sub = args[1];
    if (sub === 'list') { print(RUNS.slice(0, limitArg(10))); process.exit(0); }
    if (sub === 'view') {
      if (has('--log-failed')) { process.stdout.write(FAILED_LOG); process.exit(0); }
      print(RUN_VIEW);
      process.exit(0);
    }
    if (sub === 'rerun' || sub === 'cancel') { recordWrite('run.' + sub); print(`✓ ${sub} ok`); process.exit(0); }
  }
  if (cmd === 'workflow') {
    const sub = args[1];
    if (sub === 'list') { print([{ id: 101, name: 'CI', path: '.github/workflows/ci.yml', state: 'active' }, { id: 102, name: 'Release', path: '.github/workflows/release.yml', state: 'active' }]); process.exit(0); }
    if (sub === 'view') { print('name: CI\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm test\n'); process.exit(0); }
    if (sub === 'run') { recordWrite('workflow.run'); print('✓ Created workflow_dispatch event'); process.exit(0); }
  }
  if (cmd === 'release') {
    const sub = args[1];
    if (sub === 'list') { print([{ tagName: 'v1.2.0', name: 'Workbench 1.2', isDraft: false, isPrerelease: false, isLatest: true, publishedAt: iso(900), createdAt: iso(910), url: 'https://github.com/octocat/hello-world/releases/tag/v1.2.0' }, { tagName: 'v1.1.0', name: 'Workbench 1.1', isDraft: false, isPrerelease: false, isLatest: false, publishedAt: iso(4300), createdAt: iso(4310), url: 'https://github.com/octocat/hello-world/releases/tag/v1.1.0' }]); process.exit(0); }
    if (sub === 'view') {
      const positional = args.slice(2).find((a) => !a.startsWith('-') && a !== repoArg() && a !== flag('--json'));
      print({ tagName: flag('--tag') || positional || 'v1.2.0', name: 'Workbench 1.2', body: '## Highlights\n\n- **Dashboard** with live snapshots\n- PR / Issue / Run detail modals\n- `zero` runtime dependencies\n', publishedAt: iso(900), isDraft: false, isPrerelease: false, url: 'https://github.com/octocat/hello-world/releases/tag/v1.2.0', assets: [{ name: 'dsh-github-lite-1.2.0.tgz', size: 184320, downloadCount: 128 }, { name: 'SHA256SUMS', size: 512, downloadCount: 33 }] });
      process.exit(0);
    }
    if (['create', 'upload', 'download', 'delete'].includes(sub)) { recordWrite('release.' + sub); print(`✓ release ${sub} ok`); process.exit(0); }
  }
  if (cmd === 'label') {
    const sub = args[1];
    if (sub === 'list') { print([{ name: 'bug', color: 'd73a4a', description: "Something isn't working" }, { name: 'documentation', color: '0075ca', description: 'Improvements or additions to documentation' }, { name: 'enhancement', color: 'a2eeef', description: 'New feature or request' }, { name: 'good first issue', color: '7057ff', description: 'Good for newcomers' }, { name: 'P1', color: 'b60205', description: 'Urgent' }]); process.exit(0); }
    if (['create', 'edit', 'delete', 'clone'].includes(sub)) { recordWrite('label.' + sub); print(`✓ label ${sub} ok`); process.exit(0); }
  }
  if (cmd === 'secret') {
    const sub = args[1];
    if (sub === 'list') { print([{ name: 'DEPLOY_KEY', updatedAt: iso(4000) }, { name: 'NPM_TOKEN', updatedAt: iso(220) }]); process.exit(0); }
    if (sub === 'set') { recordWrite('secret.set'); print('✓ Set Actions secret'); process.exit(0); }
    if (sub === 'delete') { recordWrite('secret.delete'); print('✓ Deleted Actions secret'); process.exit(0); }
  }
  if (cmd === 'variable') {
    const sub = args[1];
    if (sub === 'list') { print([{ name: 'NODE_ENV', value: 'production', updatedAt: iso(5000) }]); process.exit(0); }
    if (sub === 'get') { print('production'); process.exit(0); }
    if (sub === 'set') { recordWrite('variable.set'); print('✓ Set Actions variable'); process.exit(0); }
    if (sub === 'delete') { recordWrite('variable.delete'); print('✓ Deleted Actions variable'); process.exit(0); }
  }
  recordWrite('unknown');
  fail(`mock-gh: unsupported command: ${args.join(' ')}`);
} catch (err) {
  fail(`mock-gh internal error: ${err?.stack || err}`);
}
