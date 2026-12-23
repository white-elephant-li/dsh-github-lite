
    // ================================================================ session right sidebar (sidebarRightTabs)
    const FILE_STATUS = { M: ['修改', 'is-mod'], A: ['新增', 'is-add'], D: ['删除', 'is-del'], R: ['重命名', 'is-ren'], C: ['复制', 'is-ren'], T: ['类型', 'is-mod'], U: ['冲突', 'is-conf'], '?': ['未跟踪', 'is-add'], '!': ['忽略', 'is-ign'] };
    function choiceKey(sessionId, cwd) { return 'ghl:repo:' + (sessionId || 'session') + ':' + (cwd || ''); }
    function Rightbar(props) {
      const sessionId = props && props.sessionId;
      const useSessions = props && typeof props.useSessions === 'function' ? props.useSessions : null;
      let cwd = null;
      try {
        cwd = useSessions ? useSessions((s) => {
          if (!s || !sessionId) return null;
          if (s.byId && s.byId[sessionId]) return s.byId[sessionId].cwd || null;
          const list = Array.isArray(s.list) ? s.list : Array.isArray(s.sessions) ? s.sessions : Array.isArray(s) ? s : null;
          if (list) { const found = list.find((x) => x && (x.id === sessionId || x.sessionId === sessionId)); return found ? found.cwd || null : null; }
          return null;
        }) || null : null;
      } catch { cwd = null; }
      if (!cwd) cwd = (props && props.cwd) || (props && props.session && (props.session.cwd || props.session.workspace)) || null;

      const [choice, setChoice] = useState(() => (cwd ? storageGet(choiceKey(sessionId, cwd), null) : null));
      useEffect(() => { setChoice(cwd ? storageGet(choiceKey(sessionId, cwd), null) : null); }, [sessionId, cwd]);
      const sync = useSyncSettings();
      const res = useResource(cwd ? `repo:${cwd}:${choice || ''}` : null, 'repo', { cwd, relativePath: choice || undefined }, { ttl: 15000, enabled: !!cwd });
      useAutoRefresh(res.refresh, sync);
      const [tab, setTab] = useState('git');
      const [modal, setModal] = useState(null);
      const [prFilter, setPrFilter] = useState('all');
      const [issueFilter, setIssueFilter] = useState('all');
      const [switching, setSwitching] = useState(false);
      const [switchError, setSwitchError] = useState('');
      const [extra, setExtra] = useState(null); // {commits, total, hasMore, loading, error}
      useEffect(() => { setExtra(null); setSwitchError(''); }, [cwd, choice]);
      useEffect(() => { setExtra(null); }, [res.syncedAt]);

      const data = res.data;
      const local = data && data.local;
      const workspacePath = (data && data.workspace && data.workspace.path) || cwd || '';
      const localRelative = (local && local.relativePath) || '';
      const authWarn = data && data.warnings ? data.warnings.find((w) => ['gh-missing', 'gh-auth', 'gh-scope', 'gh-network'].includes(w.code)) : null;

      const selectRepo = (relativePath) => {
        setChoice(relativePath || null);
        if (cwd) storageSet(choiceKey(sessionId, cwd), relativePath || null);
        setTab('git');
      };
      const refresh = () => { res.refresh(true); };
      const handleSwitch = async (branch) => {
        if (!data || !local || switching) return;
        const target = (local.branches || []).find((b) => b.name === branch);
        if (target && target.current) return;
        if (local.dirty > 0) { setSwitchError(`工作区有 ${local.dirty} 个未提交改动，请先提交或暂存（git stash）后再切换分支。`); return; }
        setSwitching(true); setSwitchError('');
        try {
          const r = await api('switch-branch', { cwd: data.cwd, relativePath: local.relativePath, branch });
          pushToast(`已切换到分支 ${r.branch || branch}`, 'success');
          await res.refresh(true);
        } catch (err) {
          setSwitchError(err.message || '切换分支失败');
          pushToast('切换分支失败：' + (err.message || err), 'error');
        } finally { setSwitching(false); }
      };
      const loadMoreCommits = async () => {
        if (!data || !local || (extra && extra.loading)) return;
        const existing = (extra && extra.commits) || local.commits || [];
        setExtra({ commits: existing, total: local.commitTotal, hasMore: true, loading: true, error: null });
        try {
          const r = await api('commits', { cwd: data.cwd, relativePath: local.relativePath, skip: existing.length, limit: 20 });
          const seen = new Set(existing.map((c) => c.sha));
          const merged = existing.concat((r.commits || []).filter((c) => !seen.has(c.sha)));
          setExtra({ commits: merged, total: r.total != null ? r.total : local.commitTotal, hasMore: merged.length < (r.total != null ? r.total : local.commitTotal), loading: false, error: null });
        } catch (err) {
          setExtra({ commits: existing, total: local.commitTotal, hasMore: true, loading: false, error: err });
        }
      };
      const openModal = (m) => setModal(Object.assign({ workspace: workspacePath, cwd: local ? (local.root || cwd) : cwd }, m));

      const head = h('div', { className: 'ghl-side-head' },
        h('div', { className: 'ghl-side-brand' }, h('span', { className: 'ghl-side-icon' }, h(Icon, { name: 'github', size: 16 })),
          h('div', { className: 'ghl-side-titles' }, h('div', { className: 'ghl-side-title' }, 'GitHub', h('span', { className: 'ghl-plugin-badge' }, 'lite')), h('div', { className: 'ghl-side-sub' }, '仓库 · PR · Actions'))),
        h('div', { className: 'ghl-side-actions' },
          h('button', { type: 'button', className: 'ghl-iconbtn', title: '刷新', 'aria-label': '刷新', onClick: refresh, disabled: res.refreshing || !cwd }, h(Icon, { name: 'refresh', size: 15, className: res.refreshing ? 'ghl-spin' : '' })),
          h('button', { type: 'button', className: 'ghl-iconbtn', title: '操作记录', 'aria-label': '操作记录', onClick: () => openModal({ type: 'audit' }) }, h(Icon, { name: 'book', size: 15 })),
          h('button', { type: 'button', className: 'ghl-iconbtn', title: '设置', 'aria-label': '设置', onClick: () => openModal({ type: 'settings' }) }, h(Icon, { name: 'sliders', size: 15 }))));

      if (!cwd) {
        return h('div', { className: 'ghl-side' }, head, h('div', { className: 'ghl-side-scroll' },
          h(EmptyState, { icon: 'folder', title: '等待当前会话的工作区', hint: '打开一个关联了工作区的会话后，这里会显示它的 GitHub 仓库与本地 Git 状态。' }),
          h(Toasts, null), h(ModalHost, { modal, setModal })));
      }

      const choose = data && data.reason === 'choose-repo';
      const repoName = data && data.repoName;

      let body = null;
      if (!data && res.loading) {
        body = h('div', { className: 'ghl-side-loading' }, h('div', { className: 'ghl-skel-panel' }, h(Skeleton, { lines: 4 })), h('div', { className: 'ghl-skl-tabs' }, [0, 1, 2, 3, 4].map((i) => h('div', { key: i, className: 'ghl-skel-line', style: { width: 44, height: 24 } }))), h('div', { className: 'ghl-skel-panel' }, h(Skeleton, { lines: 5 })));
      } else if (!data && res.error) {
        body = h('div', { className: 'ghl-side-pad' }, h(ErrorBox, { error: res.error, onRetry: refresh, compact: !isAuthLike(res.error) }));
      } else if (data) {
        if (res.error) body = h('div', { className: 'ghl-side-banner' }, h(Icon, { name: 'alert', size: 13 }), '刷新失败，显示上次快照', h('button', { type: 'button', className: 'ghl-linkbtn', onClick: refresh }, '重试'));
        if (choose) {
          body = h('div', { className: 'ghl-side-scroll' }, body,
            h('div', { className: 'ghl-side-pad' },
              h('div', { className: 'ghl-choose-card' },
                h('div', { className: 'ghl-choose-title' }, h(Icon, { name: 'folder', size: 16 }), '选择要显示的仓库'),
                h('p', { className: 'ghl-muted' }, '当前工作区包含多个本地 Git 仓库。选择后会在本会话记住，只影响右栏的展示。'),
                h('div', { className: 'ghl-choose-list' }, (data.localRepos || []).map((r) => h('button', { key: r.relativePath, type: 'button', className: 'ghl-choose-item', onClick: () => selectRepo(r.relativePath) },
                  h(Icon, { name: 'branch', size: 14 }), h('span', { className: 'ghl-choose-main' }, h('strong', null, r.name || r.relativePath), h('span', { className: 'ghl-muted ghl-mono' }, r.relativePath === '.' ? r.root : r.relativePath), r.repo ? h('span', { className: 'ghl-choose-repo ghl-mono' }, r.repo) : h('span', { className: 'ghl-muted' }, '本地 Git · 未关联 GitHub')),
                  h(Icon, { name: 'right', size: 13 }))))),
              data.authError ? h('div', { className: 'ghl-side-guide' }, h(AuthGuide, { error: data.authError, onRetry: refresh, compact: true })) : null),
            h(Toasts, null), h(ModalHost, { modal, setModal }));
        } else {
          const repoCard = h('div', { className: 'ghl-side-card ghl-repo-hero' },
            h('div', { className: 'ghl-repo-hero-top' },
              h('div', { className: 'ghl-repo-hero-name' },
                data.repo && safeExternalUrl(data.repo.url) ? h('a', { className: 'ghl-repo-hero-link ghl-mono', href: data.repo.url, target: '_blank', rel: 'noreferrer', title: '在 GitHub 打开' }, h(Icon, { name: 'github', size: 15 }), h(RepoLabel, { repo: data.repoName || repoName }), h(Icon, { name: 'external', size: 11 }))
                  : h('span', { className: 'ghl-repo-hero-link ghl-mono' }, h(Icon, { name: 'branch', size: 14 }), data.local ? (data.local.name || data.localRelative || '本地仓库') : '未发现本地仓库'),
                data.repo && data.repo.isPrivate ? h('span', { className: 'ghl-pill' }, h(Icon, { name: 'lock', size: 10 }), '私有') : null,
                data.repo && data.repo.stars != null ? h('span', { className: 'ghl-repo-star', title: 'Star' }, h(Icon, { name: 'star', size: 11 }), data.repo.stars) : null),
              h(Freshness, { refreshing: res.refreshing, error: res.error, syncedAt: res.syncedAt, fromCache: res.fromCache, compact: true })),
            data.repo && data.repo.description ? h('p', { className: 'ghl-repo-hero-desc' }, data.repo.description) : null,
            !data.repo && data.repoName ? h('p', { className: 'ghl-repo-hero-desc ghl-muted' }, '已识别本地 Git 仓库，但 origin 没有指向 github.com。') : null,
            !repoName ? h('p', { className: 'ghl-repo-hero-desc ghl-muted' }, '本地 Git 仓库 · 未关联 GitHub 远端') : null,
            h('div', { className: 'ghl-repo-hero-foot' },
              data.local ? h('span', { className: 'ghl-branchpill ghl-mono', title: '当前分支' }, h(Icon, { name: 'branch', size: 11 }), local.branch || 'detached') : null,
              data.local ? h(DirtyChip, { count: local.dirty }) : null,
              h('span', { className: 'ghl-spacer' }),
              data.repo ? h('a', { className: 'ghl-iconbtn', href: 'https://github.com/' + data.repoName + '/pulls', target: '_blank', rel: 'noreferrer', title: '在 GitHub 打开全部 Pull Requests', 'aria-label': '全部 Pull Requests' }, h(Icon, { name: 'pr', size: 14 })) : null,
              data.repo ? h('a', { className: 'ghl-iconbtn', href: 'https://github.com/' + data.repoName + '/issues', target: '_blank', rel: 'noreferrer', title: '在 GitHub 打开全部 Issues', 'aria-label': '全部 Issues' }, h(Icon, { name: 'issue', size: 14 })) : null,
              data.repoName ? h(CopyButton, { text: data.repoName, title: '复制仓库名' }) : null),
            (data.localRepos || []).length > 1 ? h('div', { className: 'ghl-repo-switch' },
              h('label', { htmlFor: 'ghl-repo-select', className: 'ghl-repo-switch-label' }, h(Icon, { name: 'folder', size: 12 }), '本地仓库'),
              h('select', { id: 'ghl-repo-select', className: 'ghl-select ghl-select-sm', value: (local && local.relativePath) || data.localRepos[0].relativePath || '', onChange: (e) => selectRepo(e.target.value) },
                data.localRepos.map((r) => h('option', { key: r.relativePath, value: r.relativePath }, r.repo ? `${r.name} · ${r.repo}` : `${r.name}（本地）`)))) : null);
          const warnBlock = data.authError ? h('div', { className: 'ghl-side-guide' }, h(AuthGuide, { error: data.authError, onRetry: refresh, compact: true })) : null;
          const headBlock = body;
          const tabDefs = [
            ['git', 'Git', null, 'branch'],
            ['changes', '未提交', local ? local.files.length : 0, 'file'],
            ['pulls', 'PR', data.prs ? data.prs.length : 0, 'pr'],
            ['issues', 'Issues', data.issues ? data.issues.length : 0, 'issue'],
            ['actions', 'Actions', data.runs ? data.runs.length : 0, 'play'],
          ];
          const tabsBar = h('div', { className: 'ghl-side-tabs', role: 'tablist', 'aria-label': '仓库视图' }, tabDefs.map(([id, label, count, icon]) => h('button', { key: id, type: 'button', role: 'tab', 'aria-selected': tab === id, className: cx('ghl-side-tab', tab === id && 'is-active'), onClick: () => setTab(id), title: label },
            h(Icon, { name: icon, size: 13 }), h('span', { className: 'ghl-side-tab-label' }, label), count != null && count > 0 ? h('span', { className: 'ghl-side-tab-count' }, count > 99 ? '99+' : count) : null)));
          let panes = null;
          if (tab === 'git' && local) {
            const commits = extra ? extra.commits : (local.commits || []);
            const total = extra && extra.total != null ? extra.total : local.commitTotal;
            const hasMore = extra ? extra.hasMore : commits.length < total;
            panes = h(React.Fragment, null,
              h('div', { className: 'ghl-side-card ghl-gitcard' },
                h('div', { className: 'ghl-git-top' },
                  h(BranchMenu, { branches: local.branches || [], current: local.branch, dirty: local.dirty, loading: switching, onPick: handleSwitch }),
                  h('span', { className: 'ghl-branch-count', title: '本地分支数量' }, `${(local.branches || []).filter((b) => !b.remote).length} 个本地分支`)),
                switchError ? h('div', { className: 'ghl-switch-error', role: 'alert' }, h(Icon, { name: 'alert', size: 13 }), h('span', null, switchError)) : null,
                h('div', { className: 'ghl-git-sync' },
                  h('span', { className: 'ghl-sync-line', title: local.upstream ? `跟踪 ${local.upstream}` : '没有设置 upstream' }, h(Icon, { name: 'commit', size: 12 }), local.upstream ? `跟踪 ${local.upstream}` : '未设置 upstream'),
                  local.ahead || local.behind ? h('span', { className: 'ghl-sync-nums' }, local.ahead ? h('span', { className: 'is-ahead' }, `↑${local.ahead} 待推送`) : null, local.behind ? h('span', { className: 'is-behind' }, `↓${local.behind} 待拉取`) : null) : (local.upstream ? h('span', { className: 'ghl-sync-ok' }, h(Icon, { name: 'check', size: 11 }), '与上游同步') : null)),
                local.dirty > 0 ? h('div', { className: 'ghl-git-warn' }, h(Icon, { name: 'alert', size: 13 }), `有 ${local.dirty} 个未提交改动 — 切换分支前请先提交或暂存`) : null,
                data.release ? h('a', { className: 'ghl-release', href: safeExternalUrl(data.release.url) || '#', target: '_blank', rel: 'noreferrer' }, h(Icon, { name: 'tag', size: 12 }), h('span', null, data.release.tagName), h('span', { className: 'ghl-muted' }, (data.release.isPrerelease ? '预发布' : '最新 Release') + (data.release.publishedAt ? ' · ' + relTime(data.release.publishedAt) : '')), h(Icon, { name: 'external', size: 11 })) : null),
              h('div', { className: 'ghl-section-label ghl-section-row' }, h('span', null, h(Icon, { name: 'commit', size: 13 }), '最近提交'), h('span', { className: 'ghl-muted' }, `${total} 个提交`)),
              commits.length ? h('div', { className: 'ghl-commits' }, commits.map((c) => h('button', { key: c.sha, type: 'button', className: 'ghl-commit-row', title: `查看提交 ${c.shortSha}`, onClick: () => openModal({ type: 'commit', cwd: data.cwd, relativePath: local.relativePath, sha: c.sha }) },
                h('div', { className: 'ghl-commit-row-top' }, h('span', { className: 'ghl-commit-sha ghl-mono' }, c.shortSha), c.refs ? h('span', { className: 'ghl-commit-ref', title: c.refs }, c.refs.split(',')[0].replace(/^HEAD -> /, '').trim()) : null, h('span', { className: 'ghl-muted ghl-commit-when', title: fmtDateTime(c.date) }, relTime(c.date))),
                h('div', { className: 'ghl-commit-subject' }, c.subject),
                h('div', { className: 'ghl-commit-author' }, h(Avatar, { name: c.author, size: 15 }), h('span', { className: 'ghl-muted' }, c.author))))) : h(EmptyState, { icon: 'commit', title: '还没有提交', hint: '这个仓库还没有任何 commit。', className: 'is-small' }),
              extra && extra.error ? h('div', { className: 'ghl-side-banner' }, h(Icon, { name: 'alert', size: 13 }), '加载更多失败：' + extra.error.message, h('button', { type: 'button', className: 'ghl-linkbtn', onClick: loadMoreCommits }, '重试')) : null,
              hasMore ? h('button', { type: 'button', className: 'ghl-loadmore', onClick: loadMoreCommits, disabled: extra && extra.loading }, extra && extra.loading ? h(Spinner, { size: 12 }) : h(Icon, { name: 'down', size: 13 }), extra && extra.loading ? '加载中…' : `加载更多提交（已显示 ${commits.length} / ${total}）`) : null);
          } else if (tab === 'changes' && local) {
            panes = local.files.length ? h('div', { className: 'ghl-files' },
              h('div', { className: 'ghl-section-label ghl-section-row' }, h('span', null, h(Icon, { name: 'file', size: 13 }), '未提交改动'), h('span', { className: 'ghl-muted' }, `${local.files.length} 个文件` + (local.files.some((f) => f.additions != null || f.deletions != null) ? ` · +${local.files.reduce((n, f) => n + (f.additions || 0), 0)} −${local.files.reduce((n, f) => n + (f.deletions || 0), 0)}` : ''))),
              local.files.map((f) => {
                const meta = FILE_STATUS[f.status] || ['修改', 'is-mod'];
                return h('button', { key: f.path, type: 'button', className: 'ghl-file-row', title: '查看这个文件的工作区 Diff', onClick: () => openModal({ type: 'file-diff', cwd: data.cwd, relativePath: local.relativePath, path: f.path }) },
                  h('span', { className: cx('ghl-file-badge', meta[1]) }, f.status === '?' ? 'U' : f.status || 'M'),
                  h('span', { className: 'ghl-file-row-main' }, h('span', { className: 'ghl-file-row-path ghl-mono' }, f.origPath ? `${f.origPath} → ${f.path}` : f.path), h('span', { className: 'ghl-file-row-state' }, meta[0])),
                  h(Icon, { name: 'right', size: 12 }));
              })) : h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'check', title: '工作区干净', hint: '当前没有未提交的改动。修改文件或切换分支后，这里会更新。' }));
          } else if (tab === 'pulls') {
            const all = data.prs || [];
            const cnt = { all: all.length, open: all.filter((p) => String(p.state).toLowerCase() === 'open').length, merged: all.filter((p) => p.state === 'MERGED' || p.mergedAt).length, closed: all.filter((p) => String(p.state).toLowerCase() === 'closed').length };
            const list = all.filter((p) => prFilter === 'all' ? true : prFilter === 'open' ? String(p.state).toLowerCase() === 'open' : prFilter === 'merged' ? (p.state === 'MERGED' || !!p.mergedAt) : String(p.state).toLowerCase() === 'closed');
            panes = h(React.Fragment, null,
              h('div', { className: 'ghl-filterbar ghl-filterbar-sm' }, [['all', '全部'], ['open', 'Open'], ['merged', 'Merged'], ['closed', 'Closed']].map(([v, label]) => h('button', { key: v, type: 'button', className: cx('ghl-filterpill', prFilter === v && 'is-active'), onClick: () => setPrFilter(v) }, h('span', null, label), h('span', { className: 'ghl-filterpill-count' }, cnt[v])))),
              data.errors && data.errors.prs ? h('div', { className: 'ghl-side-pad' }, h(ErrorBox, { error: data.errors.prs, compact: true, onRetry: refresh })) : null,
              list.length ? h('div', { className: 'ghl-side-list' }, list.map((p) => h(SidePrCard, { key: p.number, pr: p, onOpen: () => openModal({ type: 'pr', repo: data.repoName, number: p.number }) }))) : h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'pr', title: '没有匹配的 Pull Request', hint: '试试切换筛选，或让 Agent 用 github_pr(action:"create") 创建一个。', className: 'is-small' })));
          } else if (tab === 'issues') {
            const all = data.issues || [];
            const cnt = { all: all.length, open: all.filter((i) => String(i.state).toLowerCase() === 'open').length, closed: all.filter((i) => String(i.state).toLowerCase() === 'closed').length };
            const list = all.filter((i) => issueFilter === 'all' ? true : String(i.state).toLowerCase() === issueFilter);
            panes = h(React.Fragment, null,
              h('div', { className: 'ghl-filterbar ghl-filterbar-sm' }, [['all', '全部'], ['open', 'Open'], ['closed', 'Closed']].map(([v, label]) => h('button', { key: v, type: 'button', className: cx('ghl-filterpill', issueFilter === v && 'is-active'), onClick: () => setIssueFilter(v) }, h('span', null, label), h('span', { className: 'ghl-filterpill-count' }, cnt[v])))),
              data.errors && data.errors.issues ? h('div', { className: 'ghl-side-pad' }, h(ErrorBox, { error: data.errors.issues, compact: true, onRetry: refresh })) : null,
              list.length ? h('div', { className: 'ghl-side-list' }, list.map((i) => h(SideIssueCard, { key: i.number, issue: i, onOpen: () => openModal({ type: 'issue', repo: data.repoName, number: i.number }) }))) : h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'issue', title: '没有匹配的 Issue', hint: this_repo_hint(), className: 'is-small' })));
          } else if (tab === 'actions') {
            const all = data.runs || [];
            panes = h(React.Fragment, null,
              data.errors && data.errors.runs ? h('div', { className: 'ghl-side-pad' }, h(ErrorBox, { error: data.errors.runs, compact: true, onRetry: refresh })) : null,
              all.length ? h('div', { className: 'ghl-side-list' }, all.map((r) => h(SideRunCard, { key: r.id, run: r, onOpen: () => openModal({ type: 'run', repo: data.repoName, id: r.id }) }))) : h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'play', title: '还没有 Actions 运行', hint: '这个仓库最近没有工作流运行记录。', className: 'is-small' })));
          } else if (tab === 'git') {
            panes = h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'branch', title: '这里没有本地 Git 仓库', hint: '选中了仓库，但在当前目录没有检测到 .git。可以重新选择仓库或刷新。', className: 'is-small' }));
          } else {
            panes = h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'search', title: '暂无数据', className: 'is-small' }));
          }
          body = h('div', { className: 'ghl-side-scroll' }, headBlock, warnBlock, repoCard, tabsBar, h('div', { className: 'ghl-side-pane', role: 'tabpanel' }, panes), h(Toasts, null), h(ModalHost, { modal, setModal }));
        }
      } else {
        body = h('div', { className: 'ghl-side-pad' }, h(EmptyState, { icon: 'github', title: '暂无数据', hint: '点击右上角刷新重试。' }));
      }
      return h('div', { className: 'ghl-side' }, head, body);
    }
    function this_repo_hint() { return '这个仓库没有匹配的 Issue。可以切换 Open / Closed 筛选，或让 Agent 用 github_issue(action:"create") 创建。'; }

    function SidePrCard(props) {
      const p = props.pr; const m = prMeta(p); const roll = rollupSummary(p.statusCheckRollup);
      const review = p.reviewDecision === 'APPROVED' ? { label: '已批准', cls: 'is-open' } : p.reviewDecision === 'CHANGES_REQUESTED' ? { label: '要求修改', cls: 'is-failure' } : p.reviewDecision === 'REVIEW_REQUIRED' ? { label: '待审', cls: 'is-pending' } : null;
      return h('div', { className: 'ghl-side-row-wrap' },
        h('button', { type: 'button', className: 'ghl-side-row', onClick: props.onOpen, title: '查看 PR 详情' },
          h(StatusGlyph, { meta: m, size: 16 }),
          h('div', { className: 'ghl-side-row-main' },
            h('div', { className: 'ghl-side-row-title' }, p.title),
            h('div', { className: 'ghl-side-row-meta' }, h('span', { className: 'ghl-mono' }, '#' + p.number), h('span', { className: 'ghl-muted' }, '· @' + (p.author || 'ghost')), h('span', { className: 'ghl-muted', title: fmtDateTime(p.updatedAt) }, '· ' + relTime(p.updatedAt))),
            h('div', { className: 'ghl-side-row-tags' },
              p.isDraft ? h('span', { className: 'ghl-badge is-closed' }, '草稿') : null,
              roll.state !== 'none' ? h('span', { className: 'ghl-badge ' + (roll.state === 'failure' ? 'is-failure' : roll.state === 'pending' ? 'is-pending' : 'is-open') }, roll.state === 'failure' ? `CI 失败 ${roll.fail}` : roll.state === 'pending' ? `CI 进行中 ${roll.pending}` : 'CI 通过') : null,
              review ? h('span', { className: 'ghl-badge ' + review.cls }, review.label) : null,
              (p.labels || []).slice(0, 3).map((l, i) => h(LabelChip, { key: i, label: l }))))),
        p.url ? h(ExternalAnchor, { url: p.url, className: 'ghl-side-row-ext ghl-iconbtn', title: '在 GitHub 打开 PR' }, h(Icon, { name: 'external', size: 12 })) : null);
    }
    function SideIssueCard(props) {
      const i = props.issue; const m = issueMeta(i);
      return h('div', { className: 'ghl-side-row-wrap' },
        h('button', { type: 'button', className: 'ghl-side-row', onClick: props.onOpen, title: '查看 Issue 详情' },
          h(StatusGlyph, { meta: m, size: 16 }),
          h('div', { className: 'ghl-side-row-main' },
            h('div', { className: 'ghl-side-row-title' }, i.title),
            h('div', { className: 'ghl-side-row-meta' }, h('span', { className: 'ghl-mono' }, '#' + i.number), h('span', { className: 'ghl-muted' }, '· @' + (i.author || 'ghost')), h('span', { className: 'ghl-muted', title: fmtDateTime(i.updatedAt) }, '· ' + relTime(i.updatedAt))),
            (i.labels || []).length ? h('div', { className: 'ghl-side-row-tags' }, i.labels.slice(0, 4).map((l, k) => h(LabelChip, { key: k, label: l }))) : null)),
        i.url ? h(ExternalAnchor, { url: i.url, className: 'ghl-side-row-ext ghl-iconbtn', title: '在 GitHub 打开 Issue' }, h(Icon, { name: 'external', size: 12 })) : null);
    }
    function SideRunCard(props) {
      const r = props.run; const m = runMeta(r);
      return h('div', { className: 'ghl-side-row-wrap' },
        h('button', { type: 'button', className: 'ghl-side-row', onClick: props.onOpen, title: '查看运行详情' },
          h(StatusGlyph, { meta: m, size: 16 }),
          h('div', { className: 'ghl-side-row-main' },
            h('div', { className: 'ghl-side-row-title' }, r.displayTitle || r.workflowName || r.name || `运行 #${r.id}`),
            h('div', { className: 'ghl-side-row-meta' }, h('span', { className: 'ghl-mono' }, `${r.workflowName || r.name || 'workflow'} #${r.number != null ? r.number : r.id}`), h('span', { className: 'ghl-muted' }, '· ' + (r.headBranch || '—'))),
            h('div', { className: 'ghl-side-row-tags' }, h('span', { className: 'ghl-badge ' + m.cls }, m.label), h('span', { className: 'ghl-chip' }, r.event || 'event'), h('span', { className: 'ghl-muted ghl-run-dur' }, r.startedAt || r.createdAt ? duration(r.startedAt || r.createdAt, r.updatedAt || new Date().toISOString()) : ''), h('span', { className: 'ghl-muted', title: fmtDateTime(r.createdAt) }, relTime(r.createdAt))))),
        r.url ? h(ExternalAnchor, { url: r.url, className: 'ghl-side-row-ext ghl-iconbtn', title: '在 GitHub 打开运行' }, h(Icon, { name: 'external', size: 12 })) : null);
    }
    function RightbarTitle() {
      return h('span', { className: 'ghl-rightbar-title' }, h(Icon, { name: 'github', size: 14 }), h('span', null, 'GitHub 仓库'));
    }
