/**
 * Agent-facing tools. Ten domain tools share one action parameter, mirroring the
 * service methods used by the Web UI and /gh command, and all go through the same
 * approval + audit hooks installed in index.js.
 */
import path from 'node:path';
import { GhError } from './gh.js';
import { normalizeRepoName, discoverLocalRepos } from './git.js';
import { dataDir } from './audit.js';

export const READ_ONLY_ACTIONS = {
  github_pr: ['list', 'view', 'diff', 'checks', 'status'],
  github_issue: ['list', 'view'],
  github_run: ['list', 'view', 'log_failed', 'workflow_list', 'workflow_view'],
  github_repo: ['view', 'readme', 'read_file', 'read_dir', 'search_code', 'search_repos', 'search_issues', 'search_prs', 'list_local'],
  github_release: ['list', 'view'],
  github_label: ['list'],
  github_secret: ['list', 'get'],
  github_status: ['view'],
  github_help: ['overview', 'mapping'],
  github_api: [],
};
export const WRITE_ACTIONS = {
  github_pr: ['create', 'edit', 'comment', 'review', 'merge', 'ready', 'revert', 'update_branch', 'checkout'],
  github_issue: ['create', 'edit', 'comment', 'close', 'reopen', 'develop'],
  github_run: ['rerun', 'cancel', 'trigger'],
  github_repo: [],
  github_release: ['create', 'upload', 'download', 'delete'],
  github_label: ['create', 'edit', 'delete', 'clone'],
  github_secret: ['set', 'delete'],
  github_status: [],
  github_help: [],
  github_api: ['rest', 'graphql'],
};
export const HIGH_RISK = new Set([
  'github_pr:merge', 'github_pr:revert', 'github_pr:checkout:force', 'github_issue:close',
  'github_release:delete', 'github_label:delete', 'github_secret:delete', 'github_api:delete',
]);

export function actionOf(tool, args) {
  return String(args?.action || (tool === 'github_api' ? (args?.method && String(args.method).toUpperCase() !== 'GET' ? 'rest' : 'read') : ''));
}

/** 'read' | 'write' | 'high' */
export function classifyRisk(tool, args) {
  const action = actionOf(tool, args);
  if (tool === 'github_api') {
    const method = String(args?.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD') return 'read';
    return method === 'DELETE' ? 'high' : 'write';
  }
  if (HIGH_RISK.has(`${tool}:${action}`)) return 'high';
  if (tool === 'github_pr' && action === 'checkout' && args?.force === true) return 'high';
  if ((WRITE_ACTIONS[tool] || []).includes(action)) return 'write';
  if ((READ_ONLY_ACTIONS[tool] || []).includes(action)) return 'read';
  return 'read';
}

export function isWriteCall(tool, args) {
  return classifyRisk(tool, args) !== 'read';
}
export function requiresConfirm(tool, args) {
  return classifyRisk(tool, args) === 'high';
}

// ---------------------------------------------------------------- helpers

function mdEscape(v) { return String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); }
function table(headers, rows) {
  const out = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`];
  for (const r of rows) out.push(`| ${r.map(mdEscape).join(' | ')} |`);
  return out.join('\n');
}
function clip(text, max = 24000) {
  const s = String(text ?? '');
  if (s.length <= max) return { text: s, truncated: false };
  return { text: s.slice(0, max) + `\n…（内容过长，已截断，原始长度 ${s.length} 字符）`, truncated: true };
}
function ensureRepo(repo) {
  const r = normalizeRepoName(repo);
  if (!r) throw new GhError('repo 必须为 owner/name 格式（例如 octocat/hello-world）', 'bad-request', '');
  return r;
}
function posInt(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new GhError(`${name} 必须是正整数`, 'bad-request', '');
  return n;
}
function humanSize(n) {
  if (!Number.isFinite(n)) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function labelsText(labels) {
  return (labels || []).map((l) => (typeof l === 'string' ? l : l.name || l)).filter(Boolean).join(', ');
}

export function buildTools(service, cfg) {
  const readOnly = cfg.readOnly === true;
  const defaultLimit = cfg.defaultListLimit || 20;

  /**
   * Resolve the local directory a command should run in. A session rooted at a
   * parent directory with exactly one Git repository inside it auto-selects that
   * repository; with several candidates an explicit `local_repo` is required.
   */
  const resolveTarget = async (args, exec) => {
    const base = service.resolveCwd(exec);
    if (args.local_repo) {
      const dir = path.resolve(base, String(args.local_repo));
      return { cwd: dir, local: await service.detectLocal(dir), base };
    }
    const local = await service.detectLocal(base);
    if (local.isGit) return { cwd: base, local, base };
    const ws = service.workspaceForPath(base)?.path || base;
    const scan = await discoverLocalRepos(service.git, ws);
    if (scan.repositories.length === 1) {
      const root = scan.repositories[0].root;
      return { cwd: root, local: await service.detectLocal(root), base, autoSelected: true };
    }
    return { cwd: base, local, base, ambiguous: scan.repositories.length > 1, candidates: scan.repositories };
  };
  const cwdFor = async (args, exec) => (await resolveTarget(args, exec)).cwd;
  const repoFor = async (args, exec) => {
    if (args.repo) return ensureRepo(args.repo);
    const target = await resolveTarget(args, exec);
    if (target.local?.repo) return target.local.repo;
    if (target.ambiguous) {
      const names = target.candidates.map((r) => r.relativePath).join(', ');
      throw new GhError(`当前工作区有多个本地仓库（${names}），请用 local_repo 指明要操作哪一个。`, 'repo-ambiguous', '可先用 github_repo(action="list_local") 查看相对路径。');
    }
    throw new GhError('无法识别 GitHub 仓库：请在关联了 github.com 远端的本地 Git 仓库中调用，或显式传 repo="owner/name"。', 'repo-unresolved', '可先用 github_repo(action="list_local") 查看当前工作区可用的本地仓库。');
  };
  const gh = (args, list, opts = {}) => service.gh.run(list, {
    cwd: opts.cwd || service.resolveCwd(opts.exec), signal: opts.signal || opts.exec?.signal, timeoutMs: opts.timeoutMs,
    maxBytes: opts.maxBytes, allowTruncate: opts.allowTruncate, allowFailure: opts.allowFailure, input: opts.input,
  });

  function ciSummary(rollup) {
    if (!Array.isArray(rollup) || rollup.length === 0) return '—';
    let pending = 0, fail = 0, pass = 0;
    for (const c of rollup) {
      if (c.__typename === 'StatusContext' || c.context) {
        const s = String(c.state || '').toUpperCase();
        if (s === 'SUCCESS') pass++; else if (s === 'PENDING') pending++; else fail++;
      } else if (c.status !== 'COMPLETED') pending++;
      else if (['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(c.conclusion)) { if (c.conclusion === 'SUCCESS') pass++; } else fail++;
    }
    return fail ? `失败 ${fail}` : pending ? `运行中 ${pending}` : pass ? `通过 ${pass}` : '—';
  }

  function renderPrView(repo, p) {
    const lines = [
      `### ${repo} PR #${p.number}: ${p.title}`,
      '',
      `- 状态：${p.state}${p.isDraft ? '（Draft）' : ''}${p.mergedAt ? ` · 已合并 ${p.mergedAt}` : ''}`,
      `- 作者：@${p.author?.login || ''} · 分支：${p.headRefName}@${(p.headRefOid || '').slice(0, 7)} → ${p.baseRefName}@${(p.baseRefOid || '').slice(0, 7)}`,
      `- 变更：+${p.additions} −${p.deletions} · ${p.changedFiles} 个文件 · 评论 ${(p.comments || []).length} · 审查 ${p.reviewDecision || '—'}`,
      `- 合并性：${p.mergeable || '—'} / ${p.mergeStateStatus || '—'}`,
      `- 标签：${labelsText(p.labels) || '无'}`,
      `- 链接：${p.url}`,
      '',
      p.body ? String(p.body).slice(0, 6000) : '（无描述）',
    ];
    if (p.files?.length) {
      lines.push('', '#### 变更文件', table(['文件', '+', '−', '类型'], p.files.slice(0, 100).map((f) => [f.path, f.additions, f.deletions, f.changeType || ''])));
      if (p.files.length >= 100) lines.push('', `> 仅列出前 ${p.files.length} 个文件；更多请使用 diff 动作。`);
    }
    if (p.comments?.length) lines.push('', `#### 最近评论（${p.comments.length}）`, ...p.comments.slice(-5).map((c) => `- @${c.author?.login || 'ghost'} (${(c.createdAt || '').slice(0, 10)}): ${String(c.body || '').replace(/\s+/g, ' ').slice(0, 500)}`));
    return lines.join('\n');
  }

  // ============================================================== github_pr
  async function runPr(args, exec) {
    const action = args.action || 'list';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    switch (action) {
      case 'list': {
        const cmd = ['pr', 'list', ...R, '--state', args.state || 'open', '--limit', String(Math.min(Number(args.limit) || defaultLimit, 100)), '--json', 'number,title,state,isDraft,author,createdAt,updatedAt,url,reviewDecision,statusCheckRollup,mergeable,labels,commentsCount'];
        if (args.author) cmd.push('--author', String(args.author));
        if (args.search) cmd.push('--search', String(args.search));
        const rows = await service.gh.json(cmd, { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 没有匹配的 Pull Request。`, items: [] };
        const md = [`### ${repo} Pull Requests (${rows.length})`, '', table(['#', '标题', '状态', '作者', '审查', 'CI', '更新'], rows.map((p) => [
          p.number, (p.isDraft ? '[Draft] ' : '') + p.title, String(p.state || '').toLowerCase(), p.author?.login || '', p.reviewDecision || '—',
          ciSummary(p.statusCheckRollup), (p.updatedAt || '').slice(0, 10),
        ]))].join('\n');
        return { markdown: md, items: rows.map((p) => ({ number: p.number, title: p.title, state: String(p.state || '').toLowerCase(), isDraft: p.isDraft === true, author: p.author?.login || '', reviewDecision: p.reviewDecision || '', ci: ciSummary(p.statusCheckRollup), url: p.url })) };
      }
      case 'view': {
        const n = posInt(args.pr_number, 'pr_number');
        const p = await service.gh.json(['pr', 'view', String(n), ...R, '--json', 'number,title,body,state,isDraft,author,createdAt,updatedAt,mergedAt,url,reviewDecision,mergeable,mergeStateStatus,additions,deletions,changedFiles,headRefName,headRefOid,baseRefName,baseRefOid,labels,assignees,milestone,comments,reviews,files,statusCheckRollup,closingIssuesReferences'], { signal: exec?.signal, maxBytes: 8 * 1024 * 1024 });
        return { markdown: renderPrView(repo, p), pr: p };
      }
      case 'diff': {
        const n = posInt(args.pr_number, 'pr_number');
        if (args.stat_only) {
          const p = await service.gh.json(['pr', 'view', String(n), ...R, '--json', 'additions,deletions,changedFiles,files'], { signal: exec?.signal });
          const md = [`### PR #${n} 变更概览（+${p.additions} −${p.deletions}，${p.changedFiles} 个文件）`, '', table(['文件', '+', '−', '类型'], (p.files || []).map((f) => [f.path, f.additions, f.deletions, f.changeType || '']))].join('\n');
          return { markdown: md, files: p.files || [], additions: p.additions, deletions: p.deletions, changedFiles: p.changedFiles };
        }
        const res = await gh(args, ['pr', 'diff', String(n), ...R], { exec, maxBytes: 1024 * 1024, allowTruncate: true });
        const c = clip(res.stdout, cfg.maxOutputChars || 24000);
        return { markdown: `### PR #${n} Diff${c.truncated || res.truncated ? '（已截断）' : ''}\n\n\`\`\`diff\n${c.text}\n\`\`\``, diff: res.stdout, truncated: c.truncated || res.truncated === true };
      }
      case 'checks': {
        const n = posInt(args.pr_number, 'pr_number');
        let rows = null;
        try {
          rows = await service.gh.json(['pr', 'checks', String(n), ...R, '--json', 'name,state,bucket,link,workflow,description'], { signal: exec?.signal });
        } catch (err) {
          if (err.code !== 'gh-error') throw err;
        }
        if (Array.isArray(rows)) {
          if (!rows.length) return { markdown: `PR #${n} 没有配置状态检查。`, checks: [] };
          const md = [`### PR #${n} 检查状态`, '', table(['检查', '工作流', '状态', '结果'], rows.map((c) => [c.name, c.workflow || '', c.state || '', c.bucket || '']))].join('\n');
          return { markdown: md, checks: rows };
        }
        const p = await service.gh.json(['pr', 'view', String(n), ...R, '--json', 'statusCheckRollup'], { signal: exec?.signal });
        const roll = (p.statusCheckRollup || []).map((c) => ({ name: c.name || c.context, state: c.status === 'COMPLETED' ? (c.conclusion || 'NEUTRAL') : (c.status || 'PENDING'), workflow: c.workflowName || '', link: c.detailsUrl || c.targetUrl || '' }));
        const md = roll.length ? [`### PR #${n} 检查状态`, '', table(['检查', '状态', '链接'], roll.map((c) => [c.name, c.state, c.link]))].join('\n') : `PR #${n} 没有配置状态检查。`;
        return { markdown: md, checks: roll };
      }
      case 'create': {
        if (!args.title) throw new GhError('create 需要 title', 'bad-request', '');
        const cmd = ['pr', 'create', ...R, '--title', String(args.title), '--body', String(args.body || '')];
        if (args.base) cmd.push('--base', String(args.base));
        if (args.head) cmd.push('--head', String(args.head));
        if (args.draft) cmd.push('--draft');
        if (args.dry_run) {
          return { markdown: `（dry-run）将执行: gh ${cmd.map((x) => (/[\s"]/.test(x) ? JSON.stringify(x) : x)).join(' ')}`, dryRun: true };
        }
        const res = await gh(args, cmd, { exec, cwd: await cwdFor(args, exec) });
        const url = res.stdout.trim().split(/\r?\n/).pop() || '';
        return { markdown: `已创建 Pull Request：${url}`, url };
      }
      case 'edit': {
        const n = posInt(args.pr_number, 'pr_number');
        const cmd = ['pr', 'edit', String(n), ...R];
        if (args.title !== undefined) cmd.push('--title', String(args.title));
        if (args.body !== undefined) cmd.push('--body', String(args.body));
        if (args.base) cmd.push('--base', String(args.base));
        if (cmd.length === 5) throw new GhError('edit 至少需要 title 或 body', 'bad-request', '');
        await gh(args, cmd, { exec });
        return { markdown: `已更新 PR #${n}。` };
      }
      case 'comment': {
        const n = posInt(args.pr_number, 'pr_number');
        if (!args.body) throw new GhError('comment 需要 body', 'bad-request', '');
        await gh(args, ['pr', 'comment', String(n), ...R, '--body', String(args.body)], { exec });
        return { markdown: `已在 PR #${n} 发表评论。` };
      }
      case 'review': {
        const n = posInt(args.pr_number, 'pr_number');
        const decision = String(args.review_decision || 'COMMENT').toUpperCase();
        const flag = decision === 'APPROVE' ? '--approve' : decision === 'REQUEST_CHANGES' ? '--request-changes' : decision === 'COMMENT' ? '--comment' : null;
        if (!flag) throw new GhError('review_decision 必须是 APPROVE / REQUEST_CHANGES / COMMENT', 'bad-request', '');
        if (!args.body && decision === 'REQUEST_CHANGES') throw new GhError('REQUEST_CHANGES 需要 body 说明需要修改的地方', 'bad-request', '');
        if (args.comments?.length) {
          // gh pr review has no inline-comment flag: submit one REST review with comments[].
          const payload = { event: decision, body: args.body || '', comments: args.comments.slice(0, 50) };
          const res = await gh(args, ['api', '-X', 'POST', `repos/${repo}/pulls/${n}/reviews`, '--input', '-'], { exec, input: JSON.stringify(payload) });
          const data = (() => { try { return JSON.parse(res.stdout); } catch { return null; } })();
          return { markdown: `已提交 PR #${n} 的审查（${decision}），含 ${payload.comments.length} 条行级评注。${data?.html_url ? ` ${data.html_url}` : ''}`, id: data?.id };
        }
        const cmd = ['pr', 'review', String(n), ...R, flag];
        if (args.body) cmd.push('--body', String(args.body));
        await gh(args, cmd, { exec });
        return { markdown: `已提交 PR #${n} 的审查（${decision}）。` };
      }
      case 'merge': {
        const n = posInt(args.pr_number, 'pr_number');
        const method = String(args.merge_method || 'merge');
        const flag = method === 'squash' ? '--squash' : method === 'rebase' ? '--rebase' : '--merge';
        const cmd = ['pr', 'merge', String(n), ...R, flag];
        if (args.delete_branch) cmd.push('--delete-branch');
        if (args.subject) cmd.push('--subject', String(args.subject));
        await gh(args, cmd, { exec });
        return { markdown: `已合并 PR #${n}（${method}${args.delete_branch ? '，已删源分支' : ''}）。` };
      }
      case 'ready': {
        const n = posInt(args.pr_number, 'pr_number');
        const cmd = ['pr', 'ready', String(n), ...R];
        if (args.undo) cmd.push('--undo');
        await gh(args, cmd, { exec });
        return { markdown: args.undo ? `已将 PR #${n} 转回草稿。` : `已将 PR #${n} 标记为可审阅。` };
      }
      case 'revert': {
        const n = posInt(args.pr_number, 'pr_number');
        const p = await service.gh.json(['pr', 'view', String(n), ...R, '--json', 'id,number,title'], { signal: exec?.signal });
        const query = 'mutation($id:ID!){revertPullRequest(input:{pullRequestId:$id}){revertPullRequest{pullRequest{number url title}}}}';
        const res = await gh(args, ['api', 'graphql', '-f', `query=${query}`, '-F', `id=${p.id}`], { exec });
        const data = JSON.parse(res.stdout);
        const r = data?.data?.revertPullRequest?.revertPullRequest?.pullRequest;
        return { markdown: r ? `已创建反向 PR #${r.number}：${r.url}` : `已请求撤销 PR #${n}。`, revert: r || data };
      }
      case 'update_branch': {
        const n = posInt(args.pr_number, 'pr_number');
        const res = await gh(args, ['api', '-X', 'PUT', `repos/${repo}/pulls/${n}/update-branch`], { exec });
        return { markdown: `已请求将基准分支更新进 PR #${n}。${res.stdout.trim().slice(0, 200)}` };
      }
      case 'checkout': {
        const n = posInt(args.pr_number, 'pr_number');
        const target = await resolveTarget(args, exec);
        if (!target.local?.isGit) throw new GhError('checkout 需要在本地 Git 仓库工作区内调用。', 'no-repo', '');
        if (!args.force && target.local.dirty > 0) throw new GhError(`工作区有 ${target.local.dirty} 个未提交改动，已拒绝 checkout。请先提交或暂存，或显式传 force:true。`, 'dirty-worktree', '');
        const cmd = ['pr', 'checkout', String(n), ...R];
        if (args.force) cmd.push('--force');
        if (args.branch) cmd.push('--branch', String(args.branch));
        await gh(args, cmd, { exec, cwd: target.cwd });
        service.clearCache();
        return { markdown: `已检出 PR #${n} 到本地分支。` };
      }
      case 'status': {
        const p = await service.gh.json(['pr', 'status', ...R, '--json', 'currentBranch,createdBy,needsReview'], { signal: exec?.signal });
        const rows = [];
        const push = (list, label) => { for (const x of list || []) rows.push([label, `#${x.number} ${x.title}`, x.state || '']); };
        push(p.currentBranch, '当前分支'); push(p.createdBy, '我创建的'); push(p.needsReview, '待我审查');
        const md = rows.length ? table(['分组', 'PR', '状态'], rows) : '当前没有与分支关联的 PR 状态。';
        return { markdown: `### PR 状态\n\n${md}`, status: p };
      }
      default:
        throw new GhError(`未知的 github_pr action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_issue
  async function runIssue(args, exec) {
    const action = args.action || 'list';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    switch (action) {
      case 'list': {
        const cmd = ['issue', 'list', ...R, '--state', args.state || 'open', '--limit', String(Math.min(Number(args.limit) || defaultLimit, 100)), '--json', 'number,title,state,labels,assignees,author,updatedAt,url,comments'];
        if (args.labels) cmd.push('--label', String(args.labels));
        if (args.assignee) cmd.push('--assignee', String(args.assignee));
        if (args.search) cmd.push('--search', String(args.search));
        const rows = await service.gh.json(cmd, { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 没有匹配的 Issue。`, items: [] };
        const md = [`### ${repo} Issues (${rows.length})`, '', table(['#', '标题', '状态', '标签', '指派', '评论', '更新'], rows.map((i) => [i.number, i.title, i.state, labelsText(i.labels) || '—', (i.assignees || []).map((a) => a.login).join(', ') || '—', (i.comments || []).length, (i.updatedAt || '').slice(0, 10)]))].join('\n');
        return { markdown: md, items: rows.map((i) => ({ number: i.number, title: i.title, state: String(i.state || '').toLowerCase(), labels: i.labels || [], assignees: (i.assignees || []).map((a) => a.login), url: i.url })) };
      }
      case 'view': {
        const n = posInt(args.issue_number, 'issue_number');
        const i = await service.gh.json(['issue', 'view', String(n), ...R, '--json', 'number,title,body,state,stateReason,author,createdAt,updatedAt,closedAt,url,labels,assignees,milestone,comments'], { signal: exec?.signal, maxBytes: 2 * 1024 * 1024 });
        const md = [`### ${repo} Issue #${i.number}: ${i.title}`, '', `- 状态：${i.state}${i.stateReason ? `（${i.stateReason}）` : ''} · 作者：@${i.author?.login || ''} · 更新：${(i.updatedAt || '').slice(0, 10)}`, `- 标签：${labelsText(i.labels) || '无'} · 指派：${(i.assignees || []).map((a) => a.login).join(', ') || '无'}`, `- 链接：${i.url}`, '', String(i.body || '（无正文）').slice(0, 6000)];
        if (i.comments?.length) md.push('', `#### 评论（${i.comments.length}）`, ...i.comments.slice(-6).map((c) => `- @${c.author?.login || 'ghost'} (${(c.createdAt || '').slice(0, 10)}): ${String(c.body || '').replace(/\s+/g, ' ').slice(0, 500)}`));
        return { markdown: md.join('\n'), issue: i };
      }
      case 'create': {
        if (!args.title) throw new GhError('create 需要 title', 'bad-request', '');
        const cmd = ['issue', 'create', ...R, '--title', String(args.title), '--body', String(args.body || '')];
        if (args.labels) cmd.push('--label', String(args.labels));
        if (args.assignee) cmd.push('--assignee', String(args.assignee));
        const res = await gh(args, cmd, { exec });
        const url = res.stdout.trim().split(/\r?\n/).pop() || '';
        return { markdown: `已创建 Issue：${url}`, url };
      }
      case 'comment': {
        const n = posInt(args.issue_number, 'issue_number');
        if (!args.body) throw new GhError('comment 需要 body', 'bad-request', '');
        await gh(args, ['issue', 'comment', String(n), ...R, '--body', String(args.body)], { exec });
        return { markdown: `已在 Issue #${n} 发表评论。` };
      }
      case 'edit': {
        const n = posInt(args.issue_number, 'issue_number');
        const cmd = ['issue', 'edit', String(n), ...R];
        if (args.title !== undefined) cmd.push('--title', String(args.title));
        if (args.body !== undefined) cmd.push('--body', String(args.body));
        if (args.add_labels) cmd.push('--add-label', String(args.add_labels));
        if (args.remove_labels) cmd.push('--remove-label', String(args.remove_labels));
        if (args.assignee) cmd.push('--add-assignee', String(args.assignee));
        if (cmd.length === 5) throw new GhError('edit 至少需要 title/body/add_labels/remove_labels/assignee 之一', 'bad-request', '');
        await gh(args, cmd, { exec });
        return { markdown: `已更新 Issue #${n}。` };
      }
      case 'close': {
        const n = posInt(args.issue_number, 'issue_number');
        const cmd = ['issue', 'close', String(n), ...R, '--reason', String(args.reason || 'completed')];
        if (args.comment) cmd.push('--comment', String(args.comment));
        await gh(args, cmd, { exec });
        return { markdown: `已关闭 Issue #${n}（${args.reason || 'completed'}）。` };
      }
      case 'reopen': {
        const n = posInt(args.issue_number, 'issue_number');
        await gh(args, ['issue', 'reopen', String(n), ...R], { exec });
        return { markdown: `已重新打开 Issue #${n}。` };
      }
      case 'develop': {
        const n = posInt(args.issue_number, 'issue_number');
        const target = await resolveTarget(args, exec);
        if (!target.local?.isGit) throw new GhError('develop 需要在本地 Git 仓库工作区内调用。', 'no-repo', '');
        let branch = args.branch ? String(args.branch) : '';
        if (!branch) {
          const i = await service.gh.json(['issue', 'view', String(n), ...R, '--json', 'title'], { signal: exec?.signal });
          const slug = String(i.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'issue';
          branch = `issue-${n}-${slug}`;
        }
        if (!/^[A-Za-z0-9_./-]+$/.test(branch) || branch.startsWith('-')) throw new GhError('分支名不合法', 'bad-request', '');
        await service.git.run(target.cwd, ['switch', '-c', branch]);
        service.clearCache();
        return { markdown: `已从当前分支创建并切换到开发分支 \`${branch}\`（关联 Issue #${n}）。`, branch };
      }
      default:
        throw new GhError(`未知的 github_issue action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_run
  async function runRun(args, exec) {
    const action = args.action || 'list';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    switch (action) {
      case 'list': {
        const cmd = ['run', 'list', ...R, '--limit', String(Math.min(Number(args.limit) || 10, 50)), '--json', 'databaseId,name,displayTitle,workflowName,status,conclusion,event,headBranch,createdAt,updatedAt,url'];
        if (args.branch) cmd.push('--branch', String(args.branch));
        if (args.status) cmd.push('--status', String(args.status));
        if (args.workflow) cmd.push('--workflow', String(args.workflow));
        const rows = await service.gh.json(cmd, { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 没有匹配的工作流运行。`, runs: [] };
        const md = [`### ${repo} Actions 运行`, '', table(['run', '工作流', '状态', '结论', '分支', '事件', '创建'], rows.map((r) => [r.databaseId, r.workflowName || r.displayTitle || r.name, r.status, r.conclusion || '—', r.headBranch, r.event, (r.createdAt || '').slice(0, 16)]))].join('\n');
        return { markdown: md, runs: rows };
      }
      case 'view': {
        const id = posInt(args.run_id, 'run_id');
        const d = await service.getRunDetail({ repo, id });
        const r = d.run;
        const lines = [`### ${repo} 运行 #${r.id}：${r.displayTitle || r.name}`, '', `- 工作流：${r.workflowName} · 状态：${r.status}${r.conclusion ? ` / ${r.conclusion}` : ''}`, `- 分支：${r.headBranch}@${(r.headSha || '').slice(0, 7)} · 事件：${r.event} · 尝试 #${r.attempt}`, `- 链接：${r.url}`, '', '#### Jobs', table(['Job', '状态', '结论', '步骤'], (r.jobs || []).map((j) => [j.name, j.status, j.conclusion || '—', (j.steps || []).map((s) => `${s.number}.${s.name}:${s.conclusion || s.status}`).join('; ')]))].filter(Boolean).join('\n');
        return { markdown: lines, run: r };
      }
      case 'log_failed': {
        const id = posInt(args.run_id, 'run_id');
        const d = await service.getFailedLog({ repo, id });
        return { markdown: `### 运行 #${id} 失败日志${d.truncated || d.sourceTruncated ? '（已截断）' : ''}\n\n\`\`\`\n${d.text}\n\`\`\``, log: d };
      }
      case 'rerun': {
        const id = posInt(args.run_id, 'run_id');
        const cmd = ['run', 'rerun', String(id), ...R];
        if (args.failed !== false) cmd.push('--failed');
        await gh(args, cmd, { exec });
        return { markdown: `已重新运行 #${id}${args.failed !== false ? ' 的失败任务' : ''}。` };
      }
      case 'cancel': {
        const id = posInt(args.run_id, 'run_id');
        await gh(args, ['run', 'cancel', String(id), ...R], { exec });
        return { markdown: `已请求取消运行 #${id}。` };
      }
      case 'trigger': {
        if (!args.workflow) throw new GhError('trigger 需要 workflow（名称或文件路径）', 'bad-request', '');
        const cmd = ['workflow', 'run', String(args.workflow), ...R];
        if (args.ref) cmd.push('--ref', String(args.ref));
        if (args.inputs && typeof args.inputs === 'object') {
          for (const [k, v] of Object.entries(args.inputs)) cmd.push('-f', `${k}=${v}`);
        }
        await gh(args, cmd, { exec });
        return { markdown: `已触发工作流 \`${args.workflow}\`${args.ref ? `（ref: ${args.ref}）` : ''}。稍后可用 run list 查看结果。` };
      }
      case 'workflow_list': {
        const cmd = ['workflow', 'list', ...R, '--json', 'id,name,path,state', '--limit', '50'];
        if (args.all) cmd.push('--all');
        const rows = await service.gh.json(cmd, { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 没有工作流。`, workflows: [] };
        return { markdown: table(['id', '名称', '路径', '状态'], rows.map((w) => [w.id, w.name, w.path, w.state])), workflows: rows };
      }
      case 'workflow_view': {
        if (!args.workflow) throw new GhError('workflow_view 需要 workflow', 'bad-request', '');
        const res = await gh(args, ['workflow', 'view', String(args.workflow), ...R], { exec, maxBytes: 256 * 1024, allowTruncate: true });
        return { markdown: `### 工作流 ${args.workflow}\n\n\`\`\`yaml\n${clip(res.stdout, 16000).text}\n\`\`\``, truncated: res.truncated === true };
      }
      default:
        throw new GhError(`未知的 github_run action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_repo
  async function runRepo(args, exec) {
    const action = args.action || 'view';
    if (action === 'list_local') {
      const cwd = await cwdFor(args, exec);
      const base = service.workspaceForPath(cwd)?.path || cwd;
      const scan = await discoverLocalRepos(service.git, base);
      const list = scan.repositories;
      if (!list.length) return { markdown: `当前工作区（${base}）下没有发现本地 Git 仓库。`, repositories: [] };
      return { markdown: [`### 本地仓库（工作区 ${path.basename(base)}）`, '', table(['相对路径', '远端仓库', '分支', '未提交', '±'], list.map((r) => [r.relativePath, r.repo || '—', r.branch || '—', r.dirty, `+${r.ahead}/-${r.behind}`]))].join('\n'), repositories: list };
    }
    if (action === 'search_repos' || action === 'search_issues' || action === 'search_prs' || action === 'search_code') {
      const query = String(args.query || '').trim();
      if (!query) throw new GhError(`${action} 需要 query`, 'bad-request', '');
      const kind = action.replace('search_', '');
      if (kind === 'code') {
        const q = args.repo ? `${query} repo:${ensureRepo(args.repo)}` : query;
        const rows = await service.gh.json(['search', 'code', q, '--limit', String(Math.min(Number(args.limit) || defaultLimit, 100)), '--json', 'path,repository,url,textMatches'], { signal: exec?.signal });
        const md = rows?.length ? rows.map((r) => `- ${r.repository?.nameWithOwner || r.repository?.fullName || ''}/${r.path} — ${r.url}`).join('\n') : '没有匹配的代码。';
        return { markdown: `### 代码搜索：${q}\n\n${md}`, items: rows || [] };
      }
      const rows = await service.search(kind, query, { limit: args.limit || defaultLimit, repo: args.repo });
      const md = !rows?.length ? '没有搜索结果。' : kind === 'repos'
        ? table(['仓库', '描述', 'Star', '语言'], rows.map((r) => [r.fullName, r.description || '', r.stargazersCount ?? 0, r.language || '']))
        : kind === 'commits'
          ? table(['提交', '仓库', '信息'], rows.map((r) => [(r.sha || '').slice(0, 8), r.repository?.nameWithOwner || '', String(r.message || r.commit?.message || '').split('\n')[0]]))
          : table(['#', '标题', '仓库', '状态', '更新'], rows.map((r) => [r.number, r.title, r.repository?.nameWithOwner || r.repo || '', r.state, (r.updatedAt || '').slice(0, 10)]));
      return { markdown: `### 搜索：${query}\n\n${md}`, items: rows || [] };
    }
    const repo = await repoFor(args, exec);
    switch (action) {
      case 'view': {
        const r = await service.gh.json(['repo', 'view', repo, '--json', 'nameWithOwner,description,defaultBranchRef,stargazerCount,forkCount,isPrivate,url,viewerPermission,licenseInfo,repositoryTopics,pushedAt,primaryLanguage'], { signal: exec?.signal });
        const md = [`### ${repo}`, '', r.description || '（无描述）', '', `- 默认分支：${r.defaultBranchRef?.name || '—'} · ${r.isPrivate ? '私有' : '公开'} · Star ${r.stargazerCount} · Fork ${r.forkCount}`, `- 权限：${r.viewerPermission || '—'} · 语言：${r.primaryLanguage?.name || '—'} · 最近推送：${(r.pushedAt || '').slice(0, 10)}`, `- License：${r.licenseInfo?.spdxId || '—'}`, `- Topics：${(r.repositoryTopics || []).map((t) => t.name || t.topic?.name || t).join(', ') || '—'}`, `- 链接：${r.url}`].join('\n');
        return { markdown: md, repo: r };
      }
      case 'readme': {
        const res = await gh(args, ['api', `repos/${repo}/readme`, '-H', 'Accept: application/vnd.github.raw'], { exec, maxBytes: 512 * 1024, allowTruncate: true });
        const c = clip(res.stdout, 16000);
        return { markdown: `### ${repo} README${c.truncated || res.truncated ? '（截断）' : ''}\n\n${c.text}`, truncated: c.truncated || res.truncated === true };
      }
      case 'read_file': {
        if (!args.path) throw new GhError('read_file 需要 path', 'bad-request', '');
        const ref = args.ref ? `?ref=${encodeURIComponent(String(args.ref))}` : '';
        const res = await gh(args, ['api', `repos/${repo}/contents/${String(args.path).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')}${ref}`, '-H', 'Accept: application/vnd.github.raw'], { exec, maxBytes: Math.max(256 * 1024, (cfg.maxOutputChars || 24000) * 8), allowTruncate: true });
        const c = clip(res.stdout, cfg.maxOutputChars || 24000);
        return { markdown: `### ${repo}:${args.path}${args.ref ? ` @ ${args.ref}` : ''}${c.truncated || res.truncated ? '（截断）' : ''}\n\n\`\`\`\n${c.text}\n\`\`\``, content: res.stdout, truncated: c.truncated || res.truncated === true };
      }
      case 'read_dir': {
        const ref = args.ref ? `?ref=${encodeURIComponent(String(args.ref))}` : '';
        const dir = args.path ? String(args.path).replace(/^\/+|\/+$/g, '').split('/').map(encodeURIComponent).join('/') + ref : ref;
        const rows = await service.gh.json(['api', `repos/${repo}/contents${dir ? '/' + dir : ref}`], { signal: exec?.signal });
        const list = Array.isArray(rows) ? rows : [];
        const md = [`### ${repo}/${args.path || ''}${args.ref ? ` @ ${args.ref}` : ''}`, '', list.length ? table(['名称', '类型', '大小', '路径'], list.map((e) => [e.name, e.type === 'dir' ? '目录' : '文件', e.type === 'dir' ? '—' : humanSize(e.size), e.path])) : '（空目录）'].join('\n');
        return { markdown: md, entries: list.map((e) => ({ name: e.name, type: e.type, size: e.size, path: e.path, sha: e.sha })) };
      }
      default:
        throw new GhError(`未知的 github_repo action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_release
  async function runRelease(args, exec) {
    const action = args.action || 'list';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    const tag = args.tag ? String(args.tag) : '';
    switch (action) {
      case 'list': {
        const rows = await service.gh.json(['release', 'list', ...R, '--limit', String(Math.min(Number(args.limit) || defaultLimit, 100)), '--json', 'tagName,name,isDraft,isPrerelease,isLatest,publishedAt,url'], { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 还没有 Release。`, releases: [] };
        return { markdown: table(['Tag', '名称', '状态', '发布时间'], rows.map((r) => [r.tagName, r.name || '', r.isDraft ? 'Draft' : r.isPrerelease ? 'Pre-release' : r.isLatest ? 'Latest' : 'Release', (r.publishedAt || '').slice(0, 10)])), releases: rows };
      }
      case 'view': {
        if (!tag) throw new GhError('view 需要 tag', 'bad-request', '');
        const r = await service.gh.json(['release', 'view', tag, ...R, '--json', 'tagName,name,body,publishedAt,isDraft,isPrerelease,url,assets'], { signal: exec?.signal });
        const md = [`### Release ${r.tagName}${r.name ? ` · ${r.name}` : ''}`, '', String(r.body || '（无说明）').slice(0, 6000), '', `- 发布：${r.publishedAt || '—'} · 预发布：${r.isPrerelease ? '是' : '否'} · ${r.url}`, '', '#### 资产', table(['文件', '大小', '下载次数'], (r.assets || []).map((a) => [a.name, humanSize(a.size), a.downloadCount ?? 0]))].join('\n');
        return { markdown: md, release: r };
      }
      case 'create': {
        if (!tag) throw new GhError('create 需要 tag', 'bad-request', '');
        const cmd = ['release', 'create', tag, ...R];
        if (args.title) cmd.push('--title', String(args.title));
        if (args.notes !== undefined) cmd.push('--notes', String(args.notes));
        else if (!args.generate_notes) cmd.push('--generate-notes');
        if (args.generate_notes) cmd.push('--generate-notes');
        if (args.draft) cmd.push('--draft');
        if (args.prerelease) cmd.push('--prerelease');
        if (args.target) cmd.push('--target', String(args.target));
        if (Array.isArray(args.assets)) cmd.push(...args.assets.map(String));
        const res = await gh(args, cmd, { exec });
        return { markdown: `已创建 Release ${tag}：${res.stdout.trim().split(/\r?\n/).pop() || ''}` };
      }
      case 'upload': {
        if (!tag) throw new GhError('upload 需要 tag', 'bad-request', '');
        const files = Array.isArray(args.files) ? args.files.map(String) : [];
        if (!files.length) throw new GhError('upload 需要 files（本地路径数组）', 'bad-request', '');
        const cmd = ['release', 'upload', tag, ...files, ...R];
        if (args.clobber) cmd.push('--clobber');
        await gh(args, cmd, { exec, timeoutMs: 120000 });
        return { markdown: `已向 Release ${tag} 上传 ${files.length} 个资产。` };
      }
      case 'download': {
        if (!tag) throw new GhError('download 需要 tag', 'bad-request', '');
        const dest = args.dir ? path.resolve(await cwdFor(args, exec), String(args.dir)) : path.join(dataDir(cfg), 'downloads', repo.replace('/', '__'), tag.replace(/[^A-Za-z0-9_.-]/g, '_'));
        const cmd = ['release', 'download', tag, ...R, '-D', dest];
        if (args.pattern) cmd.push('-p', String(args.pattern));
        if (args.clobber) cmd.push('--clobber');
        await gh(args, cmd, { exec, timeoutMs: 180000 });
        return { markdown: `已下载 Release ${tag} 的资产到：${dest}`, dir: dest };
      }
      case 'delete': {
        if (!tag) throw new GhError('delete 需要 tag', 'bad-request', '');
        const cmd = ['release', 'delete', tag, ...R, '--yes'];
        if (args.cleanup_tag) cmd.push('--cleanup-tag');
        await gh(args, cmd, { exec });
        return { markdown: `已删除 Release ${tag}${args.cleanup_tag ? '（并清理 Git Tag）' : ''}。` };
      }
      default:
        throw new GhError(`未知的 github_release action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_label
  async function runLabel(args, exec) {
    const action = args.action || 'list';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    switch (action) {
      case 'list': {
        let rows = await service.gh.json(['label', 'list', ...R, '--limit', '200', '--json', 'name,color,description'], { signal: exec?.signal });
        if (args.search) rows = rows.filter((l) => l.name.toLowerCase().includes(String(args.search).toLowerCase()));
        if (args.sort === 'created') rows = [...rows].reverse();
        if (args.order === 'desc') rows.reverse();
        return { markdown: rows.length ? table(['名称', '颜色', '描述'], rows.map((l) => [l.name, `#${l.color}`, l.description || ''])) : '没有标签。', labels: rows };
      }
      case 'create': {
        if (!args.name) throw new GhError('create 需要 name', 'bad-request', '');
        const color = String(args.color || '').replace(/^#/, '');
        if (!/^[0-9a-fA-F]{6}$/.test(color)) throw new GhError('color 必须是 6 位十六进制颜色（如 d73a4a）', 'bad-request', '');
        const cmd = ['label', 'create', String(args.name), ...R, '--color', color, '--description', String(args.description || '')];
        if (args.force) cmd.push('--force');
        await gh(args, cmd, { exec });
        return { markdown: `已创建标签「${args.name}」（#${color}）。` };
      }
      case 'edit': {
        if (!args.name) throw new GhError('edit 需要 name', 'bad-request', '');
        const cmd = ['label', 'edit', String(args.name), ...R];
        if (args.new_name) cmd.push('--new-name', String(args.new_name));
        if (args.color) {
          const color = String(args.color).replace(/^#/, '');
          if (!/^[0-9a-fA-F]{6}$/.test(color)) throw new GhError('color 必须是 6 位十六进制颜色', 'bad-request', '');
          cmd.push('--color', color);
        }
        if (args.description !== undefined) cmd.push('--description', String(args.description));
        if (cmd.length === 5) throw new GhError('edit 至少需要 new_name / color / description 之一', 'bad-request', '');
        await gh(args, cmd, { exec });
        return { markdown: `已更新标签「${args.name}」。` };
      }
      case 'delete': {
        if (!args.name) throw new GhError('delete 需要 name', 'bad-request', '');
        await gh(args, ['label', 'delete', String(args.name), '--yes', ...R], { exec });
        return { markdown: `已删除标签「${args.name}」。` };
      }
      case 'clone': {
        const source = ensureRepo(args.source_repo);
        const cmd = ['label', 'clone', source, ...R];
        if (args.force) cmd.push('--force');
        await gh(args, cmd, { exec });
        return { markdown: `已将 ${source} 的标签体系克隆到 ${repo}。` };
      }
      default:
        throw new GhError(`未知的 github_label action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_secret
  async function runSecret(args, exec) {
    const action = args.action || 'list';
    const kind = args.kind === 'variable' ? 'variable' : 'secret';
    const repo = await repoFor(args, exec);
    const R = ['-R', repo];
    const name = args.name ? String(args.name) : '';
    if (action !== 'list' && !name) throw new GhError(`${action} 需要 name`, 'bad-request', '');
    switch (action) {
      case 'list': {
        const rows = kind === 'variable'
          ? await service.gh.json(['variable', 'list', ...R, '--json', 'name,value,updatedAt'], { signal: exec?.signal })
          : await service.gh.json(['secret', 'list', ...R, '--json', 'name,updatedAt'], { signal: exec?.signal });
        if (!rows?.length) return { markdown: `仓库 ${repo} 没有配置 ${kind === 'variable' ? 'Actions Variables' : 'Actions Secrets'}。`, items: [] };
        const md = kind === 'variable'
          ? table(['变量', '值', '更新'], rows.map((r) => [r.name, r.value ?? '', (r.updatedAt || '').slice(0, 10)]))
          : table(['Secret', '更新'], rows.map((r) => [r.name, (r.updatedAt || '').slice(0, 10)]));
        return { markdown: `### ${repo} ${kind === 'variable' ? 'Variables' : 'Secrets'}\n\n${md}`, items: rows };
      }
      case 'get': {
        if (kind !== 'variable') throw new GhError('Secret 的值由 GitHub 加密保存，无法读取；仅 variable 支持 get。', 'bad-request', '');
        const res = await gh(args, ['variable', 'get', name, ...R], { exec });
        return { markdown: `变量 \`${name}\` = \`${res.stdout.trim()}\``, name, value: res.stdout.trim() };
      }
      case 'set': {
        if (args.value === undefined || args.value === null) throw new GhError('set 需要 value', 'bad-request', '');
        if (kind === 'variable') {
          await gh(args, ['variable', 'set', name, ...R, '--body', String(args.value)], { exec });
          return { markdown: `已设置变量「${name}」。` };
        }
        // Secrets never travel through argv: gh reads the value from stdin.
        await gh(args, ['secret', 'set', name, ...R], { exec, input: String(args.value) });
        return { markdown: `已设置 Secret「${name}」（值经标准输入传递，未写入命令参数）。` };
      }
      case 'delete': {
        await gh(args, [kind, 'delete', name, ...R], { exec });
        return { markdown: `已删除${kind === 'variable' ? '变量' : 'Secret'}「${name}」。` };
      }
      default:
        throw new GhError(`未知的 github_secret action: ${action}`, 'bad-request', '');
    }
  }

  // ============================================================== github_status
  async function runStatus(args, exec) {
    const assigned = await service.searchMyIssues(30, '--assignee').catch(() => []);
    const review = await service.gh.json(['search', 'prs', '--review-requested', '@me', '--state', 'open', '--limit', '30', '--json', 'number,title,repository,url,updatedAt,author,isDraft'], { signal: exec?.signal }).catch(() => []);
    const mine = await service.searchMyPulls(30).catch(() => []);
    const lines = ['### GitHub 账号待办', ''];
    lines.push(`#### 指派给我的 Issue（${assigned?.length || 0}）`);
    lines.push(...(assigned?.length ? assigned.map((i) => `- ${i.repo}#${i.number} ${i.title} (${(i.updatedAt || '').slice(0, 10)})`) : ['- 暂无']));
    lines.push('', `#### 等待我审查的 PR（${review?.length || 0}）`);
    lines.push(...(review?.length ? review.map((p) => `- ${p.repository?.nameWithOwner || ''}#${p.number} ${p.title} (@${p.author?.login || ''})`) : ['- 暂无']));
    lines.push('', `#### 我创建的开放 PR（${mine?.length || 0}）`);
    lines.push(...(mine?.length ? mine.map((p) => `- ${p.repo}#${p.number} ${p.title}`) : ['- 暂无']));
    return { markdown: lines.join('\n'), assigned: assigned || [], reviewRequests: review || [], myPulls: mine || [] };
  }

  // ============================================================== github_api
  async function runApi(args, exec) {
    const method = String(args.method || 'GET').toUpperCase();
    if (args.action === 'graphql' || args.query) {
      const query = String(args.query || '').trim();
      if (!query) throw new GhError('GraphQL 需要 query', 'bad-request', '');
      const cmd = ['api', 'graphql', '-f', `query=${query}`];
      for (const [k, v] of Object.entries(args.variables || {})) cmd.push('-F', `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`);
      const res = await gh(args, cmd, { exec, timeoutMs: 60000, maxBytes: 2 * 1024 * 1024, allowTruncate: true });
      const c = clip(res.stdout, cfg.maxOutputChars || 24000);
      let parsed = null; try { parsed = JSON.parse(res.stdout); } catch { /* keep text */ }
      return { markdown: `### GraphQL 响应\n\n\`\`\`json\n${c.text}\n\`\`\``, data: parsed };
    }
    const endpoint = String(args.endpoint || '').replace(/^\/+/, '');
    if (!endpoint) throw new GhError('rest 需要 endpoint（如 repos/{owner}/{repo} 或 repos/owner/repo）', 'bad-request', '');
    if (!/^[A-Za-z0-9_./?=&{}\-:,%+~]+$/.test(endpoint) || endpoint.includes('..')) throw new GhError('endpoint 含有不合法字符', 'bad-request', '');
    const cmd = ['api', '-X', method, endpoint];
    for (const h of args.headers || []) {
      if (!/^[A-Za-z0-9-]+:/.test(String(h))) throw new GhError('headers 必须是 ["Name: value"] 形式', 'bad-request', '');
      cmd.push('-H', String(h));
    }
    for (const [k, v] of Object.entries(args.fields || {})) cmd.push('-f', `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`);
    if (args.body !== undefined) cmd.push('--input', '-');
    if (args.paginate) cmd.push('--paginate');
    if (args.raw) cmd.push('-H', 'Accept: application/vnd.github.raw');
    const res = await gh(args, cmd, { exec, timeoutMs: 60000, maxBytes: 2 * 1024 * 1024, allowTruncate: true, input: args.body !== undefined ? JSON.stringify(args.body) : undefined });
    const c = clip(res.stdout, cfg.maxOutputChars || 24000);
    let parsed = null; try { parsed = JSON.parse(res.stdout); } catch { /* keep text */ }
    return { markdown: `### ${method} ${endpoint}${res.truncated ? '（截断）' : ''}\n\n\`\`\`json\n${c.text}\n\`\`\``, data: parsed, truncated: res.truncated === true || c.truncated };
  }

  // ============================================================== github_help
  const HELP = {
    overview: [
      '# GitHub lite 工作台 — 工具总览',
      '',
      '| 工具 | 主要动作 |',
      '| --- | --- |',
      '| github_pr | list, view, diff, checks, create, edit, comment, review, merge, ready, revert, update_branch, checkout, status |',
      '| github_issue | list, view, create, edit, comment, close, reopen, develop |',
      '| github_run | list, view, log_failed, rerun, cancel, trigger, workflow_list, workflow_view |',
      '| github_repo | view, readme, read_file, read_dir, search_code, search_repos, search_issues, search_prs, list_local |',
      '| github_release | list, view, create, upload, download, delete |',
      '| github_label | list, create, edit, delete, clone |',
      '| github_secret | list, get, set, delete（kind: secret | variable） |',
      '| github_status | view（指派给我的 Issue、待审查 PR、我的 PR） |',
      '| github_api | action:"rest" 或 "graphql"（任意 REST/GraphQL 端点） |',
      '| github_help | overview, mapping |',
      '',
      '除显式传 repo 外，工具自动识别当前会话工作区里的本地 Git 仓库（origin 指向 github.com）。',
      '高危动作（合并/撤销/关闭/删除/强检）需要人工审核；宿主审批不可用时需显式 confirm:true。',
    ].join('\n'),
    mapping: [
      '# GitHub CLI / API 与工具映射',
      '',
      '| 需求 | 推荐调用 |',
      '| --- | --- |',
      '| 列出/查看/创建/编辑/审查/合并 PR | github_pr(action:"list"/"view"/"create"/"edit"/"review"/"merge") |',
      '| PR 行级评注 | github_pr(action:"review", comments:[{path,line,body}]) |',
      '| Issue 增删改查与指派 | github_issue(action:"list"/"view"/"create"/"edit"/"comment"/"close"/"develop") |',
      '| CI 失败排障 | github_run(action:"log_failed", run_id) |',
      '| 重跑/取消/触发工作流 | github_run(action:"rerun"/"cancel"/"trigger") |',
      '| 免 clone 读远程文件 | github_repo(action:"read_file", path, ref) |',
      '| 全局搜索仓库/Issue/PR/代码 | github_repo(action:"search_repos"/"search_issues"/"search_prs"/"search_code", query) |',
      '| Release 与资产 | github_release(action:"create"/"upload"/"download"/"delete") |',
      '| 标签体系克隆 | github_label(action:"clone", source_repo) |',
      '| Actions Secrets / Variables | github_secret(action:"list"/"set"/"delete", kind) |',
      '| Discussions / Projects v2 / Gists / Rulesets / Cache / Codespaces / Skills 等 | github_api(action:"rest", endpoint, method) 或 action:"graphql" |',
      '',
      '未纳入独立工具的领域均可用 github_api 直接访问 GitHub REST/GraphQL；所有调用复用 gh 登录态。',
    ].join('\n'),
  };
  async function runHelp(args) {
    const topic = args.topic === 'mapping' ? 'mapping' : 'overview';
    return { markdown: HELP[topic] };
  }

  // ---------------------------------------------------------------- definitions
  const common = {
    repo: { type: 'string', description: '目标仓库 owner/name。留空时自动识别当前工作区本地 Git 仓库的 origin。' },
    local_repo: { type: 'string', description: '父目录工作区内本地仓库的相对路径（来自 github_repo action:"list_local"）。仅本地操作（create/checkout/develop/本地提交查看）需要。' },
    confirm: { type: 'boolean', description: '高危动作的二次确认。已获宿主人工审核批准时无需重复填写。' },
  };

  const specs = [
    {
      name: 'github_pr',
      description: '管理与审查 GitHub Pull Request：list / view / diff / checks / create / edit / comment / review / merge / ready / revert / update_branch / checkout / status。默认针对当前工作区关联仓库。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'view', 'diff', 'checks', 'create', 'edit', 'comment', 'review', 'merge', 'ready', 'revert', 'update_branch', 'checkout', 'status'] },
          pr_number: { type: 'number', description: 'PR 编号（view/diff/checks/review/merge/ready/revert/update_branch/checkout/edit/comment 使用）' },
          state: { type: 'string', enum: ['open', 'closed', 'merged', 'all'], description: 'list 筛选状态' },
          limit: { type: 'number', description: 'list 返回条数上限（默认 20，最大 100）' },
          author: { type: 'string', description: 'list 按作者筛选' },
          search: { type: 'string', description: 'list 搜索关键词' },
          title: { type: 'string' }, body: { type: 'string' },
          base: { type: 'string' }, head: { type: 'string' }, draft: { type: 'boolean' },
          dry_run: { type: 'boolean', description: 'create 时只预演命令，不真正创建' },
          review_decision: { type: 'string', enum: ['APPROVE', 'REQUEST_CHANGES', 'COMMENT'] },
          comments: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, line: { type: 'number' }, body: { type: 'string' } }, required: ['path', 'line', 'body'] }, description: 'review 的行级评注（最多 50 条，一次请求提交）' },
          merge_method: { type: 'string', enum: ['merge', 'squash', 'rebase'] },
          delete_branch: { type: 'boolean' }, subject: { type: 'string' },
          undo: { type: 'boolean', description: 'ready 时转回 Draft' },
          force: { type: 'boolean', description: 'checkout 时强制丢弃本地改动（高危）' },
          branch: { type: 'string', description: 'checkout 的本地分支名' },
          stat_only: { type: 'boolean', description: 'diff 时只返回文件变更概览' },
          ...common,
        },
      },
      run: runPr,
    },
    {
      name: 'github_issue',
      description: '管理 GitHub Issue：list / view / create / edit / comment / close / reopen / develop（从 Issue 创建本地开发分支）。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'view', 'create', 'edit', 'comment', 'close', 'reopen', 'develop'] },
          issue_number: { type: 'number' },
          state: { type: 'string', enum: ['open', 'closed', 'all'] },
          limit: { type: 'number' }, labels: { type: 'string', description: 'list 按标签筛选（逗号分隔）或 create 时附加标签' },
          assignee: { type: 'string' }, search: { type: 'string' },
          title: { type: 'string' }, body: { type: 'string' },
          add_labels: { type: 'string' }, remove_labels: { type: 'string' },
          reason: { type: 'string', enum: ['completed', 'not planned'] }, comment: { type: 'string', description: 'close 时附带评论' },
          branch: { type: 'string', description: 'develop 时的本地分支名（默认 issue-<number>-<slug>）' },
          ...common,
        },
      },
      run: runIssue,
    },
    {
      name: 'github_run',
      description: '查看与操作 GitHub Actions：list / view / log_failed（按失败锚点提取日志）/ rerun / cancel / trigger / workflow_list / workflow_view。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'view', 'log_failed', 'rerun', 'cancel', 'trigger', 'workflow_list', 'workflow_view'] },
          run_id: { type: 'number' }, workflow: { type: 'string', description: '工作流名称、ID 或文件路径（trigger/workflow_view）' },
          branch: { type: 'string' }, status: { type: 'string' }, limit: { type: 'number' },
          failed: { type: 'boolean', description: 'rerun 只重跑失败任务（默认 true）' },
          ref: { type: 'string', description: 'trigger 的分支/tag' },
          inputs: { type: 'object', additionalProperties: { type: 'string' }, description: 'trigger 的 workflow_dispatch 输入' },
          all: { type: 'boolean', description: 'workflow_list 包含被禁用的工作流' },
          ...common,
        },
      },
      run: runRun,
    },
    {
      name: 'github_repo',
      description: '仓库与检索：view / readme / read_file / read_dir（免 clone 读取远程文件与目录）/ search_code / search_repos / search_issues / search_prs / list_local（列出工作区本地仓库）。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['view', 'readme', 'read_file', 'read_dir', 'search_code', 'search_repos', 'search_issues', 'search_prs', 'list_local'] },
          path: { type: 'string', description: 'read_file / read_dir 时的仓库内路径' },
          ref: { type: 'string', description: '分支、Tag 或 SHA（默认默认分支）' },
          query: { type: 'string', description: '搜索关键词，支持 GitHub 搜索限定符' },
          limit: { type: 'number' },
          ...common,
        },
      },
      run: runRepo,
    },
    {
      name: 'github_release',
      description: '管理 GitHub Release 与资产：list / view / create / upload / download / delete。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'view', 'create', 'upload', 'download', 'delete'] },
          tag: { type: 'string' }, title: { type: 'string' }, notes: { type: 'string' },
          generate_notes: { type: 'boolean' }, draft: { type: 'boolean' }, prerelease: { type: 'boolean' },
          target: { type: 'string', description: 'create 的提交/分支目标' },
          assets: { type: 'array', items: { type: 'string' }, description: 'create 时随附上传的本地文件路径' },
          files: { type: 'array', items: { type: 'string' }, description: 'upload 的本地文件路径' },
          clobber: { type: 'boolean' }, pattern: { type: 'string' },
          dir: { type: 'string', description: 'download 目标目录（可选，默认插件数据目录）' },
          cleanup_tag: { type: 'boolean' },
          ...common,
        },
      },
      run: runRelease,
    },
    {
      name: 'github_label',
      description: '管理仓库标签：list / create / edit / delete / clone（从源仓库克隆整套标签）。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'create', 'edit', 'delete', 'clone'] },
          name: { type: 'string' }, new_name: { type: 'string' }, color: { type: 'string' }, description: { type: 'string' },
          force: { type: 'boolean' }, search: { type: 'string' }, sort: { type: 'string', enum: ['name', 'created'] }, order: { type: 'string', enum: ['asc', 'desc'] },
          source_repo: { type: 'string', description: 'clone 的源仓库 owner/name' },
          ...common,
        },
      },
      run: runLabel,
    },
    {
      name: 'github_secret',
      description: '管理 GitHub Actions Secrets 与 Variables：list / get / set / delete。Secret 值经 stdin 传递且永不回显；Variable 可 get。',
      parameters: {
        type: 'object', required: ['action'],
        properties: {
          action: { type: 'string', enum: ['list', 'get', 'set', 'delete'] },
          kind: { type: 'string', enum: ['secret', 'variable'], description: '默认 secret' },
          name: { type: 'string' }, value: { type: 'string' },
          ...common,
        },
      },
      run: runSecret,
    },
    {
      name: 'github_status',
      description: '查看当前账号的跨仓库待办：指派给我的 Issue、等待我审查的 PR、我创建的开放 PR。',
      parameters: { type: 'object', properties: { action: { type: 'string', enum: ['view'] } } },
      run: runStatus,
    },
    {
      name: 'github_api',
      description: 'GitHub REST / GraphQL 逃生门：复用 gh 登录态调用任意端点。action:"rest"（endpoint、method、fields/body/headers/paginate/raw）或 action:"graphql"（query、variables）。',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['rest', 'graphql'] },
          endpoint: { type: 'string', description: 'REST 路径，例如 repos/{owner}/{repo}/pulls 或 search/repositories?q=...' },
          method: { type: 'string', enum: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'], description: '默认 GET' },
          headers: { type: 'array', items: { type: 'string' } },
          fields: { type: 'object', additionalProperties: { type: 'string' } },
          body: { description: 'JSON 请求体（对象）' },
          paginate: { type: 'boolean' }, raw: { type: 'boolean' },
          query: { type: 'string', description: 'GraphQL 查询/变更文本' },
          variables: { type: 'object', additionalProperties: {} },
        },
      },
      run: runApi,
    },
    {
      name: 'github_help',
      description: 'GitHub 工具总览（overview）与 CLI/需求到工具的映射速查（mapping）。',
      parameters: { type: 'object', properties: { action: { type: 'string', enum: ['overview', 'mapping'] }, topic: { type: 'string', enum: ['overview', 'mapping'] } } },
      run: async (args) => runHelp({ topic: args.topic || args.action || 'overview' }),
    },
  ];

  const tools = [];
  for (const spec of specs) {
    const params = JSON.parse(JSON.stringify(spec.parameters));
    if (readOnly) {
      const actionProp = params.properties?.action;
      if (actionProp?.enum) actionProp.enum = actionProp.enum.filter((a) => (READ_ONLY_ACTIONS[spec.name] || []).includes(a));
      if (spec.name === 'github_api') continue; // cannot be made safe without endpoint knowledge
      if (actionProp?.enum && actionProp.enum.length === 0) continue;
    }
    tools.push({
      name: spec.name,
      description: spec.description,
      parameters: params,
      output: {
        schema: { type: 'object' },
        render(_args, value) {
          if (typeof value === 'string') return [{ type: 'text', text: value }];
          const text = value && typeof value === 'object' && typeof value.markdown === 'string' ? value.markdown : JSON.stringify(value, null, 2);
          return [{ type: 'text', text }];
        },
      },
      isConcurrencySafe(args) {
        return !isWriteCall(spec.name, args || {});
      },
      async execute(rawArgs, exec) {
        const args = rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs) ? rawArgs : {};
        if (readOnly) {
          const action = String(args.action || '');
          if (spec.name === 'github_api' || !(READ_ONLY_ACTIONS[spec.name] || []).includes(action)) {
            throw new GhError('当前插件配置为只读模式（readOnly: true），该操作不可用。', 'read-only', '可在插件配置中关闭 readOnly 后重试。');
          }
        }
        if (requiresConfirm(spec.name, args) && args.confirm !== true && !service.wasApproved(exec?.callId)) {
          throw new GhError(`「${spec.name} ${args.action || ''}」属于高危操作，需要人工确认。请先向用户说明将要执行的动作，得到确认后带 confirm:true 重试。`, 'CONFIRM_REQUIRED', '若宿主审核弹窗已批准本次调用，则无需 confirm。');
        }
        if (exec?.signal?.aborted) throw new GhError('操作已取消', 'cancelled', '');
        return spec.run(args, exec);
      },
    });
  }
  return tools;
}
