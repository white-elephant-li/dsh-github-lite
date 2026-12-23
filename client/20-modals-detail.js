
    // ================================================================ detail modals: PR / Issue / Run / Commit / File diff
    function StatusGlyph(props) {
      const meta = props.meta;
      return h('span', { className: cx('ghl-glyph', meta.cls), title: props.title || meta.label },
        meta.spin ? h(Spinner, { size: props.size || 15 }) : h(Icon, { name: meta.icon, size: props.size || 15, strokeWidth: 2 }));
    }
    function StatePill(props) {
      return h('span', { className: cx('ghl-statepill', props.meta.cls) },
        metaIcon(props.meta), props.children || props.meta.label);
    }
    function metaIcon(meta) {
      return meta.spin ? h(Spinner, { size: 11 }) : h(Icon, { name: meta.icon, size: 11, strokeWidth: 2.2 });
    }
    function LabelChip(props) {
      const l = props.label || {};
      const color = /^[0-9a-fA-F]{6}$/.test(String(l.color || '')) ? '#' + l.color : null;
      return h('span', { className: 'ghl-labelchip' }, h('i', { className: 'ghl-labeldot', style: color ? { background: color } : null }), l.name || String(l));
    }
    function TimelineItem(props) {
      const it = props.item;
      return h('div', { className: 'ghl-timeline-item' },
        h(Avatar, { name: it.author || 'ghost', size: 26 }),
        h('div', { className: 'ghl-timeline-main' },
          h('div', { className: 'ghl-timeline-head' },
            h('strong', { className: 'ghl-timeline-author' }, it.author || 'ghost'),
            it.association ? h('span', { className: 'ghl-timeline-assoc' }, it.association) : null,
            it.kind === 'review' ? h('span', { className: 'ghl-reviewbadge ' + reviewCls(it.state) }, reviewLabel(it.state)) : null,
            h('span', { className: 'ghl-timeline-time', title: fmtDateTime(it.time) }, relTime(it.time))),
          h('div', { className: 'ghl-timeline-body' }, h(Collapsible, { text: it.body || '', emptyText: '（无正文）', limit: 900, maxHeight: 260 }))));
    }
    function reviewLabel(s) { return { APPROVED: '已批准', CHANGES_REQUESTED: '要求修改', COMMENTED: '评论', DISMISSED: '已忽略', PENDING: '待提交' }[s] || s || '审查'; }
    function reviewCls(s) { return s === 'APPROVED' ? 'is-open' : s === 'CHANGES_REQUESTED' ? 'is-failure' : 'is-closed'; }

    // ---------------------------------------------------------------- PR detail
    function PrModal(props) {
      const repo = props.repo; const number = props.number; const onClose = props.onClose;
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      const [tab, setTab] = useState('overview');
      const [filePath, setFilePath] = useState(null);
      useEffect(() => {
        const ac = new AbortController();
        setRes({ loading: true, data: null, error: null });
        api('pr', { repo, number }, { signal: ac.signal }).then((data) => {
          if (ac.signal.aborted) return;
          setRes({ loading: false, data, error: null });
          setFilePath((data.files && data.files[0] && data.files[0].path) || null);
        }).catch((err) => { if (err && err.name === 'AbortError') return; setRes({ loading: false, data: null, error: err }); });
        return () => ac.abort();
      }, [repo, number, reload]);
      const data = res.data;
      const pr = data && data.pr;
      const parsed = useMemo(() => parsePatch(data && data.diff ? data.diff.patch : ''), [data]);
      const fileList = useMemo(() => {
        if (!data) return [];
        if (data.files && data.files.length) return data.files;
        return parsed.map((f) => ({ path: f.path, additions: f.additions, deletions: f.deletions, changeType: '' }));
      }, [data, parsed]);
      const selected = filePath || (fileList[0] && fileList[0].path) || null;
      const selectedDiff = selected ? parsed.find((f) => f.path === selected || f.newPath === selected || f.oldPath === selected) : null;
      const selectedMeta = fileList.find((f) => f.path === selected) || selectedDiff;
      const timeline = useMemo(() => {
        if (!data) return [];
        const items = [];
        (data.comments || []).forEach((c) => items.push({ kind: 'comment', author: c.author, time: c.createdAt, body: c.body, association: c.authorAssociation }));
        (data.reviews || []).forEach((r) => items.push({ kind: 'review', author: r.author, time: r.submittedAt, body: r.body, state: r.state }));
        items.sort((a, b) => ((parseDate(a.time) || new Date(0)).getTime()) - ((parseDate(b.time) || new Date(0)).getTime()));
        return items;
      }, [data]);
      const head = pr ? h('div', { className: 'ghl-title-row' },
        h(StatusGlyph, { meta: prMeta(pr), size: 20 }),
        h('span', { className: 'ghl-title-text' }, pr.title)) : `PR #${number}`;
      const subtitle = pr ? `${repo} #${pr.number} · @${pr.author} · 更新于 ${relTime(pr.updatedAt)}` : `${repo} #${number}`;
      const reviewState = pr && pr.reviewDecision ? { APPROVED: { label: '已批准', cls: 'is-open', icon: 'check' }, CHANGES_REQUESTED: { label: '要求修改', cls: 'is-failure', icon: 'x' }, REVIEW_REQUIRED: { label: '等待审查', cls: 'is-pending', icon: 'clock' } }[pr.reviewDecision] : null;
      const external = pr && safeExternalUrl(pr.url);
      return h(Modal, {
        titleNode: head, subtitle, onClose, icon: 'pr', width: 1060, height: '90vh', bodyClass: 'ghl-pr-body',
        headExtra: external ? h('a', { className: 'ghl-btn ghl-btn-ghost ghl-btn-sm ghl-head-link', href: external, target: '_blank', rel: 'noreferrer' }, 'GitHub', h(Icon, { name: 'external', size: 12 })) : null,
      },
        res.loading ? h('div', { className: 'ghl-modal-loading' }, h('div', { className: 'ghl-skel-line', style: { width: '55%', height: 14 } }), h(Skeleton, { lines: 6 }), h(Skeleton, { lines: 4 })) : null,
        res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
        data ? h(React.Fragment, null,
          h('div', { className: 'ghl-pr-meta' },
            h(StatePill, { meta: prMeta(pr) }),
            pr.isDraft ? h('span', { className: 'ghl-chip' }, 'Draft') : null,
            reviewState ? h('span', { className: 'ghl-statepill ' + reviewState.cls }, h(Icon, { name: reviewState.icon, size: 11 }), reviewState.label) : null,
            pr.mergeable === 'CONFLICTING' ? h('span', { className: 'ghl-statepill is-failure' }, h(Icon, { name: 'alert', size: 11 }), '存在合并冲突') : null,
            h('span', { className: 'ghl-branchpair ghl-mono' }, h(Icon, { name: 'branch', size: 12 }), pr.headRefName, h(Icon, { name: 'arrow', size: 11 }), pr.baseRefName),
            h('span', { className: 'ghl-diffstat' }, h('span', { className: 'is-add' }, '+' + pr.additions), h('span', { className: 'is-del' }, '−' + pr.deletions), h('span', { className: 'ghl-muted' }, `${pr.changedFiles} 个文件`)),
            pr.labels.map((l, i) => h(LabelChip, { key: i, label: l }))),
          h('div', { className: 'ghl-tabs', role: 'tablist' },
            [['overview', '概览', null], ['files', '文件', fileList.length], ['checks', '检查', (data.checks || []).length]].map(([v, label, count]) => h('button', { key: v, type: 'button', role: 'tab', 'aria-selected': tab === v, className: cx('ghl-tab', tab === v && 'is-active'), onClick: () => setTab(v) },
              label, count != null ? h('span', { className: 'ghl-tab-count' }, count) : null))),
          tab === 'overview' ? h('div', { className: 'ghl-pr-overview' },
            h('section', { className: 'ghl-panel' },
              h('div', { className: 'ghl-panel-head' }, h(Icon, { name: 'file', size: 14 }), '描述'),
              h('div', { className: 'ghl-panel-body' }, pr.body ? h(Collapsible, { text: pr.body, limit: 1600, maxHeight: 380 }) : h('div', { className: 'ghl-muted' }, '这个 PR 没有填写描述。')),),
            pr.closingIssues && pr.closingIssues.length ? h('div', { className: 'ghl-closeissues' }, h(Icon, { name: 'issue', size: 13 }), h('span', null, '关联 Issue：'),
              pr.closingIssues.map((c) => h('a', { key: c.number, href: safeExternalUrl(c.url) || '#', target: '_blank', rel: 'noreferrer', className: 'ghl-link' }, `#${c.number} ${c.title}`))) : null,
            h('section', { className: 'ghl-timeline' },
              h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'comment', size: 13 }), `讨论与审查（${timeline.length}）`),
              timeline.length ? timeline.map((it, i) => h(TimelineItem, { key: i, item: it })) : h('div', { className: 'ghl-muted ghl-pad-y' }, '还没有评论或审查记录。'),
              h('div', { className: 'ghl-agent-box' },
                h('div', { className: 'ghl-agent-box-title' }, h(Icon, { name: 'spark', size: 14 }), '交给 Agent'),
                h('p', null, '让 Agent 审查这个 PR 的改动并给出可执行的修改建议。'),
                h(CopyButton, { className: 'ghl-btn ghl-btn-sm', label: '复制审查提示词', text: `请用 github_pr(action:"view", pr_number:${pr.number}, repo:"${repo}") 与 github_pr(action:"diff", pr_number:${pr.number}, repo:"${repo}") 审查这个 PR，指出风险、缺失测试与需要修改的地方。`, toast: '审查提示词已复制，粘贴到对话框即可' })))) : null,
          tab === 'files' ? h('div', { className: 'ghl-files-pane' },
            h('aside', { className: 'ghl-filelist', 'aria-label': '变更文件' },
              h('div', { className: 'ghl-filelist-head' }, `${fileList.length} 个文件`, data.diff && data.diff.truncated ? h('span', { className: 'ghl-warn-text' }, 'Diff 已截断') : null),
              fileList.map((f) => {
                const fd = parsed.find((p) => p.path === f.path || p.newPath === f.path || p.oldPath === f.path);
                const adds = f.additions != null ? f.additions : (fd ? fd.additions : 0); const dels = f.deletions != null ? f.deletions : (fd ? fd.deletions : 0);
                return h('button', { key: f.path, type: 'button', className: cx('ghl-fileitem', selected === f.path && 'is-active'), onClick: () => setFilePath(f.path), title: changeTypeLabel(f.changeType) + ' · ' + f.path },
                  h('span', { className: cx('ghl-filetype', 'ct-' + String(f.changeType || '').toLowerCase()) }, changeTypeLetter(f.changeType)),
                  h('span', { className: 'ghl-fileitem-name ghl-mono' }, f.path),
                  h('span', { className: 'ghl-diffstat' }, h('span', { className: 'is-add' }, '+' + adds), h('span', { className: 'is-del' }, '−' + dels)));
              })),
            h('div', { className: 'ghl-diffpane' },
              !selected ? h(EmptyState, { icon: 'file', title: '没有变更文件', className: 'is-small' }) : null,
              selected && selectedDiff ? h(DiffFile, { file: selectedDiff, onOpen: pr.number ? null : null }) : null,
              selected && !selectedDiff ? h('div', { className: 'ghl-diffmissing' },
                h(Icon, { name: 'file', size: 22 }),
                h('div', null, h('strong', null, selectedMeta ? selectedMeta.path : selected),
                  h('p', null, data.diff && data.diff.truncated ? '该文件的 Diff 未包含在已返回的分片里（PR Diff 过大，已被截断）。' : '没有返回这个文件的文本 Diff（可能是二进制、重命名或 GitHub 未提供 patch）。'),
                  h('a', { className: 'ghl-btn ghl-btn-sm', href: external || '#', target: '_blank', rel: 'noreferrer' }, '在 GitHub 查看该 PR', h(Icon, { name: 'external', size: 12 })))) : null,
              data.diff && data.diff.truncated ? h('div', { className: 'ghl-diff-note' }, h(Icon, { name: 'alert', size: 12 }), 'PR Diff 较大，仅返回了前 1MB；部分文件可能无法在此预览，可点击右上角在 GitHub 查看完整内容。') : null)) : null,
          tab === 'checks' ? h('div', { className: 'ghl-pr-checks' },
            (data.checks || []).length ? data.checks.map((c, i) => {
              const m = checkMeta(c); const href = safeExternalUrl(c.url);
              return h('div', { key: i, className: 'ghl-checkrow' },
                h(StatusGlyph, { meta: m, size: 16 }),
                h('div', { className: 'ghl-checkrow-main' },
                  h('div', { className: 'ghl-checkrow-name' }, c.name),
                  h('div', { className: 'ghl-checkrow-meta' }, [c.workflow, c.description].filter(Boolean).join(' · ') || m.label)),
                h('span', { className: 'ghl-checkrow-state ' + m.cls }, m.label),
                href ? h('a', { className: 'ghl-iconbtn', href, target: '_blank', rel: 'noreferrer', title: '查看检查详情', 'aria-label': '查看检查详情' }, h(Icon, { name: 'external', size: 14 })) : null);
            }) : h(EmptyState, { icon: 'shield', title: '没有状态检查', hint: '这个 PR 还没有关联 CI 检查。' })) : null) : null);
    }
    function changeTypeLabel(t) { return { ADDED: '新增', MODIFIED: '修改', DELETED: '删除', RENAMED: '重命名', COPIED: '复制', CHANGED: '修改', UNCHANGED: '未变' }[t] || '修改'; }
    function changeTypeLetter(t) { return { ADDED: 'A', DELETED: 'D', RENAMED: 'R', COPIED: 'C' }[t] || 'M'; }

    // ---------------------------------------------------------------- Issue detail
    function IssueModal(props) {
      const repo = props.repo; const number = props.number; const onClose = props.onClose;
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      useEffect(() => {
        const ac = new AbortController();
        setRes({ loading: true, data: null, error: null });
        api('issue', { repo, number }, { signal: ac.signal }).then((data) => { if (!ac.signal.aborted) setRes({ loading: false, data, error: null }); })
          .catch((err) => { if (err && err.name === 'AbortError') return; setRes({ loading: false, data: null, error: err }); });
        return () => ac.abort();
      }, [repo, number, reload]);
      const data = res.data; const issue = data && data.issue;
      const external = issue && safeExternalUrl(issue.url);
      return h(Modal, {
        titleNode: issue ? h('div', { className: 'ghl-title-row' }, h(StatusGlyph, { meta: issueMeta(issue), size: 20 }), h('span', { className: 'ghl-title-text' }, issue.title)) : `Issue #${number}`,
        subtitle: issue ? `${repo} #${issue.number} · @${issue.author} · 更新于 ${relTime(issue.updatedAt)}` : `${repo} #${number}`,
        onClose, icon: 'issue', width: 900, height: '88vh',
        headExtra: external ? h('a', { className: 'ghl-btn ghl-btn-ghost ghl-btn-sm ghl-head-link', href: external, target: '_blank', rel: 'noreferrer' }, 'GitHub', h(Icon, { name: 'external', size: 12 })) : null,
      },
        res.loading ? h('div', { className: 'ghl-modal-loading' }, h(Skeleton, { lines: 8 })) : null,
        res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
        data ? h('div', { className: 'ghl-issue-content' },
          h('div', { className: 'ghl-pr-meta' },
            h(StatePill, { meta: issueMeta(issue) }),
            issue.stateReason ? h('span', { className: 'ghl-chip' }, issue.stateReason === 'NOT_PLANNED' || issue.stateReason === 'not planned' ? '不计划处理' : '已完成') : null,
            issue.labels.map((l, i) => h(LabelChip, { key: i, label: l })),
            issue.assignees.length ? h('span', { className: 'ghl-meta-inline' }, h(Icon, { name: 'users', size: 12 }), issue.assignees.map((a) => '@' + a).join(' ')) : null,
            issue.milestone ? h('span', { className: 'ghl-meta-inline' }, h(Icon, { name: 'tag', size: 12 }), 'Milestone: ' + issue.milestone) : null),
          h('section', { className: 'ghl-panel' },
            h('div', { className: 'ghl-panel-head' }, h('span', { className: 'ghl-panel-author' }, h(Avatar, { name: issue.author, size: 20 }), h('strong', null, issue.author), h('span', { className: 'ghl-muted' }, '创建于 ' + fmtDateTime(issue.createdAt))), h('span', { className: 'ghl-muted' }, relTime(issue.updatedAt))),
            h('div', { className: 'ghl-panel-body' }, issue.body ? h(Collapsible, { text: issue.body, limit: 1600, maxHeight: 420 }) : h('div', { className: 'ghl-muted' }, '这个 Issue 没有正文。'))),
          h('section', { className: 'ghl-timeline' },
            h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'comment', size: 13 }), `评论（${(data.comments || []).length}）`),
            (data.comments || []).length ? data.comments.map((c, i) => h(TimelineItem, { key: i, item: { kind: 'comment', author: c.author, time: c.createdAt, body: c.body, association: c.authorAssociation } })) : h('div', { className: 'ghl-muted ghl-pad-y' }, '还没有评论。'),
            h('div', { className: 'ghl-agent-box' },
              h('div', { className: 'ghl-agent-box-title' }, h(Icon, { name: 'spark', size: 14 }), '交给 Agent'),
              h('p', null, '让 Agent 复现或跟进这个 Issue，并在完成后留下说明。'),
              h(CopyButton, { className: 'ghl-btn ghl-btn-sm', label: '复制跟进提示词', text: `请用 github_issue(action:"view", issue_number:${issue.number}, repo:"${repo}") 阅读这个 Issue 并跟进：定位原因、给出修复方案；如需改动代码请直接实现并自测，最后说明如何验证（关闭 Issue 前先征求我确认）。`, toast: '跟进提示词已复制，粘贴到对话框即可' })))) : null);
    }

    // ---------------------------------------------------------------- Actions run detail
    function RunModal(props) {
      const repo = props.repo; const id = props.id; const onClose = props.onClose;
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      const [openJobs, setOpenJobs] = useState({});
      const [log, setLog] = useState({ loading: false, data: null, error: null });
      const logAc = useRef(null);
      useEffect(() => {
        const ac = new AbortController();
        setRes({ loading: true, data: null, error: null });
        setOpenJobs({}); setLog({ loading: false, data: null, error: null });
        api('run', { repo, id }, { signal: ac.signal }).then((data) => {
          if (ac.signal.aborted) return;
          setRes({ loading: false, data, error: null });
          const jobs = data.run.jobs || [];
          const failed = jobs.filter((j) => j.conclusion === 'failure');
          const first = failed[0] || jobs[0];
          if (first) setOpenJobs({ [first.id]: true });
        }).catch((err) => { if (err && err.name === 'AbortError') return; setRes({ loading: false, data: null, error: err }); });
        return () => { ac.abort(); if (logAc.current) logAc.current.abort(); };
      }, [repo, id, reload]);
      const data = res.data; const run = data && data.run;
      if (!run) {
        // Loading / error / malformed payload: no run metadata to render yet.
        return h(Modal, { titleNode: `运行 #${id}`, subtitle: `${repo} · run ${id}`, onClose, icon: 'play', width: 960, height: '88vh' },
          res.loading ? h('div', { className: 'ghl-modal-loading' }, h(Skeleton, { lines: 8 })) : null,
          res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
          data ? h('div', { className: 'ghl-modal-pad' }, h(EmptyState, { icon: 'play', title: '未找到该运行', hint: '这个运行可能已被删除或过期。' })) : null);
      }
      const external = run && safeExternalUrl(run.url);
      const failedRun = run && ['failure', 'timed_out', 'startup_failure'].includes(String(run.conclusion || '').toLowerCase());
      const loadLog = () => {
        if (log.loading || log.data) return;
        if (logAc.current) logAc.current.abort();
        const ac = new AbortController(); logAc.current = ac;
        setLog({ loading: true, data: null, error: null });
        api('run-log', { repo, id }, { signal: ac.signal }).then((d) => { if (!ac.signal.aborted) setLog({ loading: false, data: d, error: null }); })
          .catch((err) => { if (err && err.name === 'AbortError') return; setLog({ loading: false, data: null, error: err }); });
      };
      const metaBar = h('div', { className: 'ghl-pr-meta' },
        h(StatePill, { meta: runMeta(run) }),
        h('span', { className: 'ghl-chip' }, run.event || 'event'),
        h('span', { className: 'ghl-meta-inline ghl-mono' }, h(Icon, { name: 'branch', size: 12 }), run.headBranch, '@', (run.headSha || '').slice(0, 7)),
        h('span', { className: 'ghl-meta-inline' }, h(Icon, { name: 'clock', size: 12 }), duration(run.startedAt || run.createdAt, run.updatedAt || new Date().toISOString())),
        run.attempt > 1 ? h('span', { className: 'ghl-chip' }, `第 ${run.attempt} 次尝试`) : null,
        h('span', { className: 'ghl-muted' }, fmtDateTime(run.createdAt)));
      const jobNodes = (run.jobs || []).map((job) => {
        const jm = job.status !== 'completed' ? { label: job.status === 'in_progress' ? '运行中' : job.status, cls: 'is-pending', icon: 'clock', spin: true } : runMeta({ status: 'completed', conclusion: job.conclusion });
        const open = !!openJobs[job.id];
        const stepsNode = open ? h('div', { className: 'ghl-job-steps' }, (job.steps || []).length ? job.steps.map((s) => {
          const sm = s.status !== 'completed' ? { label: s.status === 'in_progress' ? '运行中' : s.status, cls: 'is-pending', icon: 'clock', spin: true } : runMeta({ status: 'completed', conclusion: s.conclusion });
          return h('div', { key: s.number, className: cx('ghl-step', sm.cls === 'is-failure' && 'is-failure') },
            h(StatusGlyph, { meta: sm, size: 13 }),
            h('span', { className: 'ghl-step-num' }, s.number),
            h('span', { className: 'ghl-step-name' }, s.name),
            h('span', { className: 'ghl-step-time ghl-muted' }, s.startedAt ? duration(s.startedAt, s.completedAt || new Date().toISOString()) : ''),
            h('span', { className: 'ghl-step-state ' + sm.cls }, sm.label));
        }) : h('div', { className: 'ghl-muted ghl-pad-y' }, '这个 job 没有步骤信息。')) : null;
        return h('div', { key: job.id, className: cx('ghl-job', open && 'is-open') },
          h('button', { type: 'button', className: 'ghl-job-head', 'aria-expanded': open, onClick: () => setOpenJobs((o) => Object.assign({}, o, { [job.id]: !open })) },
            h(Chevron, { open }), h(StatusGlyph, { meta: jm, size: 15 }), h('span', { className: 'ghl-job-name' }, job.name),
            h('span', { className: 'ghl-job-time ghl-muted' }, duration(job.startedAt, job.completedAt || new Date().toISOString())),
            h('span', { className: 'ghl-job-state ' + jm.cls }, jm.label)),
          stepsNode);
      });
      const jobsNode = h('div', { className: 'ghl-run-jobs' }, jobNodes.length ? jobNodes : h(EmptyState, { icon: 'play', title: '没有 Job 信息', className: 'is-small' }));
      const logHead = h('div', { className: 'ghl-run-log-head' },
        h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'terminal', size: 14 }), '失败日志'),
        failedRun
          ? h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: loadLog, disabled: log.loading }, log.loading ? h(Spinner, { size: 12 }) : h(Icon, { name: 'download', size: 13 }), log.loading ? '提取中…' : log.data ? '已提取' : '提取失败日志')
          : h('span', { className: 'ghl-muted' }, '仅失败运行可提取失败日志'));
      const logBox = log.data ? h('div', { className: 'ghl-logbox' },
        h('div', { className: 'ghl-logbox-head' },
          h('span', null, `${log.data.lineCount || 0} 行日志 · ${log.data.reason === 'anchors' ? `命中 ${(log.data.blocks || []).length} 个失败片段` : '未命中锚点，回退到日志末尾'}`),
          log.data.truncated || log.data.sourceTruncated ? h('span', { className: 'ghl-warn-text' }, '已截断') : null,
          h(CopyButton, { text: log.data.text, title: '复制失败日志', label: '复制' })),
        h('pre', { className: 'ghl-logtext' }, log.data.text)) : null;
      const hint = failedRun && !log.data && !log.loading && !log.error ? h('p', { className: 'ghl-muted ghl-run-log-hint' }, '按需调用 gh run view --log-failed，并按失败锚点（FAIL / error / AssertionError / ##[error] 等）提取上下文片段，避免把整份日志带进对话。') : null;
      const logError = log.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: log.error, compact: true, onRetry: () => { setLog({ loading: false, data: null, error: null }); setTimeout(loadLog, 0); } })) : null;
      const logSection = h('section', { className: 'ghl-run-log' }, logHead, hint, log.loading ? h(Skeleton, { lines: 6 }) : null, logError, logBox,
        h('div', { className: 'ghl-agent-box' },
          h('div', { className: 'ghl-agent-box-title' }, h(Icon, { name: 'spark', size: 14 }), '交给 Agent 修复'),
          h('p', null, '让 Agent 读取失败日志、定位原因并修复，再重跑验证。'),
          h(CopyButton, { className: 'ghl-btn ghl-btn-sm', label: '复制修复提示词', text: `请用 github_run(action:"log_failed", run_id:${run.id}, repo:"${repo}") 读取失败日志，定位失败原因并修复；完成后说明修改内容与验证方式。`, toast: '修复提示词已复制，粘贴到对话框即可' })));
      const content = res.loading ? h('div', { className: 'ghl-modal-loading' }, h(Skeleton, { lines: 8 }))
        : res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) }))
          : data ? h('div', { className: 'ghl-run-content' }, metaBar, jobsNode, logSection) : null;
      return h(Modal, {
        titleNode: run ? h('div', { className: 'ghl-title-row' }, h(StatusGlyph, { meta: runMeta(run), size: 20 }), h('span', { className: 'ghl-title-text' }, run.displayTitle || run.name || `运行 #${id}`)) : `运行 #${id}`,
        subtitle: run ? `${repo} · ${run.workflowName} #${run.number} · ${run.headBranch} · ${run.event}` : `${repo} · run ${id}`,
        onClose, icon: 'play', width: 960, height: '90vh',
        headExtra: external ? h('a', { className: 'ghl-btn ghl-btn-ghost ghl-btn-sm ghl-head-link', href: external, target: '_blank', rel: 'noreferrer' }, 'GitHub', h(Icon, { name: 'external', size: 12 })) : null,
      }, content);
    }

    // ---------------------------------------------------------------- local commit detail
    function CommitModal(props) {
      const cwd = props.cwd; const relativePath = props.relativePath; const sha = props.sha; const onClose = props.onClose;
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      const [diffTarget, setDiffTarget] = useState(null);
      useEffect(() => {
        let alive = true;
        setRes({ loading: true, data: null, error: null });
        api('commit', { cwd, relativePath, sha }).then((data) => { if (alive) setRes({ loading: false, data, error: null }); })
          .catch((err) => { if (alive) setRes({ loading: false, data: null, error: err }); });
        return () => { alive = false; };
      }, [cwd, relativePath, sha, reload]);
      const data = res.data;
      return h(React.Fragment, null,
        h(Modal, {
          titleNode: data ? h('div', { className: 'ghl-title-row' }, h('span', { className: 'ghl-commit-badge' }, h(Icon, { name: 'commit', size: 16 })), h('span', { className: 'ghl-title-text' }, data.subject || data.shortSha)) : `提交 ${String(sha).slice(0, 7)}`,
          subtitle: data ? `${data.shortSha} · ${data.author} · ${fmtDateTime(data.date)}` : '', onClose, icon: 'commit', width: 960, height: '88vh', suspended: !!diffTarget,
        },
          res.loading ? h('div', { className: 'ghl-modal-loading' }, h(Skeleton, { lines: 6 })) : null,
          res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
          data ? h('div', { className: 'ghl-commit-content' },
            h('div', { className: 'ghl-commit-meta' },
              h(Avatar, { name: data.author, size: 26 }),
              h('div', null, h('div', { className: 'ghl-commit-author' }, h('strong', null, data.author), h('span', { className: 'ghl-muted' }, ' <' + data.email + '>')), h('div', { className: 'ghl-muted' }, fmtDateTime(data.date))),
              h('div', { className: 'ghl-commit-stats' }, h('span', { className: 'ghl-chip' }, `${data.files.length} 个文件`),
                h(CopyButton, { text: data.sha, title: '复制完整 SHA', label: data.shortSha }))),
            data.body ? h('div', { className: 'ghl-panel ghl-commit-msg' }, h(Markdown, { text: data.body })) : null,
            h('div', { className: 'ghl-section-label' }, h(Icon, { name: 'file', size: 13 }), '变更文件', h('span', { className: 'ghl-muted' }, '点击查看该文件在此提交中的 Diff')),
            h('div', { className: 'ghl-commit-files' }, data.files.map((f) => h('button', { key: f.path, type: 'button', className: 'ghl-commit-file', onClick: () => setDiffTarget(f.path) },
              h(Icon, { name: 'file', size: 13 }), h('span', { className: 'ghl-mono ghl-commit-file-path' }, f.path),
              h('span', { className: 'ghl-diffstat' }, h('span', { className: 'is-add' }, '+' + f.additions), h('span', { className: 'is-del' }, '−' + f.deletions)), h(Icon, { name: 'right', size: 12 })))),
            data.truncated ? h('div', { className: 'ghl-diff-note' }, h(Icon, { name: 'alert', size: 12 }), '这个提交的 Diff 较大，以下内容已截断。') : null,
            h('DiffView', { patch: data.patch, maxLines: 1800 })) : null),
        diffTarget ? h(FileDiffModal, { cwd, relativePath, path: diffTarget, sha, level: 2, onClose: () => setDiffTarget(null) }) : null);
    }

    // ---------------------------------------------------------------- working-tree file diff
    function FileDiffModal(props) {
      const cwd = props.cwd; const relativePath = props.relativePath; const filePath = props.path;
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      useEffect(() => {
        let alive = true;
        setRes({ loading: true, data: null, error: null });
        api('file-diff', { cwd, relativePath, path: filePath, sha: props.sha, staged: props.staged }).then((data) => { if (alive) setRes({ loading: false, data, error: null }); })
          .catch((err) => { if (alive) setRes({ loading: false, data: null, error: err }); });
        return () => { alive = false; };
      }, [cwd, relativePath, filePath, props.sha, props.staged, reload]);
      const data = res.data;
      const files = useMemo(() => parsePatch(data && data.patch ? data.patch : ''), [data]);
      const totalAdd = files.reduce((n, f) => n + f.additions, 0); const totalDel = files.reduce((n, f) => n + f.deletions, 0);
      return h(Modal, {
        titleNode: h('div', { className: 'ghl-title-row' }, h(Icon, { name: 'file', size: 18 }), h('span', { className: 'ghl-title-text ghl-mono ghl-diff-title' }, filePath)),
        subtitle: data ? (props.sha ? `提交 ${String(props.sha).slice(0, 7)} 中的文件 · ` : props.staged ? '已暂存 · ' : '工作区改动 · ') + `+${totalAdd} −${totalDel}` : '', onClose: props.onClose,
        width: 980, height: '88vh', level: props.level || 1, suspended: props.suspended,
      },
        res.loading ? h('div', { className: 'ghl-modal-loading' }, h(Skeleton, { lines: 10 })) : null,
        res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
        data ? h('div', { className: 'ghl-filediff-content' },
          h('div', { className: 'ghl-filediff-tools' },
            data.untracked ? h('span', { className: 'ghl-chip' }, '未跟踪的新文件') : data.staged ? h('span', { className: 'ghl-chip' }, '已暂存改动') : h('span', { className: 'ghl-chip' }, '工作区未暂存改动'),
            data.binary ? h('span', { className: 'ghl-chip' }, '二进制') : null,
            data.truncated ? h('span', { className: 'ghl-chip ghl-warn-text' }, '已截断') : null,
            h('span', { className: 'ghl-spacer' }),
            data.patch ? h(CopyButton, { text: data.patch, title: '复制 Patch', label: '复制 Patch', className: 'ghl-btn ghl-btn-ghost ghl-btn-sm' }) : null),
          data.binary ? h(EmptyState, { icon: 'file', title: '二进制文件', hint: '无法以文本形式展示这个文件的 Diff。' })
            : data.missing ? h(EmptyState, { icon: 'file', title: '文件已不可用', hint: '它可能已被删除或重命名，请刷新右栏后重试。' })
              : h(DiffView, { patch: data.patch, maxLines: 2600 })) : null);
    }
