/**
 * GithubLite host service: the single place that knows how to turn GitHub CLI / local Git
 * output into the compact JSON shapes used by both the Agent tools and the Web UI.
 */
import path from 'node:path';
import fs from 'node:fs';
import { createGh, GhError, classifyGhError, relativeCwd, workspaceCwdForHost } from './gh.js';
import { createGit, discoverLocalRepos, normalizeRepoName, parseGithubRepo, GitError } from './git.js';
import { createAudit } from './audit.js';

const ACCOUNT_TTL = 5 * 60 * 1000;

function firstLine(text, max = 300) {
  const s = String(text || '').split(/\r?\n/).map((l) => l.trim()).find(Boolean) || '';
  return s.slice(0, max);
}

function ghErrInfo(err) {
  return {
    code: err?.code || 'gh-error',
    message: err?.message || String(err),
    hint: err?.hint || '',
  };
}

function normalizeSearchRepo(item) {
  return item?.repository?.nameWithOwner || item?.repository?.fullName || item?.repo || '';
}

function normalizeSearchIssue(item) {
  return {
    number: item.number,
    title: item.title,
    state: String(item.state || '').toLowerCase(),
    stateReason: item.stateReason || null,
    repo: normalizeSearchRepo(item),
    url: item.url || item.html_url || '',
    updatedAt: item.updatedAt || item.updated_at || '',
    createdAt: item.createdAt || item.created_at || '',
    labels: (item.labels || []).map((l) => (typeof l === 'string' ? { name: l } : { name: l.name, color: l.color })),
    author: item.author?.login || item.user?.login || '',
    commentsCount: item.commentsCount ?? item.comments ?? 0,
  };
}

function normalizeSearchPr(item) {
  return {
    number: item.number,
    title: item.title,
    state: String(item.state || '').toLowerCase(),
    isDraft: item.isDraft === true || item.draft === true,
    repo: normalizeSearchRepo(item),
    url: item.url || item.html_url || '',
    updatedAt: item.updatedAt || item.updated_at || '',
    createdAt: item.createdAt || item.created_at || '',
    author: item.author?.login || item.user?.login || '',
    commentsCount: item.commentsCount ?? item.comments ?? 0,
  };
}

function normalizePr(item) {
  return {
    number: item.number,
    title: item.title,
    state: String(item.state || '').toLowerCase(),
    isDraft: item.isDraft === true,
    author: item.author?.login || '',
    createdAt: item.createdAt || '',
    updatedAt: item.updatedAt || '',
    mergedAt: item.mergedAt || null,
    url: item.url || '',
    reviewDecision: item.reviewDecision || '',
    mergeable: item.mergeable || '',
    mergeStateStatus: item.mergeStateStatus || '',
    labels: (item.labels || []).map((l) => ({ name: l.name, color: l.color || '' })),
    statusCheckRollup: item.statusCheckRollup || [],
    commentsCount: Array.isArray(item.comments) ? item.comments.length : (item.commentsCount || 0),
  };
}

function normalizeRollup(items) {
  if (!Array.isArray(items)) return [];
  return items.map((c) => {
    if (c.__typename === 'StatusContext' || c.context) {
      return {
        name: c.context || c.name || 'status',
        state: c.state === 'SUCCESS' ? 'success' : c.state === 'PENDING' ? 'pending' : c.state === 'ERROR' || c.state === 'FAILURE' ? 'failure' : 'neutral',
        description: c.description || '',
        url: c.targetUrl || c.url || '',
        workflow: '',
      };
    }
    return {
      name: c.name || 'check',
      state: c.status !== 'COMPLETED' ? 'pending' : c.conclusion === 'SUCCESS' || c.conclusion === 'NEUTRAL' || c.conclusion === 'SKIPPED' ? (c.conclusion === 'SUCCESS' ? 'success' : 'neutral') : c.conclusion === 'FAILURE' || c.conclusion === 'TIMED_OUT' || c.conclusion === 'CANCELLED' || c.conclusion === 'ACTION_REQUIRED' || c.conclusion === 'STARTUP_FAILURE' ? 'failure' : 'neutral',
      description: c.conclusion || c.status || '',
      url: c.detailsUrl || c.url || '',
      workflow: c.workflowName || '',
    };
  });
}

export class GithubLite {
  constructor(ctx, cfg) {
    this.ctx = ctx;
    this.cfg = cfg;
    this.gh = createGh(cfg);
    this.git = createGit(cfg);
    this.audit = createAudit(cfg);
    this.cache = new Map();
    this.inflight = new Map();
    this.log = (msg) => console.warn(`[dsh-github-lite] ${msg}`);
  }

  service(name) {
    try { return this.ctx?.get?.(name); } catch { return undefined; }
  }

  /** Replaced by index.js with the per-call approval set; tests may override it too. */
  wasApproved() { return false; }

  async cached(key, ttlMs, fn, force = false) {
    const hit = this.cache.get(key);
    if (!force && hit && Date.now() - hit.at < ttlMs) return hit.value;
    if (!force && this.inflight.has(key)) return this.inflight.get(key);
    const p = (async () => {
      try {
        const value = await fn();
        this.cache.set(key, { at: Date.now(), value });
        return value;
      } finally {
        this.inflight.delete(key);
      }
    })();
    this.inflight.set(key, p);
    return p;
  }

  clearCache() { this.cache.clear(); }

  // ---------------------------------------------------------------- workspaces

  /**
   * Directories of a workspace's default environment.
   * DSH 0.4 moved `Workspace.path` into an environment record ({kind:'dir', path});
   * DSH 0.3 exposed it as `Workspace.path`. New model first, legacy fallback second.
   */
  workspaceDirectories(registry, w) {
    const envs = registry?.environments;
    if (envs && typeof envs.mainDirectory === 'function' && w?.defaultEnvironmentId) {
      const dirs = [];
      const push = (p) => { if (typeof p === 'string' && p && !dirs.includes(p)) dirs.push(p); };
      try { push(envs.mainDirectory(w.defaultEnvironmentId)); } catch { /* unknown environment */ }
      try {
        const env = typeof envs.get === 'function' ? envs.get(w.defaultEnvironmentId) : null;
        if (env && Array.isArray(env.resources)) {
          for (const resource of env.resources) {
            if (resource && resource.kind === 'dir') push(resource.path);
          }
        }
      } catch { /* optional environment snapshot */ }
      if (dirs.length) return dirs;
    }
    return typeof w?.path === 'string' && w.path ? [w.path] : [];
  }

  listWorkspaces() {
    const registry = this.service('workspaceRegistry');
    if (!registry || typeof registry.list !== 'function') return [];
    try {
      return registry.list().map((w) => {
        const paths = this.workspaceDirectories(registry, w);
        return {
          id: String(w.id ?? ''),
          title: String(w.title ?? ''),
          path: paths[0] || '',
          paths,
          updatedAt: w.updatedAt ?? null,
          sessionIds: Array.isArray(w.sessionIds) ? [...w.sessionIds].map(String) : [],
        };
      }).filter((w) => w.path);
    } catch (err) {
      this.log(`读取工作区列表失败：${err.message}`);
      return [];
    }
  }

  isRegisteredPath(candidate) {
    if (!candidate || typeof candidate !== 'string') return false;
    const norm = (p) => path.resolve(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    const target = norm(candidate);
    return this.listWorkspaces().some((w) => {
      const dirs = Array.isArray(w.paths) && w.paths.length ? w.paths : [w.path];
      return dirs.some((dir) => {
        const base = norm(dir);
        return target === base || target.startsWith(base + '/');
      });
    });
  }

  workspaceForPath(candidate) {
    const norm = (p) => path.resolve(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    const target = norm(candidate);
    const list = [];
    for (const w of this.listWorkspaces()) {
      const dirs = Array.isArray(w.paths) && w.paths.length ? w.paths : [w.path];
      for (const dir of dirs) list.push({ ...w, path: dir, workspacePath: w.path, _n: norm(dir) });
    }
    list.sort((a, b) => b._n.length - a._n.length);
    return list.find((w) => target === w._n || target.startsWith(w._n + '/')) || null;
  }

  /** Find the working directory for a tool call (the DSH ToolRunContext carries only the agent id). */
  resolveCwd(exec) {
    if (exec?.host?.cwd) return exec.host.cwd;
    if (exec?.cwd) return exec.cwd;
    const session = exec?.agent?.session;
    if (session) {
      const wd = this.service('workingDirectory');
      try {
        if (wd && typeof wd.get === 'function') {
          const p = wd.get(session);
          if (p) return p;
        }
      } catch { /* optional */ }
    }
    const ids = [exec?.agent?.id, exec?.sessionId, process.env.DSH_SESSION_ID].filter((x) => typeof x === 'string' && x);
    for (const id of ids) {
      const ws = this.listWorkspaces().find((w) => w.sessionIds.includes(id));
      if (ws?.path) return ws.path;
    }
    return process.cwd();
  }

  async detectLocal(dir) {
    const base = { isGit: false, root: null, branch: null, upstream: null, dirty: 0, ahead: 0, behind: 0, remoteUrl: '', repo: null };
    if (!dir) return base;
    try {
      if (!(await this.git.isRepo(dir))) return base;
      const root = await this.git.root(dir);
      if (!root) return base;
      const st = await this.git.status(root);
      const remoteUrl = await this.git.remoteUrl(root);
      return { isGit: true, root, branch: st.branch, upstream: st.upstream, dirty: st.files.length, ahead: st.ahead, behind: st.behind, remoteUrl, repo: parseGithubRepo(remoteUrl) };
    } catch {
      return base;
    }
  }

  async scanWorkspaces() {
    const lists = this.listWorkspaces();
    const out = [];
    for (const w of lists) {
      const local = await this.detectLocal(w.path);
      if (local.isGit) {
        out.push({ id: w.id, title: w.title || path.basename(w.path), path: w.path, ...local, isGit: true, children: [], complete: true, localRepoCount: 1 });
        continue;
      }
      const scan = await discoverLocalRepos(this.git, w.path);
      const children = [];
      for (const r of scan.repositories) {
        let repo = r.repo;
        let description = '';
        children.push({
          root: r.root, relativePath: r.relativePath, name: r.name, isGit: true,
          branch: r.branch, dirty: r.dirty, ahead: r.ahead, behind: r.behind, remoteUrl: r.remote, repo,
          title: r.name,
        });
      }
      out.push({
        id: w.id, title: w.title || path.basename(w.path), path: w.path,
        isGit: false, root: null, branch: null, dirty: 0, ahead: 0, behind: 0, remoteUrl: '', repo: null,
        children, complete: scan.complete !== false, localRepoCount: children.length,
      });
    }
    return out;
  }

  // ---------------------------------------------------------------- account / global

  async account(force = false) {
    return this.cached('account', ACCOUNT_TTL, async () => {
      const u = await this.gh.json(['api', 'user'], { timeoutMs: 15000 });
      if (!u || !u.login) throw new GhError('无法读取 GitHub 账号信息', 'gh-auth', '请执行 gh auth login 后重试。');
      return { login: u.login, name: u.name || '', avatarUrl: u.avatar_url || '', htmlUrl: u.html_url || `https://github.com/${u.login}` };
    }, force);
  }

  async myRepos(limit = 30) {
    const rows = await this.gh.json(['repo', 'list', '--json', 'nameWithOwner,description,isPrivate,isFork,stargazerCount,updatedAt,url,visibility', '--limit', String(limit)]);
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      nameWithOwner: r.nameWithOwner, description: r.description || '', isPrivate: r.isPrivate === true, isFork: r.isFork === true,
      stars: r.stargazerCount || 0, updatedAt: r.updatedAt || '', url: r.url || '', visibility: r.visibility || (r.isPrivate ? 'private' : 'public'),
    }));
  }

  async searchMyPulls(limit = 30) {
    const rows = await this.gh.json(['search', 'prs', '--author', '@me', '--state', 'open', '--limit', String(limit), '--json', 'number,title,state,isDraft,repository,url,updatedAt,createdAt,commentsCount,author']);
    return (Array.isArray(rows) ? rows : []).map(normalizeSearchPr);
  }

  async searchMyIssues(limit = 30, flag = '--assignee') {
    const rows = await this.gh.json(['search', 'issues', flag, '@me', '--state', 'open', '--limit', String(limit), '--json', 'number,title,state,repository,url,updatedAt,createdAt,labels,author,commentsCount']);
    return (Array.isArray(rows) ? rows : []).map(normalizeSearchIssue);
  }

  async getOverview({ force = false } = {}) {
    const ttl = Math.max(3000, (this.cfg.cacheTtlMs || 15000) * 2);
    return this.cached('overview', ttl, async () => {
      const warnings = [];
      const safe = async (label, fn) => { try { return await fn(); } catch (err) { warnings.push({ scope: label, ...ghErrInfo(err) }); return null; } };
      const [account, workspaces, repos, pulls, assigned, created] = await Promise.all([
        safe('account', () => this.account(force)),
        safe('workspaces', () => this.scanWorkspaces()),
        safe('repos', () => this.myRepos()),
        safe('pulls', () => this.searchMyPulls()),
        safe('issues', () => this.searchMyIssues(30, '--assignee')),
        safe('issues', () => this.searchMyIssues(30, '--author')),
      ]);
      const authError = warnings.find((w) => ['gh-missing', 'gh-auth', 'gh-network', 'gh-scope'].includes(w.code)) || null;
      // Merge issues by repo+number, keeping the strongest category info.
      const merged = new Map();
      for (const [key, list] of [['assigned', assigned || []], ['created', created || []]]) {
        for (const it of list) {
          const k = `${it.repo}#${it.number}`;
          const cur = merged.get(k) || { ...it, assigned: false, created: false };
          cur[key] = true;
          merged.set(k, cur);
        }
      }
      const issues = [...merged.values()];
      return {
        account: account || null,
        authError,
        warnings,
        workspaces: workspaces || [],
        repos: repos || [],
        pulls: pulls || [],
        issues,
        generatedAt: new Date().toISOString(),
      };
    }, force);
  }

  // ---------------------------------------------------------------- repo detail (rightbar)

  async resolveLocalSelection(cwd, relativePath) {
    if (!cwd || typeof cwd !== 'string') throw new GhError('缺少工作目录', 'bad-request', '');
    if (!this.isRegisteredPath(cwd)) throw new GhError('该目录不是 DSH 已注册的工作区，已拒绝访问。', 'forbidden-workspace', '请重新打开工作区后刷新。');
    const ws = this.workspaceForPath(cwd);
    const base = ws.path;
    const scan = await discoverLocalRepos(this.git, base);
    const repos = scan.repositories;
    let chosen = null;
    const rel = relativePath && relativePath !== '.' ? String(relativePath) : null;
    if (rel) {
      const normRel = rel.replace(/\\/g, '/');
      chosen = repos.find((r) => r.relativePath.replace(/\\/g, '/') === normRel) || null;
    } else if (repos.length === 1) {
      chosen = repos[0];
    } else if (repos.length > 1) {
      chosen = repos.find((r) => r.relativePath === '.') || null;
    }
    return { base, ws, repos, chosen, complete: scan.complete !== false };
  }

  async getRepoOverview({ cwd, relativePath, force = false }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    const key = `repo:${sel.base}|${relativePath || ''}`;
    const ttl = this.cfg.cacheTtlMs || 15000;
    return this.cached(key, ttl, async () => {
      const warnings = [];
      const safe = async (label, fn) => { try { return await fn(); } catch (err) { if (err?.code !== 'gh-not-found') warnings.push({ scope: label, ...ghErrInfo(err) }); return null; } };
      const localRepos = sel.repos.map((r) => ({ root: r.root, relativePath: r.relativePath || '.', name: r.name, repo: r.repo || '', branch: r.branch || null }));
      const chosen = sel.chosen;
      if (!chosen) {
        return {
          cwd: sel.base, workspace: sel.ws, localRepos, local: null, repo: null, repoName: null,
          prs: [], issues: [], runs: [], release: null, warnings,
          reason: sel.repos.length > 1 ? 'choose-repo' : 'no-git',
          complete: sel.complete, generatedAt: new Date().toISOString(),
        };
      }
      let st = null;
      let branches = [];
      let commits = { commits: [], total: 0 };
      try { st = await this.git.status(chosen.root); } catch (err) { warnings.push({ scope: 'local', code: err.code || 'git-error', message: err.message, hint: '' }); }
      try { branches = await this.git.branches(chosen.root); } catch { /* optional */ }
      try { commits = await this.git.log(chosen.root, { skip: 0, limit: 15 }); } catch { /* optional */ }
      const remoteUrl = await this.git.remoteUrl(chosen.root).catch(() => '');
      const repoName = parseGithubRepo(remoteUrl);
      if (!repoName) {
        return {
          cwd: sel.base, workspace: sel.ws, localRepos, repoName: null, repo: null, prs: [], issues: [], runs: [], release: null, warnings,
          local: {
            root: chosen.root, relativePath: chosen.relativePath || '.', name: chosen.name, remoteUrl,
            branch: st?.branch || null, upstream: st?.upstream || null, ahead: st?.ahead || 0, behind: st?.behind || 0,
            files: st?.files || [], totalChanged: st?.files?.length || 0, clean: (st?.files?.length || 0) === 0,
            branches, commits: commits.commits, commitTotal: commits.total, hasMoreCommits: commits.commits.length < commits.total,
          },
          generatedAt: new Date().toISOString(),
        };
      }
      const [repo, prs, issues, runs, release] = await Promise.all([
        safe('repo', () => this.gh.json(['repo', 'view', repoName, '--json', 'nameWithOwner,description,defaultBranchRef,stargazerCount,forkCount,isPrivate,url,viewerPermission,visibility'])),
        safe('prs', () => this.gh.json(['pr', 'list', '-R', repoName, '--state', 'all', '--limit', '20', '--json', 'number,title,state,isDraft,author,createdAt,updatedAt,mergedAt,url,reviewDecision,mergeable,mergeStateStatus,labels,statusCheckRollup,comments'])),
        safe('issues', () => this.gh.json(['issue', 'list', '-R', repoName, '--state', 'all', '--limit', '20', '--json', 'number,title,state,stateReason,author,createdAt,updatedAt,closedAt,url,labels,assignees,comments'])),
        safe('runs', () => this.gh.json(['run', 'list', '-R', repoName, '--limit', '10', '--json', 'databaseId,displayTitle,event,headBranch,headSha,name,status,conclusion,createdAt,updatedAt,url,workflowName,number'])),
        safe('release', () => this.gh.json(['release', 'view', '-R', repoName, '--json', 'tagName,name,publishedAt,isPrerelease,url'])),
      ]);
      const warningFor = (scope) => warnings.find((w) => w.scope === scope);
      return {
        cwd: sel.base, workspace: sel.ws, localRepos, repoName,
        repo: repo ? {
          nameWithOwner: repo.nameWithOwner, description: repo.description || '', defaultBranch: repo.defaultBranchRef?.name || '',
          stars: repo.stargazerCount || 0, forks: repo.forkCount || 0, isPrivate: repo.isPrivate === true, url: repo.url || `https://github.com/${repoName}`,
          viewerPermission: repo.viewerPermission || '', visibility: repo.visibility || '',
        } : null,
        local: {
          root: chosen.root, relativePath: chosen.relativePath || '.', name: chosen.name, remoteUrl,
          branch: st?.branch || null, upstream: st?.upstream || null, ahead: st?.ahead || 0, behind: st?.behind || 0,
          files: st?.files || [], totalChanged: st?.files?.length || 0, clean: (st?.files?.length || 0) === 0,
          branches, commits: commits.commits, commitTotal: commits.total, hasMoreCommits: commits.commits.length < commits.total,
        },
        prs: Array.isArray(prs) ? prs.map(normalizePr) : [],
        issues: Array.isArray(issues) ? issues.map((i) => ({
          number: i.number, title: i.title, state: String(i.state || '').toLowerCase(), stateReason: i.stateReason || null, author: i.author?.login || '',
          createdAt: i.createdAt || '', updatedAt: i.updatedAt || '', closedAt: i.closedAt || null, url: i.url || '',
          labels: (i.labels || []).map((l) => ({ name: l.name, color: l.color || '' })), assignees: (i.assignees || []).map((a) => a.login).filter(Boolean),
          commentsCount: Array.isArray(i.comments) ? i.comments.length : 0,
        })) : [],
        runs: Array.isArray(runs) ? runs.map((r) => ({
          id: r.databaseId, number: r.number, name: r.name || r.workflowName || '', workflowName: r.workflowName || '', displayTitle: r.displayTitle || r.name || '',
          event: r.event || '', headBranch: r.headBranch || '', headSha: r.headSha || '', status: r.status || '', conclusion: r.conclusion || '',
          createdAt: r.createdAt || '', updatedAt: r.updatedAt || '', url: r.url || '',
        })) : [],
        release: release ? { tagName: release.tagName, name: release.name || '', publishedAt: release.publishedAt || '', isPrerelease: release.isPrerelease === true, url: release.url || '' } : null,
        warnings: warnings.filter((w) => !['repo', 'prs', 'issues', 'runs', 'release'].includes(w.scope) || true),
        errors: { repo: warningFor('repo') || null, prs: warningFor('prs') || null, issues: warningFor('issues') || null, runs: warningFor('runs') || null, release: warningFor('release') || null },
        generatedAt: new Date().toISOString(),
      };
    }, force);
  }

  async repoForSelection({ cwd, relativePath }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '请在右栏选择要查看的本地仓库。');
    const remoteUrl = await this.git.remoteUrl(sel.chosen.root).catch(() => '');
    const repo = parseGithubRepo(remoteUrl);
    if (!repo) throw new GhError('该本地仓库没有关联 GitHub 远端（origin）', 'no-github-remote', '请为 origin 设置 github.com 仓库地址。');
    return { ...sel, repo, root: sel.chosen.root };
  }

  async getBranches({ cwd, relativePath }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '');
    return { branches: await this.git.branches(sel.chosen.root) };
  }

  async getCommits({ cwd, relativePath, skip, limit }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '');
    const s = Math.max(0, Number(skip) || 0);
    const l = Math.min(60, Math.max(1, Number(limit) || 20));
    return this.git.log(sel.chosen.root, { skip: s, limit: l });
  }

  async switchBranch({ cwd, relativePath, branch }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '');
    const st = await this.git.switchBranch(sel.chosen.root, String(branch || ''));
    this.clearCache();
    return { branch: st.branch, files: st.files, ahead: st.ahead, behind: st.behind };
  }

  async getCommitDetail({ cwd, relativePath, sha }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '');
    return this.git.commitDetail(sel.chosen.root, String(sha || ''));
  }

  async getFileDiff({ cwd, relativePath, path: filePath, sha, staged }) {
    const sel = await this.resolveLocalSelection(cwd, relativePath);
    if (!sel.chosen) throw new GhError('未选择本地 Git 仓库', 'no-repo', '');
    return this.git.fileDiff(sel.chosen.root, String(filePath || ''), { sha: sha || undefined, staged });
  }

  // ---------------------------------------------------------------- detail views

  async getPrDetail({ repo, number }) {
    const repoName = normalizeRepoName(repo);
    const n = Number(number);
    if (!repoName || !Number.isInteger(n) || n <= 0) throw new GhError('repo 或 PR 编号不合法', 'bad-request', '');
    const fields = 'number,title,body,state,isDraft,author,createdAt,updatedAt,mergedAt,closedAt,url,reviewDecision,mergeable,mergeStateStatus,additions,deletions,changedFiles,headRefName,headRefOid,baseRefName,baseRefOid,labels,assignees,milestone,comments,reviews,files,commits,statusCheckRollup,closingIssuesReferences';
    const [pr, diff] = await Promise.all([
      this.gh.json(['pr', 'view', String(n), '-R', repoName, '--json', fields], { maxBytes: 8 * 1024 * 1024 }),
      this.gh.run(['pr', 'diff', String(n), '-R', repoName], { maxBytes: 2 * 1024 * 1024, allowTruncate: true, allowFailure: true }),
    ]);
    if (!pr) throw new GhError('未找到该 PR', 'gh-not-found', '');
    let patch = diff.stdout || '';
    const truncated = diff.truncated === true || patch.length > 1_000_000;
    if (patch.length > 1_000_000) patch = patch.slice(0, 1_000_000);
    const comments = (pr.comments || []).map((c) => ({ author: c.author?.login || 'ghost', body: c.body || '', createdAt: c.createdAt || '', url: c.url || '', authorAssociation: c.authorAssociation || '' }));
    const reviews = (pr.reviews || []).map((r) => ({ author: r.author?.login || 'ghost', body: r.body || '', state: r.state || '', submittedAt: r.submittedAt || '' }));
    return {
      repo: repoName,
      pr: {
        number: pr.number, title: pr.title, body: pr.body || '', state: String(pr.state || '').toLowerCase(), isDraft: pr.isDraft === true,
        author: pr.author?.login || 'ghost', createdAt: pr.createdAt || '', updatedAt: pr.updatedAt || '', mergedAt: pr.mergedAt || null, closedAt: pr.closedAt || null, url: pr.url || '',
        reviewDecision: pr.reviewDecision || '', mergeable: pr.mergeable || '', mergeStateStatus: pr.mergeStateStatus || '',
        additions: pr.additions || 0, deletions: pr.deletions || 0, changedFiles: pr.changedFiles || 0,
        headRefName: pr.headRefName || '', headRefOid: pr.headRefOid || '', baseRefName: pr.baseRefName || '', baseRefOid: pr.baseRefOid || '',
        labels: (pr.labels || []).map((l) => ({ name: l.name, color: l.color || '' })),
        assignees: (pr.assignees || []).map((a) => a.login).filter(Boolean),
        milestone: pr.milestone?.title || null,
        commitCount: Array.isArray(pr.commits) ? pr.commits.length : 0,
        closingIssues: (pr.closingIssuesReferences || []).map((i) => ({ number: i.number, title: i.title || '', url: i.url || '' })),
      },
      files: (pr.files || []).map((f) => ({ path: f.path, additions: f.additions || 0, deletions: f.deletions || 0, changeType: f.changeType || 'MODIFIED' })),
      checks: normalizeRollup(pr.statusCheckRollup),
      comments, reviews,
      diff: { patch, truncated },
    };
  }

  async getIssueDetail({ repo, number }) {
    const repoName = normalizeRepoName(repo);
    const n = Number(number);
    if (!repoName || !Number.isInteger(n) || n <= 0) throw new GhError('repo 或 Issue 编号不合法', 'bad-request', '');
    const issue = await this.gh.json(['issue', 'view', String(n), '-R', repoName, '--json', 'number,title,body,state,stateReason,author,createdAt,updatedAt,closedAt,url,labels,assignees,milestone,comments'], { maxBytes: 2 * 1024 * 1024 });
    if (!issue) throw new GhError('未找到该 Issue', 'gh-not-found', '');
    return {
      repo: repoName,
      issue: {
        number: issue.number, title: issue.title, body: issue.body || '', state: String(issue.state || '').toLowerCase(), stateReason: issue.stateReason || null,
        author: issue.author?.login || 'ghost', createdAt: issue.createdAt || '', updatedAt: issue.updatedAt || '', closedAt: issue.closedAt || null, url: issue.url || '',
        labels: (issue.labels || []).map((l) => ({ name: l.name, color: l.color || '' })),
        assignees: (issue.assignees || []).map((a) => a.login).filter(Boolean),
        milestone: issue.milestone?.title || null,
      },
      comments: (issue.comments || []).map((c) => ({ author: c.author?.login || 'ghost', body: c.body || '', createdAt: c.createdAt || '', url: c.url || '', authorAssociation: c.authorAssociation || '' })),
    };
  }

  async getRunDetail({ repo, id }) {
    const repoName = normalizeRepoName(repo);
    const runId = String(id || '');
    if (!repoName || !/^\d+$/.test(runId)) throw new GhError('repo 或 run id 不合法', 'bad-request', '');
    const r = await this.gh.json(['run', 'view', runId, '-R', repoName, '--json', 'databaseId,name,displayTitle,workflowName,number,status,conclusion,event,headBranch,headSha,createdAt,startedAt,updatedAt,url,attempt,jobs'], { maxBytes: 2 * 1024 * 1024 });
    if (!r) throw new GhError('未找到该运行', 'gh-not-found', '');
    return {
      repo: repoName,
      run: {
        id: r.databaseId, name: r.name || '', workflowName: r.workflowName || r.name || '', displayTitle: r.displayTitle || '', number: r.number,
        status: r.status || '', conclusion: r.conclusion || '', event: r.event || '', headBranch: r.headBranch || '', headSha: r.headSha || '',
        createdAt: r.createdAt || '', startedAt: r.startedAt || '', updatedAt: r.updatedAt || '', url: r.url || '', attempt: r.attempt,
        jobs: (r.jobs || []).map((j) => ({
          id: j.databaseId, name: j.name, status: j.status, conclusion: j.conclusion || '', startedAt: j.startedAt || '', completedAt: j.completedAt || '',
          steps: (j.steps || []).map((s) => ({ number: s.number, name: s.name, status: s.status, conclusion: s.conclusion || '', startedAt: s.startedAt || '', completedAt: s.completedAt || '' })),
        })),
      },
    };
  }

  async getFailedLog({ repo, id }) {
    const repoName = normalizeRepoName(repo);
    const runId = String(id || '');
    if (!repoName || !/^\d+$/.test(runId)) throw new GhError('repo 或 run id 不合法', 'bad-request', '');
    const res = await this.gh.run(['run', 'view', runId, '-R', repoName, '--log-failed'], { maxBytes: 8 * 1024 * 1024, allowTruncate: true, timeoutMs: 90000 });
    const raw = res.stdout || '';
    return { runId, ...extractFailureBlocks(raw), sourceTruncated: res.truncated === true };
  }

  async getOrgs() {
    const rows = await this.gh.json(['api', 'user/orgs?per_page=50']);
    return (Array.isArray(rows) ? rows : []).map((o) => ({ login: o.login, avatarUrl: o.avatar_url || '', description: o.description || '' }));
  }

  async getOrgOverview(org) {
    if (!/^[A-Za-z0-9-]+$/.test(String(org || ''))) throw new GhError('组织名不合法', 'bad-request', '');
    const safe = async (fn) => { try { return await fn(); } catch (err) { return { __error: ghErrInfo(err) }; } };
    const [repos, pulls, issues] = await Promise.all([
      safe(() => this.gh.json(['api', `orgs/${org}/repos?per_page=30&sort=updated`])),
      safe(() => this.gh.json(['search', 'prs', '--owner', org, '--state', 'open', '--limit', '20', '--json', 'number,title,state,isDraft,repository,url,updatedAt,createdAt,author'])),
      safe(() => this.gh.json(['search', 'issues', '--owner', org, '--state', 'open', '--limit', '20', '--json', 'number,title,state,repository,url,updatedAt,createdAt,labels,author,commentsCount'])),
    ]);
    const errs = [repos, pulls, issues].filter((x) => x && x.__error).map((x) => x.__error);
    return {
      org,
      repos: Array.isArray(repos) ? repos.map((r) => ({ nameWithOwner: r.full_name, description: r.description || '', isPrivate: r.private === true, stars: r.stargazers_count || 0, language: r.language || '', updatedAt: r.updated_at || '', url: r.html_url || '' })) : [],
      pulls: Array.isArray(pulls) ? pulls.map(normalizeSearchPr) : [],
      issues: Array.isArray(issues) ? issues.map(normalizeSearchIssue) : [],
      errors: errs,
      generatedAt: new Date().toISOString(),
    };
  }

  /** Global search for the Agent tools (returns normalized, bounded rows). */
  async search(kind, query, { limit = 20, repo } = {}) {
    const n = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const q = String(query || '').trim();
    if (!q) throw new GhError('query 不能为空', 'bad-request', '');
    if (kind === 'repos') return this.gh.json(['search', 'repos', q, '--limit', String(n), '--json', 'fullName,description,stargazersCount,updatedAt,url,language,isPrivate']);
    if (kind === 'commits') return this.gh.json(['search', 'commits', q, '--limit', String(n), '--json', 'sha,message,repository,author,url']);
    if (kind === 'code') return this.gh.json(['search', 'code', q, '--limit', String(n), '--json', 'path,repository,url,textMatches']);
    if (kind === 'prs') return this.gh.json(['search', 'prs', q, '--limit', String(n), '--json', 'number,title,state,isDraft,repository,url,updatedAt,createdAt,author']);
    if (kind === 'issues') return this.gh.json(['search', 'issues', q, '--limit', String(n), '--json', 'number,title,state,repository,url,updatedAt,createdAt,labels,author,commentsCount']);
    throw new GhError('不支持的搜索类型', 'bad-request', '');
  }
}

// ---------------------------------------------------------------- CI failure extraction

const FAILURE_ANCHORS = [
  /(?:^|\s)FAILED(?:\s|$)/, /^FAIL\b/, /\bFAIL\b\s+/, /^\s*ERROR\b/, /(?:^|\s)error:\s/i, /\bpanic:/,
  /AssertionError/, /^npm ERR!/, /error TS\d+/, /Test Suites?:.*failed/i, /Tests:\s+\d+ failed/i,
  /Process completed with exit code/, /##\[error\]/, /\bFATAL\b/, /^\s*E\s+\w+Error:/, /Traceback \(most recent call last\)/,
  /^Error: /, /^TypeError: /, /^SyntaxError: /, /^ReferenceError: /, /✗|×/, /FAILED/,
];

export function extractFailureBlocks(raw, budget = 32000) {
  const text = String(raw || '');
  const lines = text.split(/\r?\n/);
  const isAnchor = (line) => FAILURE_ANCHORS.some((re) => re.test(line));
  const anchors = [];
  for (let i = 0; i < lines.length; i++) if (isAnchor(lines[i])) anchors.push(i);
  let reason = 'anchors';
  let blocks = [];
  if (anchors.length === 0) {
    reason = 'fallback-tail';
    const start = Math.max(0, lines.length - 200);
    blocks = [{ startLine: start + 1, endLine: lines.length, text: lines.slice(start).join('\n') }];
  } else {
    // Merge anchors that are close and keep 3 lines of lead + 12 lines of context.
    const ranges = [];
    for (const a of anchors) {
      const s = Math.max(0, a - 3);
      const e = Math.min(lines.length - 1, a + 12);
      const last = ranges[ranges.length - 1];
      if (last && s <= last.e + 1) last.e = Math.max(last.e, e);
      else ranges.push({ s, e });
    }
    blocks = ranges.map((r) => ({ startLine: r.s + 1, endLine: r.e + 1, text: lines.slice(r.s, r.e + 1).join('\n') }));
  }
  let used = 0;
  const kept = [];
  let omitted = 0;
  for (const b of blocks) {
    if (used + b.text.length > budget) { omitted++; continue; }
    used += b.text.length;
    kept.push(b);
  }
  let outText = kept.map((b) => `--- L${b.startLine}–${b.endLine} ---\n${b.text}`).join('\n');
  if (outText.length > budget) outText = outText.slice(0, budget) + '\n…（已截断）';
  const header = reason === 'fallback-tail'
    ? '未匹配到已知失败锚点，以下是日志末尾 200 行：\n'
    : `按失败锚点提取到 ${kept.length} 个片段${omitted ? `（预算限制省略 ${omitted} 个）` : ''}：\n`;
  return {
    text: header + outText,
    blocks: kept.map((b) => ({ startLine: b.startLine, endLine: b.endLine })),
    totalChars: text.length,
    truncated: omitted > 0 || outText.length >= budget || raw.length >= budget,
    reason,
    lineCount: lines.length,
  };
}
