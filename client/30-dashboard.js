
    // ================================================================ dashboard (main slot)
    function SyncChip(props) {
      const ahead = Number(props.ahead) || 0; const behind = Number(props.behind) || 0;
      if (!props.upstream) return null;
      if (!ahead && !behind) return h('span', { className: 'ghl-sync is-synced', title: `与 ${props.upstream} 同步` }, h(Icon, { name: 'check', size: 11 }), '已同步');
      return h('span', { className: 'ghl-sync is-ahead', title: `上游 ${props.upstream}` }, ahead ? h('span', null, '↑' + ahead) : null, behind ? h('span', null, '↓' + behind) : null);
    }
    function DirtyChip(props) {
      const n = Number(props.count) || 0;
      return n > 0 ? h('span', { className: 'ghl-dirty' }, h('i', { className: 'ghl-dot is-warn' }), `${n} 个改动`) : h('span', { className: 'ghl-clean' }, h('i', { className: 'ghl-dot is-ok' }), '干净');
    }
    function ExternalAnchor(props) {
      const href = safeExternalUrl(props.url);
      if (!href) return props.children || null;
      return h('a', { className: props.className || 'ghl-link', href, target: '_blank', rel: 'noreferrer', title: props.title || '在 GitHub 打开', onClick: (e) => e.stopPropagation() }, props.children || props.label || href);
    }
    function RepoLabel(props) {
      const r = props.repo || '';
      const bits = r.split('/');
      return h('span', { className: 'ghl-repo-label ghl-mono', title: r }, bits.length === 2 ? [h('span', { key: 'o', className: 'ghl-muted' }, bits[0] + '/'), h('span', { key: 'n' }, bits[1])] : r);
    }
    function Dashboard() {
      const sync = useSyncSettings();
      const res = useResource('overview', 'overview', {}, { ttl: 20000 });
      useAutoRefresh(res.refresh, sync);
      const [tab, setTab] = useState('workspaces');
      const [query, setQuery] = useState('');
      const [issueFilter, setIssueFilter] = useState('all');
      const [modal, setModal] = useState(null);
      const [orgName, setOrgName] = useState(null);
      const [orgRepo, setOrgRepo] = useState(null);
      useEffect(() => { setOrgRepo(null); }, [orgName]);
      const orgsRes = useResource('orgs', 'orgs', {}, { ttl: 60000, enabled: tab === 'orgs' && !orgName });
      const orgRes = useResource(orgName ? 'org:' + orgName : null, 'org', { org: orgName }, { ttl: 30000, enabled: tab === 'orgs' && !!orgName });
      const data = res.data;
      const q = query.trim().toLowerCase();
      const match = (...parts) => !q || parts.filter(Boolean).join(' ').toLowerCase().includes(q);

      const t = data || {};
      const workspaces = t.workspaces || []; const repos = t.repos || []; const pulls = t.pulls || []; const issues = t.issues || [];
      const openPrCount = pulls.filter((p) => String(p.state).toLowerCase() === 'open').length;
      const assignedIssues = issues.filter((i) => i.assigned); const myIssues = issues.filter((i) => i.created);
      const localRepoTotal = workspaces.reduce((n, w) => n + (w.isGit ? 1 : (w.localRepoCount || 0)), 0);
      const linkedRepos = workspaces.reduce((n, w) => n + (w.isGit ? (w.repo ? 1 : 0) : (w.children || []).filter((c) => c.repo).length), 0);
      const filteredWorkspaces = workspaces.filter((w) => match(w.title, w.path, ...(w.children || []).flatMap((c) => [c.name, c.relativePath, c.repo])));
      const filteredRepos = repos.filter((r) => match(r.nameWithOwner, r.description));
      const filteredPulls = pulls.filter((p) => match(p.title, p.repo, '#' + p.number, p.author));
      const filteredIssues = issues.filter((i) => match(i.title, i.repo, '#' + i.number, (i.labels || []).map((l) => l.name).join(' '), i.author)).filter((i) => issueFilter === 'all' ? true : issueFilter === 'assigned' ? i.assigned : i.created);
      const tabs = [
        { id: 'workspaces', label: '工作区', icon: 'folder', count: workspaces.length },
        { id: 'repos', label: '仓库', icon: 'box', count: repos.length },
        { id: 'pulls', label: 'Pull Requests', icon: 'pr', count: pulls.length },
        { id: 'issues', label: 'Issues', icon: 'issue', count: issues.length },
        { id: 'orgs', label: '组织', icon: 'users', count: null },
      ];
      const refreshAll = () => { res.refresh(true); };
      const setTabSafe = (v) => { setTab(v); setQuery(''); };
      const issueFilterOptions = [['all', '全部', issues.length], ['assigned', '指派给我', assignedIssues.length], ['created', '我创建的', myIssues.length]];

      return h('div', { className: 'ghl-dash' },
        h('div', { className: 'ghl-dash-inner' },
          h('header', { className: 'ghl-dash-head' },
            h('div', { className: 'ghl-brand' },
              h('span', { className: 'ghl-brand-tile' }, h(Icon, { name: 'github', size: 24 })),
              h('div', null, h('h1', { className: 'ghl-title' }, 'GitHub 工作台', h('span', { className: 'ghl-plugin-badge' }, 'dsh-github-lite')),
                h('p', { className: 'ghl-subtitle' }, '轻量驾驶舱 · 看 PR、Issue、Actions 与本地仓库，把写操作交给 Agent'))),
            h('div', { className: 'ghl-head-actions' },
              h(Freshness, { refreshing: res.refreshing, error: res.error, syncedAt: res.syncedAt, fromCache: res.fromCache }),
              h('button', { type: 'button', className: 'ghl-btn', onClick: refreshAll, disabled: res.refreshing, title: '刷新全部数据' }, h(Icon, { name: 'refresh', size: 14, className: res.refreshing ? 'ghl-spin' : '' }), h('span', { className: 'ghl-btn-label' }, '刷新')),
              h('button', { type: 'button', className: 'ghl-btn', onClick: () => setModal({ type: 'help' }), title: '使用指南' }, h(Icon, { name: 'book', size: 14 }), h('span', { className: 'ghl-btn-label' }, '使用指南')),
              h('button', { type: 'button', className: 'ghl-btn', onClick: () => setModal({ type: 'audit', workspace: workspaces[0]?.path, cwd: workspaces[0]?.path }), title: '操作记录' }, h(Icon, { name: 'shield', size: 14 }), h('span', { className: 'ghl-btn-label' }, '操作记录')),
              h('button', { type: 'button', className: 'ghl-btn', onClick: () => setModal({ type: 'settings', workspace: workspaces[0]?.path, cwd: workspaces[0]?.path }), title: '设置' }, h(Icon, { name: 'sliders', size: 14 }), h('span', { className: 'ghl-btn-label' }, '设置')))),

          !data && res.loading ? h('div', { className: 'ghl-dash-loading' }, h(SkeletonCards, { count: 4 }), h('div', { className: 'ghl-skel-panel' }, h(Skeleton, { lines: 5 })), h('div', { className: 'ghl-skel-panel' }, h(Skeleton, { lines: 6 }))) : null,
          !data && res.error ? h('div', { className: 'ghl-dash-error' }, h(ErrorBox, { error: res.error, onRetry: refreshAll })) : null,
          data ? h(React.Fragment, null,
            res.error ? h('div', { className: 'ghl-inline-banner' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, '刷新失败，当前显示的是上次快照：' + (res.error.message || '未知错误')), h('button', { type: 'button', className: 'ghl-linkbtn', onClick: refreshAll }, '重试')) : null,
            data.authError ? h('div', { className: 'ghl-dash-guide' }, h(AuthGuide, { error: data.authError, onRetry: refreshAll })) : null,

            h('section', { className: 'ghl-stats', 'aria-label': '概览' },
              h('div', { className: 'ghl-stat' },
                h('div', { className: 'ghl-stat-top' }, h('span', { className: 'ghl-stat-icon is-brand' }, h(Icon, { name: 'github', size: 16 })), h('span', { className: 'ghl-stat-label' }, 'GitHub 账号')),
                data.account ? h(React.Fragment, null,
                  h('div', { className: 'ghl-stat-account' }, h(Avatar, { name: data.account.login, size: 30 }), h('div', null, h('div', { className: 'ghl-stat-value ghl-stat-login' }, data.account.login), h('div', { className: 'ghl-stat-sub' }, data.account.name || 'gh 已登录'))),
                  h('span', { className: 'ghl-stat-badge is-ok' }, h(Icon, { name: 'check', size: 11 }), 'gh 会话可用'))
                  : h(React.Fragment, null, h('div', { className: 'ghl-stat-value ghl-stat-dim' }, '未连接'), h('div', { className: 'ghl-stat-sub' }, '按上方指引安装或登录 gh'))),
              h('div', { className: 'ghl-stat' },
                h('div', { className: 'ghl-stat-top' }, h('span', { className: 'ghl-stat-icon is-blue' }, h(Icon, { name: 'box', size: 16 })), h('span', { className: 'ghl-stat-label' }, '我的 GitHub 仓库')),
                h('div', { className: 'ghl-stat-value' }, data.account ? String(repos.length) : '—'),
                h('div', { className: 'ghl-stat-sub' }, data.account ? `最近更新${repos.length >= 30 ? '（仅显示前 30 个）' : ''}` : '登录后显示'),
                h('button', { type: 'button', className: 'ghl-stat-link', onClick: () => setTabSafe('repos') }, '查看仓库', h(Icon, { name: 'right', size: 12 }))),
              h('div', { className: 'ghl-stat' },
                h('div', { className: 'ghl-stat-top' }, h('span', { className: 'ghl-stat-icon is-violet' }, h(Icon, { name: 'folder', size: 16 })), h('span', { className: 'ghl-stat-label' }, '本地工作区')),
                h('div', { className: 'ghl-stat-value' }, `${workspaces.length}`, h('span', { className: 'ghl-stat-unit' }, ' 个工作区')),
                h('div', { className: 'ghl-stat-sub' }, `${localRepoTotal} 个本地仓库 · ${linkedRepos} 个关联 GitHub`),
                h('button', { type: 'button', className: 'ghl-stat-link', onClick: () => setTabSafe('workspaces') }, '查看工作区', h(Icon, { name: 'right', size: 12 }))),
              h('div', { className: 'ghl-stat' },
                h('div', { className: 'ghl-stat-top' }, h('span', { className: 'ghl-stat-icon is-green' }, h(Icon, { name: 'issue', size: 16 })), h('span', { className: 'ghl-stat-label' }, '待办 Issue')),
                h('div', { className: 'ghl-stat-value' }, data.account ? String(issues.length) : '—'),
                h('div', { className: 'ghl-stat-sub' }, data.account ? `指派给我 ${assignedIssues.length} · 我创建的 ${myIssues.length}` : '登录后显示'),
                h('button', { type: 'button', className: 'ghl-stat-link', onClick: () => { setIssueFilter('all'); setTabSafe('issues'); } }, '查看 Issues', h(Icon, { name: 'right', size: 12 })))),

            h('div', { className: 'ghl-todo-strip' },
              h('span', { className: 'ghl-todo-title' }, h(Icon, { name: 'issue', size: 13 }), '待处理 Issues'),
              h('button', { type: 'button', className: 'ghl-todo-pill', onClick: () => { setIssueFilter('assigned'); setTabSafe('issues'); } }, h('span', { className: 'ghl-dot is-warn' }), '指派给我', h('strong', null, String(assignedIssues.length))),
              h('button', { type: 'button', className: 'ghl-todo-pill', onClick: () => { setIssueFilter('created'); setTabSafe('issues'); } }, h('span', { className: 'ghl-dot is-brand' }), '我创建的', h('strong', null, String(myIssues.length))),
              h('button', { type: 'button', className: 'ghl-todo-pill', onClick: () => setTabSafe('pulls') }, h('span', { className: 'ghl-dot is-ok' }), '我的开放 PR', h('strong', null, String(openPrCount)))),

            h('div', { className: 'ghl-tabsbar' },
              h('div', { className: 'ghl-dashtabs', role: 'tablist', 'aria-label': '工作台视图' }, tabs.map((tb) => h('button', { key: tb.id, type: 'button', role: 'tab', 'aria-selected': tab === tb.id, className: cx('ghl-dashtab', tab === tb.id && 'is-active'), onClick: () => setTabSafe(tb.id) },
                h(Icon, { name: tb.icon, size: 14 }), h('span', null, tb.label), tb.count != null && data.account ? h('span', { className: 'ghl-dashtab-count' }, tb.count) : null))),
              tab !== 'orgs' ? h('label', { className: 'ghl-search' }, h(Icon, { name: 'search', size: 14 }), h('input', { type: 'search', value: query, placeholder: tab === 'workspaces' ? '筛选工作区或仓库…' : tab === 'repos' ? '筛选仓库…' : tab === 'pulls' ? '筛选 PR 标题、编号、作者…' : '筛选 Issue 标题、标签、作者…', onChange: (e) => setQuery(e.target.value), 'aria-label': '筛选当前列表' }), query ? h('button', { type: 'button', className: 'ghl-search-clear', onClick: () => setQuery(''), 'aria-label': '清除筛选', title: '清除筛选' }, h(Icon, { name: 'x', size: 12 })) : null) : null),

            tab === 'workspaces' ? h('div', { className: 'ghl-tabpane', role: 'tabpanel' },
              !workspaces.length ? h(EmptyState, { icon: 'folder', title: '还没有登记的工作区', hint: '在 DSH 中添加一个工作区后，这里会显示它的本地 Git 仓库信息。' })
                : !filteredWorkspaces.length ? h(EmptyState, { icon: 'search', title: '没有匹配的工作区', hint: `没有标题或路径包含「${query}」的工作区。`, action: h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => setQuery('') }, '清除筛选') })
                  : h('div', { className: 'ghl-ws-grid' }, filteredWorkspaces.map((w) => h(WorkspaceCard, { key: w.id || w.path, ws: w, workspaceCountLabel: null })))) : null,

            tab === 'repos' ? h('div', { className: 'ghl-tabpane', role: 'tabpanel' },
              !data.account ? h(EmptyState, { icon: 'box', title: '需要先连接 GitHub', hint: '按上方指引安装并登录 gh 后，这里会列出你的仓库。' })
                : !repos.length ? h(EmptyState, { icon: 'box', title: '还没有仓库', hint: '当前 gh 账号还没有可访问的仓库。' })
                  : !filteredRepos.length ? h(EmptyState, { icon: 'search', title: '没有匹配的仓库', hint: `没有仓库名称或描述包含「${query}」。`, action: h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => setQuery('') }, '清除筛选') })
                    : h('div', { className: 'ghl-repo-grid' }, filteredRepos.map((r) => h('article', { key: r.nameWithOwner, className: 'ghl-repo-card' },
                      h('div', { className: 'ghl-repo-head' }, h('span', { className: 'ghl-repo-icon' }, h(Icon, { name: r.isPrivate ? 'lock' : 'box', size: 15 })), h(ExternalAnchor, { url: r.url, className: 'ghl-repo-name ghl-mono', title: '在 GitHub 打开 ' + r.nameWithOwner }, h(RepoLabel, { repo: r.nameWithOwner })), h(ExternalAnchor, { url: r.url, className: 'ghl-iconbtn', title: '在 GitHub 打开' }, h(Icon, { name: 'external', size: 13 }))),
                      h('p', { className: 'ghl-repo-desc' }, r.description || '（没有描述）'),
                      h('div', { className: 'ghl-repo-foot' }, r.isPrivate ? h('span', { className: 'ghl-pill' }, h(Icon, { name: 'lock', size: 11 }), '私有') : h('span', { className: 'ghl-pill' }, h(Icon, { name: 'globe', size: 11 }), '公开'), r.isFork ? h('span', { className: 'ghl-pill' }, 'Fork') : null, h('span', { className: 'ghl-repo-star' }, h(Icon, { name: 'star', size: 12 }), r.stars ?? 0), h('span', { className: 'ghl-muted ghl-repo-updated', title: fmtDateTime(r.updatedAt) }, '更新于 ' + relTime(r.updatedAt))))))) : null,

            tab === 'pulls' ? h('div', { className: 'ghl-tabpane', role: 'tabpanel' },
              !data.account ? h(EmptyState, { icon: 'pr', title: '需要先连接 GitHub', hint: '按上方指引安装并登录 gh 后，这里会列出你的 Pull Requests。' })
                : !pulls.length ? h(EmptyState, { icon: 'pr', title: '没有待处理的 Pull Request', hint: '当前账号没有我创建或等待我审查的开放 PR。可以让 Agent 用 github_pr(action:"create") 创建新的 PR。' })
                  : !filteredPulls.length ? h(EmptyState, { icon: 'search', title: '没有匹配的 Pull Request', hint: `没有标题、仓库、编号或作者包含「${query}」。`, action: h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => setQuery('') }, '清除筛选') })
                    : h('div', { className: 'ghl-list' }, filteredPulls.map((p) => h(PullRow, { key: p.repo + '#' + p.number, pr: p, onOpen: () => setModal({ type: 'pr', repo: p.repo, number: p.number }) })))) : null,

            tab === 'issues' ? h('div', { className: 'ghl-tabpane', role: 'tabpanel' },
              data.account ? h('div', { className: 'ghl-filterbar' }, issueFilterOptions.map(([v, label, n]) => h('button', { key: v, type: 'button', className: cx('ghl-filterpill', issueFilter === v && 'is-active'), onClick: () => setIssueFilter(v), 'aria-pressed': issueFilter === v }, label, h('span', { className: 'ghl-filterpill-count' }, n))) ) : null,
              !data.account ? h(EmptyState, { icon: 'issue', title: '需要先连接 GitHub', hint: '按上方指引安装并登录 gh 后，这里会列出指派给我或我创建的 Issue。' })
                : !issues.length ? h(EmptyState, { icon: 'issue', title: '没有待办 Issue', hint: '当前账号没有被指派或创建的开放 Issue。' })
                  : !filteredIssues.length ? h(EmptyState, { icon: 'search', title: '没有匹配的 Issue', hint: '换个筛选条件，或清除搜索关键词再试。', action: h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => { setQuery(''); setIssueFilter('all'); } }, '清除筛选') })
                    : h('div', { className: 'ghl-list' }, filteredIssues.map((i) => h(IssueRow, { key: i.repo + '#' + i.number, issue: i, onOpen: () => setModal({ type: 'issue', repo: i.repo, number: i.number }) })))) : null,

            tab === 'orgs' ? h('div', { className: 'ghl-tabpane', role: 'tabpanel' }, !data.account ? h(EmptyState, { icon: 'users', title: '需要先连接 GitHub', hint: '登录 gh 后可以浏览所属组织及其仓库、PR 与 Issue。' }) : h(OrgsView, { orgsRes, orgRes, orgName, orgRepo, onSelectOrg: setOrgName, onSelectRepo: setOrgRepo, onOpenPr: (repo, number) => setModal({ type: 'pr', repo, number }), onOpenIssue: (repo, number) => setModal({ type: 'issue', repo, number }) })) : null,

            h('footer', { className: 'ghl-dash-foot' },
              h('span', null, h(Icon, { name: 'shield', size: 12 }), ' 面板对 GitHub 只读 · 凭据仅存于本机 gh · 写操作由 Agent 工具在审核后执行'),
              h('span', { className: 'ghl-foot-sep' }, '·'),
              h('span', { title: res.syncedAt ? '快照时间 ' + fmtDateTime(res.syncedAt) : '' }, res.syncedAt ? '快照 ' + fmtTime(res.syncedAt) : '尚未同步'),
              h('button', { type: 'button', className: 'ghl-linkbtn', onClick: () => setModal({ type: 'help' }) }, '查看使用指南', h(Icon, { name: 'right', size: 11 })))) : null),
        h(Toasts, null),
        h(ModalHost, { modal, setModal }));
    }

    function WorkspaceCard(props) {
      const w = props.ws;
      const copyPath = () => copyText(w.path, '工作区路径已复制');
      const childRow = (c, key) => h('div', { key, className: 'ghl-ws-child' },
        h('span', { className: 'ghl-ws-child-icon' }, h(Icon, { name: 'branch', size: 14 })),
        h('div', { className: 'ghl-ws-child-main' },
          h('div', { className: 'ghl-ws-child-line' }, h('strong', { className: 'ghl-ws-child-name' }, c.name), c.repo ? h('a', { className: 'ghl-ws-repo ghl-mono', href: `https://github.com/${c.repo}`, target: '_blank', rel: 'noreferrer', title: '在 GitHub 打开', onClick: (e) => e.stopPropagation() }, c.repo) : h('span', { className: 'ghl-muted' }, '本地 Git · 未关联 GitHub')),
          h('div', { className: 'ghl-ws-child-meta' }, h('span', { className: 'ghl-branchpill ghl-mono' }, h(Icon, { name: 'branch', size: 11 }), c.branch || 'detached'), h(SyncChip, { ahead: c.ahead, behind: c.behind, upstream: c.upstream }), h(DirtyChip, { count: c.dirty }), c.relativePath && c.relativePath !== c.name ? h('span', { className: 'ghl-muted ghl-ws-rel' }, c.relativePath) : null)));
      return h('article', { className: 'ghl-ws-card' },
        h('div', { className: 'ghl-ws-head' },
          h('span', { className: cx('ghl-ws-icon', w.isGit && 'is-git') }, h(Icon, { name: w.isGit ? 'branch' : 'folder', size: 17 })),
          h('div', { className: 'ghl-ws-titles' },
            h('div', { className: 'ghl-ws-title' }, w.title || (w.path ? w.path.split(/[\\/]/).pop() : '工作区'), w.isGit ? h('span', { className: 'ghl-pill is-brandish' }, 'Git 仓库') : h('span', { className: 'ghl-pill' }, `${w.localRepoCount || 0} 个本地仓库`), !w.complete ? h('span', { className: 'ghl-pill ghl-warn-text', title: '目录数量达到扫描上限，结果可能不完整' }, '扫描不完整') : null),
            h('div', { className: 'ghl-ws-path ghl-mono', title: w.path }, w.path)),
          h(CopyButton, { text: w.path, title: '复制工作区路径' })),
        w.isGit ? h('div', { className: 'ghl-ws-self' },
          h('div', { className: 'ghl-ws-self-main' },
            w.repo ? h('a', { className: 'ghl-ws-repo ghl-mono ghl-ws-repo-big', href: `https://github.com/${w.repo}`, target: '_blank', rel: 'noreferrer' }, h(Icon, { name: 'github', size: 15 }), w.repo, h(Icon, { name: 'external', size: 11 })) : h('span', { className: 'ghl-muted' }, h(Icon, { name: 'branch', size: 13 }), ' 本地 Git 仓库 · 未关联 GitHub'),
            h('div', { className: 'ghl-ws-self-meta' }, h('span', { className: 'ghl-branchpill ghl-mono' }, h(Icon, { name: 'branch', size: 11 }), w.branch || 'detached'), h(SyncChip, { ahead: w.ahead, behind: w.behind, upstream: w.upstream }), h(DirtyChip, { count: w.dirty }))),
          h('span', { className: 'ghl-pill ghl-ws-local-hint', title: '本地 Git 细节请在对话右侧栏的 GitHub 标签中查看' }, '本地 Git · 右栏查看详情')) : null,
        !w.isGit ? ((w.children || []).length ? h('div', { className: 'ghl-ws-children' }, w.children.map((c, i) => childRow(c, c.root || i))) : h('div', { className: 'ghl-ws-none' }, h(Icon, { name: 'folder', size: 15 }), h('span', null, '非 Git 目录', h('span', { className: 'ghl-muted' }, ' — 这里没有可展示的仓库；可以向工作区添加 Git 仓库或修改 origin。')))) : null);
    }
    function PullRow(props) {
      const p = props.pr; const m = prMeta(p);
      const roll = rollupSummary(p.statusCheckRollup);
      const ciLabel = roll.state === 'failure' ? `CI 失败 ${roll.fail}` : roll.state === 'pending' ? `CI 进行中 ${roll.pending}` : roll.state === 'success' ? 'CI 通过' : null;
      const reviewBadge = p.reviewDecision === 'APPROVED' ? { label: '已批准', cls: 'is-open' } : p.reviewDecision === 'CHANGES_REQUESTED' ? { label: '要求修改', cls: 'is-failure' } : p.reviewDecision === 'REVIEW_REQUIRED' ? { label: '等待审查', cls: 'is-pending' } : null;
      return h('div', { className: 'ghl-row-wrap' },
        h('button', { type: 'button', className: 'ghl-row', onClick: props.onOpen, title: '查看 PR 详情' },
          h(StatusGlyph, { meta: m, size: 17 }),
          h('div', { className: 'ghl-row-main' },
            h('div', { className: 'ghl-row-title' }, p.title, p.isDraft ? h('span', { className: 'ghl-pill' }, '草稿') : null),
            h('div', { className: 'ghl-row-meta' }, h(RepoLabel, { repo: p.repo }), h('span', { className: 'ghl-muted' }, '#' + p.number), h('span', { className: 'ghl-muted' }, '· @' + (p.author || 'ghost')), h('span', { className: 'ghl-muted', title: fmtDateTime(p.updatedAt) }, '· 更新于 ' + relTime(p.updatedAt)), p.commentsCount ? h('span', { className: 'ghl-muted' }, '·', h(Icon, { name: 'comment', size: 11 }), ' ' + p.commentsCount) : null)),
          h('div', { className: 'ghl-row-side' },
            reviewBadge ? h('span', { className: 'ghl-badge ' + reviewBadge.cls }, reviewBadge.label) : null,
            ciLabel ? h('span', { className: 'ghl-badge ' + (roll.state === 'failure' ? 'is-failure' : roll.state === 'pending' ? 'is-pending' : 'is-open') }, ciLabel) : null,
            h('span', { className: 'ghl-badge ' + m.cls.replace('is-', 'is-') }, m.label))),
        p.url ? h(ExternalAnchor, { url: p.url, className: 'ghl-row-ext ghl-iconbtn', title: '在 GitHub 打开此 PR' }, h(Icon, { name: 'external', size: 13 })) : null);
    }
    function IssueRow(props) {
      const i = props.issue; const m = issueMeta(i);
      return h('div', { className: 'ghl-row-wrap' },
        h('button', { type: 'button', className: 'ghl-row', onClick: props.onOpen, title: '查看 Issue 详情' },
          h(StatusGlyph, { meta: m, size: 17 }),
          h('div', { className: 'ghl-row-main' },
            h('div', { className: 'ghl-row-title' }, i.title),
            h('div', { className: 'ghl-row-meta' }, h(RepoLabel, { repo: i.repo }), h('span', { className: 'ghl-muted' }, '#' + i.number), h('span', { className: 'ghl-muted' }, '· @' + (i.author || 'ghost')), h('span', { className: 'ghl-muted', title: fmtDateTime(i.updatedAt) }, '· 更新于 ' + relTime(i.updatedAt)), i.commentsCount ? h('span', { className: 'ghl-muted' }, '·', h(Icon, { name: 'comment', size: 11 }), ' ' + i.commentsCount) : null)),
          h('div', { className: 'ghl-row-side' },
            i.assigned ? h('span', { className: 'ghl-badge is-brandish' }, '指派给我') : null, i.created ? h('span', { className: 'ghl-badge is-closed' }, '我创建的') : null)),
        i.url ? h(ExternalAnchor, { url: i.url, className: 'ghl-row-ext ghl-iconbtn', title: '在 GitHub 打开此 Issue' }, h(Icon, { name: 'external', size: 13 })) : null);
    }

    function OrgsView(props) {
      const orgsRes = props.orgsRes; const orgRes = props.orgRes; const orgName = props.orgName; const orgRepo = props.orgRepo;
      if (!orgName) {
        const orgData = orgsRes.data;
        const orgs = Array.isArray(orgData) ? orgData : ((orgData && orgData.orgs) || []);
        if (orgsRes.loading && !orgsRes.data) return h('div', { className: 'ghl-org-loading' }, h(SkeletonCards, { count: 3 }));
        if (orgsRes.error && !orgsRes.data) return h(ErrorBox, { error: orgsRes.error, onRetry: () => orgsRes.refresh(true) });
        if (!orgs.length) return h(EmptyState, { icon: 'users', title: '没有所属组织', hint: '当前 gh 账号还不是任何 GitHub 组织的成员。' });
        return h('div', { className: 'ghl-orgs' },
          orgsRes.error ? h('div', { className: 'ghl-inline-banner' }, h(Icon, { name: 'alert', size: 14 }), '刷新失败，显示缓存的组织列表') : null,
          h('div', { className: 'ghl-org-grid' }, orgs.map((o) => h('button', { key: o.login, type: 'button', className: 'ghl-org-card', onClick: () => props.onSelectOrg(o.login) },
            h('span', { className: 'ghl-org-avatar' }, initials(o.login)),
            h('span', { className: 'ghl-org-main' }, h('strong', { className: 'ghl-org-login ghl-mono' }, o.login), h('span', { className: 'ghl-org-desc' }, o.description || 'GitHub 组织')),
            h(Icon, { name: 'right', size: 14 })))));
      }
      const od = orgRes.data;
      const loading = orgRes.loading && !od;
      const crumbs = h('div', { className: 'ghl-crumbs' },
        h('button', { type: 'button', className: 'ghl-linkbtn', onClick: () => props.onSelectOrg(null) }, h(Icon, { name: 'users', size: 13 }), '全部组织'),
        h(Icon, { name: 'right', size: 11 }), h('button', { type: 'button', className: cx('ghl-linkbtn', orgRepo && 'ghl-muted'), onClick: () => props.onSelectRepo(null) }, h('span', { className: 'ghl-mono' }, orgName)),
        orgRepo ? h(React.Fragment, null, h(Icon, { name: 'right', size: 11 }), h('span', { className: 'ghl-mono ghl-crumb-current' }, orgRepo.split('/')[1] || orgRepo)) : null);
      if (loading) return h('div', { className: 'ghl-org-detail' }, crumbs, h('div', { className: 'ghl-skel-panel' }, h(Skeleton, { lines: 6 })), h(SkeletonCards, { count: 3 }));
      if (orgRes.error && !od) return h('div', { className: 'ghl-org-detail' }, crumbs, h(ErrorBox, { error: orgRes.error, onRetry: () => orgRes.refresh(true) }));
      const repos = (od && od.repos) || []; const pulls = (od && od.pulls) || []; const issues = (od && od.issues) || [];
      if (orgRepo) {
        const repo = repos.find((r) => r.nameWithOwner === orgRepo);
        const rp = pulls.filter((p) => p.repo === orgRepo); const ri = issues.filter((i) => i.repo === orgRepo);
        return h('div', { className: 'ghl-org-detail' }, crumbs,
          orgRes.error ? h('div', { className: 'ghl-inline-banner' }, h(Icon, { name: 'alert', size: 14 }), '刷新失败，显示缓存数据') : null,
          h('div', { className: 'ghl-org-detail-head' }, h('span', { className: 'ghl-org-avatar is-small' }, h(Icon, { name: 'box', size: 16 })), h('div', null, h('h3', { className: 'ghl-org-detail-title ghl-mono' }, orgRepo), h('p', { className: 'ghl-muted' }, (repo && repo.description) || '组织仓库')),
            repo && safeExternalUrl(repo.url) ? h(ExternalAnchor, { url: repo.url, className: 'ghl-btn ghl-btn-ghost ghl-btn-sm' }, '在 GitHub 打开', h(Icon, { name: 'external', size: 12 })) : null),
          h('div', { className: 'ghl-org-cols' },
            h('section', null, h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'pr', size: 13 }), `开放 PR（${rp.length}）`), rp.length ? h('div', { className: 'ghl-list is-flat' }, rp.map((p) => h(PullRow, { key: p.repo + '#' + p.number, pr: p, onOpen: () => props.onOpenPr(p.repo, p.number) }))) : h('div', { className: 'ghl-muted ghl-pad-y' }, '这个仓库没有你创建的或待你审查的开放 PR。')),
            h('section', null, h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'issue', size: 13 }), `Issue（${ri.length}）`), ri.length ? h('div', { className: 'ghl-list is-flat' }, ri.map((i) => h(IssueRow, { key: i.repo + '#' + i.number, issue: i, onOpen: () => props.onOpenIssue(i.repo, i.number) }))) : h('div', { className: 'ghl-muted ghl-pad-y' }, '这个仓库没有指派给你或你创建的开放 Issue。'))));
      }
      const headNode = h('div', { className: 'ghl-org-detail-head' },
        h('span', { className: 'ghl-org-avatar' }, initials(orgName)),
        h('div', null, h('h3', { className: 'ghl-org-detail-title ghl-mono' }, orgName),
          h('p', { className: 'ghl-muted' }, `最近更新的 ${repos.length} 个仓库 · ${pulls.length} 个相关 PR · ${issues.length} 个相关 Issue`)));
      const repoCards = repos.map((r) => {
        const head = h('div', { className: 'ghl-repo-head' },
          h('span', { className: 'ghl-repo-icon' }, h(Icon, { name: r.isPrivate ? 'lock' : 'box', size: 15 })),
          h('button', { type: 'button', className: 'ghl-repo-name ghl-mono ghl-repo-linkbtn', onClick: () => props.onSelectRepo(r.nameWithOwner), title: '查看该仓库的 PR 与 Issue' }, h(RepoLabel, { repo: r.nameWithOwner })),
          safeExternalUrl(r.url) ? h(ExternalAnchor, { url: r.url, className: 'ghl-iconbtn', title: '在 GitHub 打开' }, h(Icon, { name: 'external', size: 13 })) : null);
        const foot = h('div', { className: 'ghl-repo-foot' },
          r.isPrivate ? h('span', { className: 'ghl-pill' }, h(Icon, { name: 'lock', size: 11 }), '私有') : h('span', { className: 'ghl-pill' }, h(Icon, { name: 'globe', size: 11 }), '公开'),
          r.language ? h('span', { className: 'ghl-pill' }, r.language) : null,
          h('span', { className: 'ghl-repo-star' }, h(Icon, { name: 'star', size: 12 }), r.stars ?? 0),
          h('span', { className: 'ghl-muted' }, '更新于 ' + relTime(r.updatedAt)));
        return h('article', { key: r.nameWithOwner, className: 'ghl-repo-card' }, head,
          h('p', { className: 'ghl-repo-desc' }, r.description || '（没有描述）'), foot);
      });
      const reposNode = repos.length ? h('div', { className: 'ghl-repo-grid' }, repoCards)
        : h(EmptyState, { icon: 'box', title: '组织下没有可见仓库', className: 'is-small' });
      const pullList = pulls.slice(0, 10).map((p) => h(PullRow, { key: p.repo + '#' + p.number, pr: p, onOpen: () => props.onOpenPr(p.repo, p.number) }));
      const issueList = issues.slice(0, 10).map((i) => h(IssueRow, { key: i.repo + '#' + i.number, issue: i, onOpen: () => props.onOpenIssue(i.repo, i.number) }));
      const activity = (pulls.length || issues.length) ? h('div', { className: 'ghl-org-activity' },
        h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'flame', size: 13 }), '组织内与我相关'),
        h('div', { className: 'ghl-org-cols' },
          h('section', null, h('div', { className: 'ghl-mini-label' }, `PR（${pulls.length}）`), pullList.length ? h('div', { className: 'ghl-list is-flat' }, pullList) : h('div', { className: 'ghl-muted ghl-pad-y' }, '暂无')),
          h('section', null, h('div', { className: 'ghl-mini-label' }, `Issue（${issues.length}）`), issueList.length ? h('div', { className: 'ghl-list is-flat' }, issueList) : h('div', { className: 'ghl-muted ghl-pad-y' }, '暂无')))) : null;
      return h('div', { className: 'ghl-org-detail' }, crumbs,
        orgRes.error ? h('div', { className: 'ghl-inline-banner' }, h(Icon, { name: 'alert', size: 14 }), '刷新失败，显示缓存数据') : null,
        headNode,
        h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'box', size: 13 }), '仓库', h('span', { className: 'ghl-muted' }, '点击下钻查看 PR 与 Issue')),
        reposNode, activity);
    }
