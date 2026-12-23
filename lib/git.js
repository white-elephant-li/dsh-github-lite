/**
 * Local Git helpers. Everything here reads/writes only the user's working tree;
 * nothing in this module talks to GitHub.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export class GitError extends Error {
  constructor(message, code = 'git-error', extra = {}) {
    super(message);
    this.name = 'GitError';
    this.code = code;
    Object.assign(this, extra);
  }
}

const DEFAULT_TIMEOUT = 15000;
const MAX_BUFFER = 8 * 1024 * 1024;

function gitExec(gitPath, args, cwd, { timeoutMs = DEFAULT_TIMEOUT, maxBuffer = MAX_BUFFER } = {}) {
  return new Promise((resolve) => {
    execFile(gitPath, args, {
      cwd,
      timeout: timeoutMs,
      maxBuffer,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' },
    }, (error, stdout, stderr) => {
      resolve({
        ok: !error,
        stdout: String(stdout || ''),
        stderr: String(stderr || ''),
        error,
      });
    });
  });
}

/** Parse `owner/repo` out of an https/ssh GitHub remote URL. */
export function parseGithubRepo(url) {
  if (!url) return null;
  const raw = String(url).trim();
  const m = raw.match(/^(?:https?:\/\/|ssh:\/\/)?(?:[^@/\s]+@)?(?:www\.)?github\.com[:/]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i);
  if (m) return `${m[1]}/${m[2]}`;
  const m2 = raw.match(/^git@github\.com:([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/i);
  return m2 ? `${m2[1]}/${m2[2]}` : null;
}

export function normalizeRepoName(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s)) return null;
  return s;
}

export function createGit(cfg) {
  const gitPath = cfg.gitPath || 'git';

  async function run(cwd, args, opts) {
    return gitExec(gitPath, args, cwd, opts);
  }

  async function isRepo(cwd) {
    try {
      const r = await run(cwd, ['rev-parse', '--is-inside-work-tree']);
      return r.ok && r.stdout.trim() === 'true';
    } catch {
      return false;
    }
  }

  async function root(cwd) {
    const r = await run(cwd, ['rev-parse', '--show-toplevel']);
    return r.ok ? r.stdout.trim() : null;
  }

  async function remoteUrl(cwd) {
    let r = await run(cwd, ['remote', 'get-url', 'origin']);
    if (!r.ok || !r.stdout.trim()) r = await run(cwd, ['config', '--get', 'remote.origin.url']);
    return r.ok ? r.stdout.trim() : '';
  }

  function parseStatus(stdout) {
    const result = { branch: null, upstream: null, ahead: 0, behind: 0, files: [] };
    for (const line of stdout.split(/\r?\n/)) {
      if (!line) continue;
      if (line.startsWith('# branch.head ')) result.branch = line.slice('# branch.head '.length).trim();
      else if (line.startsWith('# branch.upstream ')) result.upstream = line.slice('# branch.upstream '.length).trim();
      else if (line.startsWith('# branch.ab ')) {
        const m = line.match(/\+(\d+)\s+-(\d+)/);
        if (m) { result.ahead = Number(m[1]); result.behind = Number(m[2]); }
      } else if (line.startsWith('1 ')) {
        const p = line.split(' ');
        result.files.push({ status: p[1]?.slice(0, 1) || 'M', path: p.slice(8).join(' ') });
      } else if (line.startsWith('2 ')) {
        const p = line.split(' ');
        const rest = p.slice(9).join(' ');
        const [file, orig] = rest.split('\t');
        result.files.push({ status: p[1]?.slice(0, 1) || 'R', path: file, origPath: orig });
      } else if (line.startsWith('u ')) {
        const p = line.split(' ');
        result.files.push({ status: 'U', path: p.slice(10).join(' ') });
      } else if (line.startsWith('? ')) {
        result.files.push({ status: '?', path: line.slice(2) });
      }
    }
    if (result.branch === '(detached)') result.branch = null;
    return result;
  }

  async function status(cwd) {
    const r = await run(cwd, ['status', '--porcelain=v2', '--branch', '--untracked-files=all', '-z'].filter(Boolean));
    // `-z` gives NUL-separated records and avoids quoting; use a dedicated parse.
    if (!r.ok) throw new GitError(r.stderr.trim() || 'git status 失败');
    const recs = r.stdout.split('\0').filter(Boolean);
    const result = { branch: null, upstream: null, ahead: 0, behind: 0, files: [] };
    for (let i = 0; i < recs.length; i++) {
      const line = recs[i];
      if (line.startsWith('# branch.head ')) result.branch = line.slice(14).trim();
      else if (line.startsWith('# branch.upstream ')) result.upstream = line.slice(18).trim();
      else if (line.startsWith('# branch.ab ')) {
        const m = line.match(/\+(\d+)\s+-(\d+)/);
        if (m) { result.ahead = Number(m[1]); result.behind = Number(m[2]); }
      } else if (line.startsWith('1 ')) {
        const p = line.split(' ');
        result.files.push({ status: p[1]?.slice(0, 1) || 'M', path: p.slice(8).join(' ') });
      } else if (line.startsWith('2 ')) {
        const p = line.split(' ');
        result.files.push({ status: p[1]?.slice(0, 1) || 'R', path: p.slice(9).join(' '), origPath: recs[++i] || undefined });
      } else if (line.startsWith('u ')) {
        const p = line.split(' ');
        result.files.push({ status: 'U', path: p.slice(10).join(' ') });
      } else if (line.startsWith('? ')) {
        result.files.push({ status: '?', path: line.slice(2) });
      }
    }
    if (result.branch === '(detached)') result.branch = null;
    return result;
  }

  async function branches(cwd) {
    const r = await run(cwd, ['for-each-ref', '--sort=-committerdate', '--format=%(refname:short)%09%(objectname:short)%09%(committerdate:iso-strict)%09%(HEAD)', 'refs/heads', 'refs/remotes']);
    const list = [];
    if (r.ok) {
      for (const line of r.stdout.split(/\r?\n/)) {
        if (!line.trim()) continue;
        const [name, sha, date, head] = line.split('\t');
        if (!name || name.endsWith('/HEAD') || name === 'origin') continue;
        const isRemote = name.startsWith('origin/');
        list.push({ name, short: isRemote ? name.slice('origin/'.length) : name, sha: sha || '', date: date || '', current: head === '*', remote: isRemote });
      }
    }
    return list;
  }

  async function switchBranch(cwd, branch) {
    const st = await status(cwd);
    if (st.files.length > 0) {
      throw new GitError(`工作区有 ${st.files.length} 个未提交改动，已阻止切换分支以保护代码。请先提交或暂存这些改动。`, 'dirty-worktree', { files: st.files.slice(0, 30) });
    }
    if (!/^[A-Za-z0-9_./-]+$/.test(branch) || branch.startsWith('-')) {
      throw new GitError('分支名不合法', 'bad-branch');
    }
    let r = await run(cwd, ['switch', branch]);
    if (!r.ok && /no such branch|did not match any/i.test(r.stderr)) {
      // Remote-tracking branch → create a local tracking branch.
      const remoteName = branch.startsWith('origin/') ? branch : `origin/${branch}`;
      r = await run(cwd, ['switch', '--track', remoteName]);
    }
    if (!r.ok) {
      const msg = (r.stderr || r.stdout).split(/\r?\n/).filter(Boolean).slice(0, 2).join(' ') || '切换分支失败';
      throw new GitError(`切换分支失败：${msg}`, 'switch-failed');
    }
    return status(cwd);
  }

  async function log(cwd, { skip = 0, limit = 15 } = {}) {
    const fmt = '%H%x1f%h%x1f%an%x1f%ae%x1f%aI%x1f%s%x1f%D';
    const r = await run(cwd, ['log', `--skip=${Number(skip) || 0}`, '-n', String(Math.min(Math.max(Number(limit) || 15, 1), 100)), `--format=${fmt}`]);
    if (!r.ok) return { commits: [], total: 0 };
    const commits = r.stdout.split(/\r?\n/).filter(Boolean).map((line) => {
      const [sha, shortSha, author, email, date, subject, refs] = line.split('\x1f');
      return { sha, shortSha, author, email, date, subject, refs: refs || '' };
    });
    let total = 0;
    const c = await run(cwd, ['rev-list', '--count', 'HEAD']);
    if (c.ok) total = Number(c.stdout.trim()) || 0;
    return { commits, total };
  }

  async function commitDetail(cwd, sha) {
    if (!/^[0-9a-fA-F]{4,40}$/.test(sha)) throw new GitError('提交 SHA 不合法', 'bad-sha');
    const meta = await run(cwd, ['show', '-s', '--format=%H%x1f%an%x1f%ae%x1f%aI%x1f%s%x1f%b', sha]);
    if (!meta.ok) throw new GitError('未找到该提交', 'commit-not-found');
    const [fullSha, author, email, date, subject, body] = meta.stdout.split('\x1f');
    const stat = await run(cwd, ['show', '--numstat', '--format=', sha]);
    const files = [];
    for (const line of stat.stdout.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [add, del, ...rest] = line.split('\t');
      files.push({ path: rest.join('\t'), additions: add === '-' ? 0 : Number(add), deletions: del === '-' ? 0 : Number(del), binary: add === '-' });
    }
    const diff = await run(cwd, ['show', '--format=', '--patch', sha], { maxBuffer: 4 * 1024 * 1024 });
    let patch = diff.stdout || '';
    let truncated = false;
    const MAX = 512 * 1024;
    if (patch.length > MAX) { patch = patch.slice(0, MAX); truncated = true; }
    return { sha: fullSha || sha, shortSha: (fullSha || sha).slice(0, 7), author, email, date, subject, body: (body || '').trim(), files, patch, truncated };
  }

  async function fileDiff(cwd, filePath, { sha, staged } = {}) {
    const rel = String(filePath || '').replace(/\\/g, '/');
    if (!rel || rel.includes('\0')) throw new GitError('文件路径不合法', 'bad-path');
    const args = sha ? ['show', '--format=', '--patch', sha, '--', rel] : staged ? ['diff', '--cached', '--', rel] : ['diff', '--', rel];
    const r = await run(cwd, args, { maxBuffer: 4 * 1024 * 1024 });
    let patch = r.stdout || '';
    if (!patch.trim() && !sha) {
      // Untracked file: synthesize an all-added patch so the viewer still works.
      const abs = path.resolve(cwd, rel);
      try {
        const st = fs.statSync(abs);
        if (st.isFile() && st.size < 512 * 1024) {
          const text = fs.readFileSync(abs, 'utf8');
          if (!text.includes('\0')) {
            const lines = text.split(/\r?\n/);
            const body = lines.map((l) => '+' + l).join('\n');
            patch = `diff --git a/${rel} b/${rel}\nnew file mode 100644\n--- /dev/null\n+++ b/${rel}\n@@ -0,0 +1,${lines.length} @@\n${body}\n`;
          } else {
            return { path: rel, patch: '', binary: true, truncated: false, untracked: true };
          }
        } else {
          return { path: rel, patch: '', binary: true, truncated: false, untracked: true };
        }
      } catch {
        return { path: rel, patch: '', binary: false, truncated: false, missing: true };
      }
    }
    let truncated = false;
    const MAX = 512 * 1024;
    if (patch.length > MAX) { patch = patch.slice(0, MAX); truncated = true; }
    return { path: rel, patch, binary: /Binary files? /.test(patch) || /GIT binary patch/.test(patch), truncated, staged: !!staged, sha: sha || undefined };
  }

  async function commitInfo(cwd) {
    // Detached HEAD or a branch without commits: keep branch display useful.
    const r = await run(cwd, ['branch', '--show-current']);
    return r.ok ? r.stdout.trim() : '';
  }

  return { run, isRepo, root, remoteUrl, parseStatus, status, branches, switchBranch, log, commitDetail, fileDiff, commitInfo };
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.cache', 'coverage', 'vendor', '.venv', 'venv', 'target', 'bin', 'obj', '.idea', '.vscode', '.dsh-worktrees']);

/**
 * Bounded discovery of local Git repositories under a workspace directory:
 * depth <= 2 (root + one level of siblings + one nested level), <= 24 repositories,
 * <= 300 visited directories. Returns { repositories, complete }.
 */
export async function discoverLocalRepos(git, workspacePath, { maxRepos = 24, maxDirs = 300, maxDepth = 2 } = {}) {
  const out = [];
  const visited = { dirs: 0 };
  let complete = true;
  const visitedReal = new Set();
  // Cheap filesystem pre-check: a work tree always has a `.git` directory (or a `.git` file for
  // worktrees/submodules). Avoid spawning git for every non-repository directory in the workspace.
  const hasGitEntry = (dir) => { try { fs.lstatSync(path.join(dir, '.git')); return true; } catch { return false; } };

  const tryAdd = async (dir, depth) => {
    let real;
    try { real = fs.realpathSync(dir); } catch { return false; }
    if (visitedReal.has(real)) return false;
    visitedReal.add(real);
    const isRepo = hasGitEntry(dir) && await git.isRepo(dir);
    if (!isRepo) return false;
    let rootDir;
    try { rootDir = await git.root(dir); } catch { rootDir = null; }
    if (!rootDir) return false;
    const realRoot = (() => { try { return fs.realpathSync(rootDir); } catch { return rootDir; } })();
    if (out.some((r) => r.root === realRoot)) return true;
    if (out.length >= maxRepos) { complete = false; return true; }
    let st = null;
    try { st = await git.status(realRoot); } catch { /* ignore */ }
    let remote = '';
    try { remote = await git.remoteUrl(realRoot); } catch { /* ignore */ }
    out.push({
      root: realRoot,
      relativePath: path.relative(workspacePath, realRoot).replace(/\\/g, '/') || '.',
      name: path.basename(realRoot),
      branch: st?.branch || null,
      dirty: st?.files.length || 0,
      ahead: st?.ahead || 0,
      behind: st?.behind || 0,
      remote,
      repo: parseGithubRepo(remote),
      depth,
    });
    return true;
  };

  if (!workspacePath) return { repositories: [], complete: false };
  const first = await tryAdd(workspacePath, 0);
  if (first) return { repositories: out, complete: true };

  const walk = async (dir, depth) => {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch { complete = false; return; }
    for (const e of entries) {
      if (!e.isDirectory() || SKIP_DIRS.has(e.name)) continue;
      if (visited.dirs >= maxDirs) { complete = false; return; }
      visited.dirs++;
      const full = path.join(dir, e.name);
      let real;
      try { real = fs.realpathSync(full); } catch { continue; }
      if (visitedReal.has(real)) continue;
      if (hasGitEntry(full) && await git.isRepo(full)) {
        await tryAdd(full, depth + 1);
      } else {
        visitedReal.add(real);
        await walk(full, depth + 1);
      }
    }
  };
  visitedReal.add(await (async () => { try { return fs.realpathSync(workspacePath); } catch { return workspacePath; } })());
  await walk(workspacePath, 0);
  return { repositories: out, complete };
}
