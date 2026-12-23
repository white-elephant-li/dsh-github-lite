
    // ================================================================ settings / help / audit dialogs
    function downloadText(filename, text, mime) {
      try {
        const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        return true;
      } catch { pushToast('导出失败：当前环境不支持下载', 'error'); return false; }
    }
    const DECISION_TEXT = { approved: '已批准', rejected: '已拒绝', cancelled: '已取消', unavailable: '无审核端' };
    const DECISION_CLS = { approved: 'is-open', rejected: 'is-failure', cancelled: 'is-closed', unavailable: 'is-pending' };

    function SettingsModal(props) {
      const onClose = props.onClose;
      const [section, setSection] = useState('sync');
      const sync = useSyncSettings();
      const [syncDraft, setSyncDraft] = useState(sync);
      const [cfgRes, setCfgRes] = useState({ loading: true, data: null, error: null });
      const [cfgDraft, setCfgDraft] = useState(null);
      const [saving, setSaving] = useState(false);
      const [saved, setSaved] = useState(false);
      useEffect(() => {
        let alive = true;
        api('config-get').then((data) => { if (!alive) return; setCfgRes({ loading: false, data, error: null }); setCfgDraft(Object.assign({}, data.config)); })
          .catch((err) => { if (alive) setCfgRes({ loading: false, data: null, error: err }); });
        return () => { alive = false; };
      }, []);
      useEffect(() => { setSyncDraft(sync); }, [sync]);
      const patchSync = (patch) => {
        const next = Object.assign({}, syncDraft, patch);
        setSyncDraft(next); setSyncSettings(next);
      };
      const cfg = cfgRes.data && cfgRes.data.config;
      const cfgDirty = !!(cfg && cfgDraft && Object.keys(cfgDraft).some((k) => cfgDraft[k] !== cfg[k]));
      const patchCfg = (patch) => setCfgDraft((d) => Object.assign({}, d || {}, patch));
      const saveCfg = async () => {
        if (!cfgDirty || saving) return;
        setSaving(true);
        const patch = {};
        for (const k of Object.keys(cfgDraft)) if (cfgDraft[k] !== cfg[k]) patch[k] = cfgDraft[k];
        try {
          await api('config-set', { patch });
          setSaving(false); setSaved(true);
          pushToast('设置已保存，插件正在重新加载…', 'success');
          setTimeout(() => { try { window.location.reload(); } catch { /* ignore */ } }, 1600);
        } catch (err) {
          setSaving(false); pushToast('保存失败：' + (err.message || err), 'error');
        }
      };
      const sections = [
        { id: 'sync', label: '数据同步', icon: 'refresh' },
        { id: 'guard', label: '审核与权限', icon: 'shield' },
        { id: 'audit', label: '操作记录', icon: 'book' },
        { id: 'cli', label: 'GitHub CLI', icon: 'terminal' },
        { id: 'about', label: '关于', icon: 'info' },
      ];
      const radio = (name, value, current, onChange, title, desc) => h('button', { key: value, type: 'button', role: 'radio', 'aria-checked': current === value, className: cx('ghl-radio-card', current === value && 'is-active'), onClick: () => onChange(value) },
        h('span', { className: 'ghl-radio-dot' }), h('span', { className: 'ghl-radio-text' }, h('span', { className: 'ghl-radio-title' }, title), h('span', { className: 'ghl-radio-desc' }, desc)));
      return h(Modal, { titleNode: h('div', { className: 'ghl-title-row' }, h(Icon, { name: 'sliders', size: 18 }), h('span', { className: 'ghl-title-text' }, '设置')), subtitle: '偏好即时生效（数据同步）；插件配置保存后会自动重新加载', onClose, width: 880, height: '86vh', bodyClass: 'ghl-settings-body' },
        h('div', { className: 'ghl-settings' },
          h('nav', { className: 'ghl-settings-nav', 'aria-label': '设置分区' }, sections.map((s) => h('button', { key: s.id, type: 'button', className: cx('ghl-settings-navbtn', section === s.id && 'is-active'), onClick: () => setSection(s.id) }, h(Icon, { name: s.icon, size: 14 }), s.label))),
          h('div', { className: 'ghl-settings-main' },
            section === 'sync' ? h('div', { className: 'ghl-settings-section' },
              h('div', { className: 'ghl-settings-h' }, '数据同步'), h('p', { className: 'ghl-settings-lead' }, '决定面板如何刷新 GitHub 数据。所有模式都会先显示本地快照（秒开），再按需请求最新数据；本地 Git 信息始终来自工作区。'),
              h('div', { className: 'ghl-radio-group', role: 'radiogroup', 'aria-label': '同步策略' },
                radio('sync', 'swr', syncDraft.mode, (v) => patchSync({ mode: v }), '实时快照（推荐）', '打开或回到窗口时显示快照并在后台刷新，过期快照自动对齐。'),
                radio('sync', 'scheduled', syncDraft.mode, (v) => patchSync({ mode: v }), '定时同步', '在实时快照基础上，按固定间隔在后台轮询；页面不可见时暂停。'),
                radio('sync', 'manual', syncDraft.mode, (v) => patchSync({ mode: v }), '仅手动', '只在你点击刷新时请求数据，最省流量。')),
              syncDraft.mode === 'scheduled' ? h('div', { className: 'ghl-inline-field' }, h('label', { htmlFor: 'ghl-interval' }, '轮询间隔'), h('select', { id: 'ghl-interval', className: 'ghl-select', value: String(syncDraft.intervalMin), onChange: (e) => patchSync({ intervalMin: Number(e.target.value) }) },
                [5, 10, 15, 30, 60].map((n) => h('option', { key: n, value: String(n) }, `每 ${n} 分钟`)))) : null,
              h('label', { className: 'ghl-checkline' }, h('input', { type: 'checkbox', checked: syncDraft.refreshOnFocus !== false, onChange: (e) => patchSync({ refreshOnFocus: e.target.checked }) }), h('span', null, '回到窗口时自动刷新（间隔不少于 8 秒）')),
              h('div', { className: 'ghl-note' }, h(Icon, { name: 'info', size: 13 }), '本地 Git 变化（切分支、提交、改文件）在窗口获得焦点或点击刷新时会重新读取，不依赖后台 .git 文件监听。')) : null,

            section === 'guard' ? h('div', { className: 'ghl-settings-section' },
              h('div', { className: 'ghl-settings-h' }, '写操作审核'), h('p', { className: 'ghl-settings-lead' }, 'Agent 通过本插件执行 GitHub 写操作时，优先请求 DSH 官方审批（approval）。审批端不可用时，高危动作还需要工具参数 confirm:true 才会执行。'),
              cfgRes.loading ? h(Skeleton, { lines: 4 }) : cfgRes.error ? h(ErrorBox, { error: cfgRes.error, compact: true }) : h(React.Fragment, null,
                h('div', { className: 'ghl-radio-group', role: 'radiogroup', 'aria-label': '审核策略' },
                  radio('approval', 'high', cfgDraft.approvalMode, (v) => patchCfg({ approvalMode: v }), '仅高危操作（默认）', '合并 / 撤销 PR、关闭 Issue、删除 Release / 标签 / Secret、强制检出等需要人工审核；普通写操作直接执行并记录。'),
                  radio('approval', 'all', cfgDraft.approvalMode, (v) => patchCfg({ approvalMode: v }), '所有写操作', '创建、编辑、评论、触发工作流等写入类动作也需要人工审核。'),
                  radio('approval', 'off', cfgDraft.approvalMode, (v) => patchCfg({ approvalMode: v }), '关闭审核', '不发起审批请求；高危动作仍受 confirm:true 保护（需用户明确确认）。')),
                h('label', { className: 'ghl-checkline ghl-checkline-card' },
                  h('input', { type: 'checkbox', checked: !!cfgDraft.readOnly, onChange: (e) => patchCfg({ readOnly: e.target.checked }) }),
                  h('span', null, h('strong', null, '只读模式'), h('span', { className: 'ghl-muted' }, '：隐藏写操作工具与 github_api，仅保留查询；面板本身对 GitHub 始终只读。'))),
                h('div', { className: 'ghl-note' }, h(Icon, { name: 'info', size: 13 }), '如果 DSH 当前审批策略是「从不询问」（如 danger-full-access），宿主不会弹出确认框，写操作会直接执行；此时请依赖只读模式或工具参数 confirm。'))) : null,

            section === 'audit' ? h('div', { className: 'ghl-settings-section' },
              h('div', { className: 'ghl-settings-h' }, '操作记录'), h('p', { className: 'ghl-settings-lead' }, '每次写工具调用完成后追加一条本地审计记录（JSONL），包含摘要、审核决定、结果与参数预览；不会记录 Secret 的值。'),
              cfgRes.loading ? h(Skeleton, { lines: 3 }) : cfgRes.error ? h(ErrorBox, { error: cfgRes.error, compact: true }) : h(React.Fragment, null,
                h('label', { className: 'ghl-checkline ghl-checkline-card' }, h('input', { type: 'checkbox', checked: cfgDraft.auditEnabled !== false, onChange: (e) => patchCfg({ auditEnabled: e.target.checked }) }), h('span', null, h('strong', null, '启用审计记录'), h('span', { className: 'ghl-muted' }, '：关闭后不再写入新记录，已有记录仍可查看。'))),
                h('div', { className: 'ghl-inline-field' }, h('label', { htmlFor: 'ghl-auditmb' }, '日志预算'), h('select', { id: 'ghl-auditmb', className: 'ghl-select', value: String(cfgDraft.auditMaxMB), onChange: (e) => patchCfg({ auditMaxMB: Number(e.target.value) }) }, [1, 2, 4, 8, 16].map((n) => h('option', { key: n, value: String(n) }, `${n} MB`)))),
                h('div', { className: 'ghl-note ghl-note-col' }, h('div', null, h(Icon, { name: 'book', size: 13 }), ' 日志文件：'), h('code', { className: 'ghl-mono ghl-break' }, cfgRes.data.auditFile)),
                h('p', { className: 'ghl-settings-lead' }, '超过预算时自动裁剪最旧的记录，只保留最近的约 75%；文件只保存在本机。'),
                h('button', { type: 'button', className: 'ghl-btn', onClick: () => { if (props.onOpenAudit) props.onOpenAudit(); } }, h(Icon, { name: 'book', size: 14 }), '打开操作记录'))) : null,

            section === 'cli' ? h('div', { className: 'ghl-settings-section' },
              h('div', { className: 'ghl-settings-h' }, 'GitHub CLI'), h('p', { className: 'ghl-settings-lead' }, '插件通过本机 gh 访问 GitHub，并直接复用 gh 的登录态；不保存任何 Token，也不会把凭据写入日志。'),
              cfgRes.loading ? h(Skeleton, { lines: 3 }) : cfgRes.error ? h(ErrorBox, { error: cfgRes.error, compact: true }) : h(React.Fragment, null,
                h('label', { className: 'ghl-field' }, h('span', { className: 'ghl-field-label' }, 'gh 可执行文件路径'), h('span', { className: 'ghl-field-hint' }, '默认 gh：先从 PATH 查找，找不到时会自动查找常见安装位置（如 C:\\Program Files\\GitHub CLI\\gh.exe、Homebrew）。也可以直接填写绝对路径。'), h('input', { className: 'ghl-input', type: 'text', value: cfgDraft.ghPath || '', spellCheck: false, autoComplete: 'off', onChange: (e) => patchCfg({ ghPath: e.target.value }) })),
                h('div', { className: 'ghl-note' }, h(Icon, { name: 'terminal', size: 13 }), ' 当前解析到：', cfgRes.data.ghResolved && cfgRes.data.ghSource !== 'none' ? h(React.Fragment, null, h('code', { className: 'ghl-mono ghl-break' }, String(cfgRes.data.ghResolved)), h('span', { className: 'ghl-muted' }, `（${cfgRes.data.ghSource === 'fallback' ? '自动发现' : cfgRes.data.ghSource === 'PATH' ? '来自 PATH' : '配置路径'}）`)) : h('span', { className: 'ghl-warn-text' }, '未找到 gh，请检查路径或安装 GitHub CLI。')),
                h('div', { className: 'ghl-note ghl-note-col' }, h('div', null, h(Icon, { name: 'terminal', size: 13 }), ' 首次使用：'), h('code', { className: 'ghl-mono' }, 'winget install --id GitHub.cli'), h('code', { className: 'ghl-mono' }, 'gh auth login'), h('div', { className: 'ghl-muted' }, '安装后无需重启 DSH：插件会自动查找常见安装位置；若仍未检测到，把 gh.exe 的绝对路径填到上面的输入框并保存。')),
                h('div', { className: 'ghl-note' }, h(Icon, { name: 'lock', size: 13 }), '面板与只读工具只读取 GitHub 数据；所有 GitHub 写操作只能由 Agent 工具发起，并遵循审核策略。'))) : null,

            section === 'about' ? h('div', { className: 'ghl-settings-section' },
              h('div', { className: 'ghl-settings-h' }, '关于 GitHub 轻量工作台'),
              h('div', { className: 'ghl-about-grid' },
                [['插件', 'dsh-github-lite'], ['版本', VERSION], ['运行时依赖', '零 npm 依赖'], ['数据来源', '本机 gh CLI 会话'], ['本地数据', '仅 localStorage 快照 + ~/.dsh 审计日志'], ['上游参考', 'dsh-github-flow（能力与体验对标）']].map(([k, v]) => h('div', { key: k, className: 'ghl-about-row' }, h('span', { className: 'ghl-muted' }, k), h('span', { className: 'ghl-about-val' }, v)))),
              h('p', { className: 'ghl-settings-lead' }, '界面只使用 DSH 主题变量（--dsw-alias-*），自动适配明暗主题。面板是只读的 GitHub 驾驶舱：查看 PR / Issue / Actions / 提交 / Diff，并把下一步交给 Agent 工具执行。')) : null)),
        h('div', { className: 'ghl-settings-foot' },
          h('div', { className: 'ghl-settings-foot-note' }, saved ? '已保存，正在重新加载…' : cfgDirty ? '有尚未保存的插件配置改动' : ''),
          h('button', { type: 'button', className: 'ghl-btn', onClick: onClose, disabled: saving }, '关闭'),
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-primary', onClick: saveCfg, disabled: !cfgDirty || saving }, saving ? h(Spinner, { size: 12 }) : null, saving ? '保存中…' : '保存插件配置')));
    }

    // ---------------------------------------------------------------- help
    const HELP_PROMPTS = [
      { title: '了解当前仓库', text: '请用 github_repo(action:"view") 和 github_pr(action:"list") 概览我当前工作区的仓库状态，并列出需要我关注的 PR 与 Issue。' },
      { title: '审查一个 PR', text: '请用 github_pr(action:"view", pr_number:131) 与 github_pr(action:"diff", pr_number:131) 审查这个 PR，按严重程度列出问题、缺失的测试与修改建议。' },
      { title: '排查失败的 Actions', text: '请用 github_run(action:"list", status:"failure") 找到失败的运行，再用 github_run(action:"log_failed", run_id:…) 提取失败日志，定位原因并修复。' },
      { title: '跟进一个 Issue', text: '请用 github_issue(action:"view", issue_number:12) 阅读这个 Issue，定位原因并实现修复；关闭 Issue 前先征求我确认。' },
      { title: '汇报今日待办', text: '请用 github_status(action:"view") 汇总指派给我的 Issue、等待我审查的 PR 和我创建的开放 PR，按优先级排序。' },
    ];
    const HELP_TOOLS = [
      ['github_pr', 'list · view · diff · checks · create · edit · comment · review · merge · ready · revert · update_branch · checkout · status'],
      ['github_issue', 'list · view · create · edit · comment · close · reopen · develop'],
      ['github_run', 'list · view · log_failed · rerun · cancel · trigger · workflow_list · workflow_view'],
      ['github_repo', 'view · readme · read_file · read_dir · search_code · search_repos · search_issues · search_prs · list_local'],
      ['github_release', 'list · view · create · upload · download · delete'],
      ['github_label', 'list · create · edit · delete · clone'],
      ['github_secret', 'list · get · set · delete（kind: secret 或 variable）'],
      ['github_status', 'view（指派给我的 Issue、待审查 PR、开放的 PR）'],
      ['github_api', 'rest · graphql（任意 GitHub REST / GraphQL 端点，复用 gh 登录态）'],
      ['github_help', 'overview · mapping'],
    ];
    function HelpModal(props) {
      const onClose = props.onClose;
      const [tab, setTab] = useState('quick');
      const tabs = [['quick', '快速上手', 'spark'], ['prompts', 'Agent 提示词', 'comment'], ['tour', '界面导览', 'eye'], ['tools', '工具速查', 'terminal'], ['fix', '排错', 'alert']];
      const promptCard = (p) => h('div', { key: p.title, className: 'ghl-prompt-card' },
        h('div', { className: 'ghl-prompt-head' }, h('strong', null, p.title), h(CopyButton, { label: '复制', text: p.text, toast: '提示词已复制，粘贴到对话框即可' })),
        h('p', { className: 'ghl-prompt-text' }, p.text));

      const quick = h('div', { className: 'ghl-help-section' },
        h('h3', null, '三步开始'),
        h('ol', { className: 'ghl-steps' },
          h('li', null, h('strong', null, '准备 gh'), h('p', null, '安装 GitHub CLI 并执行 ', h('code', { className: 'ghl-mono' }, 'gh auth login'), '。插件直接复用 gh 的登录态，不另存 Token。')),
          h('li', null, h('strong', null, '打开工作台'), h('p', null, '点击左侧栏的 ', h(Icon, { name: 'github', size: 13 }), ' GitHub 图标查看账号全景；在对话右栏的会话侧边栏中选择「GitHub」查看当前工作区的仓库。')),
          h('li', null, h('strong', null, '让 Agent 动手'), h('p', null, '在对话框里用自然语言提出需求，Agent 会调用 github_pr / github_issue / github_run 等工具。写操作会按你的审核策略请求确认，并记录在「操作记录」。'))),
        h('div', { className: 'ghl-note' }, h(Icon, { name: 'info', size: 13 }), '左侧 GitHub 工作台是只读驾驶舱：它展示数据、Diff、日志与下一步提示词，但不直接代替 Agent 写 GitHub。'),
        h('div', { className: 'ghl-help-cards' },
          h('div', { className: 'ghl-help-card' }, h(Icon, { name: 'branch', size: 16 }), h('strong', null, '本地 Git 就在右栏'), h('p', null, '切换本地分支、查看未提交改动、点击文件看 Diff、回看最近提交；工作区不干净时会拦截分支切换。')),
          h('div', { className: 'ghl-help-card' }, h(Icon, { name: 'terminal', size: 16 }), h('strong', null, '失败日志按需提取'), h('p', null, '只有点击「提取失败日志」才会读取 gh run view --log-failed，并按失败锚点裁剪上下文；没有锚点时回退到日志末尾。')),
          h('div', { className: 'ghl-help-card' }, h(Icon, { name: 'shield', size: 16 }), h('strong', null, '双保险的写操作'), h('p', null, 'DSH 官方审批可用时请求人工确认；不可用时，高危动作仍需要 confirm:true 才会执行。'))));

      const prompts = h('div', { className: 'ghl-help-section' },
        h('p', { className: 'ghl-muted' }, '复制提示词并粘贴到对话框。Agent 会自动调用对应工具；写入前请核对它在审批卡片里的说明。'),
        HELP_PROMPTS.map(promptCard));

      const tour = h('div', { className: 'ghl-help-section' },
        h('h3', null, '左侧工作台'),
        h('ul', { className: 'ghl-bullets' },
          h('li', null, h('strong', null, '概览卡'), '：账号、最近仓库、本地工作区与待办一屏可见；刷新失败时保留上次快照并提示。'),
          h('li', null, h('strong', null, '工作区'), '：登记的工作区及其本地 Git 仓库；父目录下多个仓库会被有界扫描出来。'),
          h('li', null, h('strong', null, '仓库 / PR / Issue / 组织'), '：搜索、筛选、点击打开详情；组织的仓库可以逐层下钻。'),
          h('li', null, h('strong', null, '详情弹窗'), '：PR 含文件 Diff 与检查状态；Issue 含正文与评论；运行含 Jobs、步骤与失败日志。')),
        h('h3', null, '会话右栏'),
        h('ul', { className: 'ghl-bullets' },
          h('li', null, h('strong', null, 'Git'), '：分支切换、领先/落后、最近提交（先显示 15 条，可加载更多）。'),
          h('li', null, h('strong', null, '未提交'), '：文件状态列表，点击查看工作区 Diff（未跟踪文件显示为全新增）。'),
          h('li', null, h('strong', null, 'PR / Issues / Actions'), '：当前仓库的开放 PR、Issue 和最近运行，点击卡片看详情。')),
        h('h3', null, '键盘与快捷操作'),
        h('ul', { className: 'ghl-bullets' },
          h('li', null, h(Kbd, null, 'Esc'), ' 关闭最上层弹窗；点击遮罩空白区域也可关闭。'),
          h('li', null, '提示词卡片提供一键复制：复制后粘贴到对话框即可；「操作记录」支持筛选、删除、清空、导出 JSON / Markdown。')));

      const tools = h('div', { className: 'ghl-help-section' },
        h('p', { className: 'ghl-muted' }, '10 个工具共 50+ 个动作，主流程与参考插件一致；额外的领域（Discussions、Projects v2、Gists、Rulesets 等）通过 github_api 直接访问 GitHub REST / GraphQL。'),
        h('div', { className: 'ghl-table-wrap' }, h('table', { className: 'ghl-help-table' },
          h('thead', null, h('tr', null, h('th', null, '工具'), h('th', null, '动作'))),
          h('tbody', null, HELP_TOOLS.map(([name, acts]) => h('tr', { key: name }, h('td', null, h('code', { className: 'ghl-mono' }, name)), h('td', null, acts)))))),
        h('div', { className: 'ghl-note' }, h(Icon, { name: 'terminal', size: 13 }), ' 对话中输入 /gh status 可诊断 gh 安装与登录、当前工作区的仓库与待办概览；/gh help 查看子命令。'));

      const faqs = [
        ['提示未检测到 gh', '确认 GitHub CLI 已安装并已执行 gh auth login。插件会自动查找常见安装位置；若仍提示未检测到，到「设置 → GitHub CLI」填 gh.exe 的绝对路径并保存。'],
        ['提示尚未登录 / 缺少权限', '在终端执行 gh auth login，或按面板给出的 gh auth refresh 命令补齐权限后点击重试。'],
        ['仓库数据为空但本地仓库正常', '只有 origin 指向 github.com 的仓库才会关联云端数据；确认 git remote -v，或在工具调用中显式传 repo="owner/name"。'],
        ['工作区有很多仓库，右栏没自动选中', '在右栏顶部的仓库下拉里选择；选择会按会话记住。'],
        ['切换分支被拒绝', '工作区有未提交改动。请先提交或暂存（git stash），再切换；或让 Agent 在确认后强制检出（高危）。'],
        ['刷新后仍是旧数据', '检查右上角的新鲜度胶囊与错误提示；「设置 → 数据同步」里可改为定时同步或手动刷新。'],
        ['设置保存后界面没变化', '保存会触发插件重新加载并自动刷新页面；若未刷新，请手动刷新一次。'],
      ];
      const faqNodes = faqs.map(([q, a]) => h('div', { key: q, className: 'ghl-faq' },
        h('div', { className: 'ghl-faq-q' }, h(Icon, { name: 'alert', size: 13 }), q), h('p', null, a)));
      const fix = h('div', { className: 'ghl-help-section' }, faqNodes);

      let pane = quick;
      if (tab === 'prompts') pane = prompts;
      else if (tab === 'tour') pane = tour;
      else if (tab === 'tools') pane = tools;
      else if (tab === 'fix') pane = fix;

      return h(Modal, { titleNode: h('div', { className: 'ghl-title-row' }, h(Icon, { name: 'book', size: 18 }), h('span', { className: 'ghl-title-text' }, '使用指南')), subtitle: 'GitHub 轻量工作台 · 查看在面板，写入交给 Agent', onClose, width: 900, height: '88vh' },
        h('div', { className: 'ghl-tabs ghl-help-tabs', role: 'tablist' }, tabs.map(([id, label, icon]) => h('button', { key: id, type: 'button', role: 'tab', 'aria-selected': tab === id, className: cx('ghl-tab', tab === id && 'is-active'), onClick: () => setTab(id) }, h(Icon, { name: icon, size: 13 }), label))),
        h('div', { className: 'ghl-help-content' }, pane));
    }

    // ---------------------------------------------------------------- audit log
    function AuditModal(props) {
      const onClose = props.onClose;
      const workspace = props.workspace || null; const cwd = props.cwd || null;
      const [scope, setScope] = useState('all'); // all | workspace
      const [filter, setFilter] = useState('all'); // all | high
      const [res, setRes] = useState({ loading: true, data: null, error: null });
      const [reload, setReload] = useState(0);
      const [selected, setSelected] = useState({});
      const [expanded, setExpanded] = useState({});
      const [confirming, setConfirming] = useState(null); // 'clear' | 'delete' | null
      const [busy, setBusy] = useState(false);
      useEffect(() => {
        let alive = true;
        setRes({ loading: true, data: null, error: null }); setSelected({});
        const params = scope === 'workspace' && workspace ? { workspace, cwd } : {};
        api('audit', params).then((data) => { if (alive) setRes({ loading: false, data, error: null }); })
          .catch((err) => { if (alive) setRes({ loading: false, data: null, error: err }); });
        return () => { alive = false; };
      }, [scope, workspace, cwd, reload]);
      const data = res.data;
      const records = useMemo(() => {
        if (!data) return [];
        return filter === 'high' ? (data.records || []).filter((r) => r.risk === 'high') : (data.records || []);
      }, [data, filter]);
      const selectedIds = Object.keys(selected).filter((k) => selected[k]);
      const toggle = (id) => setSelected((s) => Object.assign({}, s, { [id]: !s[id] }));
      const doDelete = async (ids) => {
        if (!ids.length || busy) return;
        setBusy(true);
        try {
          await api('audit-delete', { ids });
          pushToast(`已删除 ${ids.length} 条记录`, 'success');
          setConfirming(null); setBusy(false); setReload((x) => x + 1);
        } catch (err) { setBusy(false); pushToast('删除失败：' + (err.message || err), 'error'); }
      };
      const doClear = async () => {
        if (busy) return;
        setBusy(true);
        try {
          await api('audit-clear', scope === 'workspace' && workspace ? { scope: 'workspace', cwd } : {});
          pushToast('操作记录已清空', 'success');
          setConfirming(null); setBusy(false); setReload((x) => x + 1);
        } catch (err) { setBusy(false); pushToast('清空失败：' + (err.message || err), 'error'); }
      };
      const exportJson = () => { if (downloadText(`github-lite-audit-${Date.now()}.json`, JSON.stringify(records, null, 2), 'application/json')) pushToast(`已导出 ${records.length} 条记录（JSON）`, 'success'); };
      const exportMd = () => { if (downloadText(`github-lite-audit-${Date.now()}.md`, exportAuditMarkdown(records), 'text/markdown;charset=utf-8')) pushToast(`已导出 ${records.length} 条记录（Markdown）`, 'success'); };
      const rangeRecords = records;
      return h(Modal, { titleNode: h('div', { className: 'ghl-title-row' }, h(Icon, { name: 'book', size: 18 }), h('span', { className: 'ghl-title-text' }, '操作记录')), subtitle: '本地审计日志 · 仅记录 Agent 写工具调用，不包含只读操作', onClose, width: 980, height: '88vh' },
        h('div', { className: 'ghl-audit-toolbar' },
          workspace ? h('div', { className: 'ghl-audit-scope', role: 'tablist', 'aria-label': '范围' },
            h('button', { type: 'button', role: 'tab', 'aria-selected': scope === 'all', className: cx('ghl-seg-btn', scope === 'all' && 'is-active'), onClick: () => setScope('all') }, '全部工作区'),
            h('button', { type: 'button', role: 'tab', 'aria-selected': scope === 'workspace', className: cx('ghl-seg-btn', scope === 'workspace' && 'is-active'), onClick: () => setScope('workspace') }, '当前工作区')) : null,
          h('div', { className: 'ghl-audit-filter', role: 'tablist', 'aria-label': '筛选' },
            h('button', { type: 'button', role: 'tab', 'aria-selected': filter === 'all', className: cx('ghl-seg-btn', filter === 'all' && 'is-active'), onClick: () => setFilter('all') }, '全部'),
            h('button', { type: 'button', role: 'tab', 'aria-selected': filter === 'high', className: cx('ghl-seg-btn', filter === 'high' && 'is-active'), onClick: () => setFilter('high') }, '仅高危')),
          h('span', { className: 'ghl-spacer' }),
          selectedIds.length ? h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm ghl-btn-danger', disabled: busy, onClick: () => setConfirming('delete') }, h(Icon, { name: 'trash', size: 13 }), `删除所选（${selectedIds.length}）`) : null,
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: exportJson, disabled: !records.length, title: '导出当前筛选结果为 JSON' }, h(Icon, { name: 'download', size: 13 }), 'JSON'),
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: exportMd, disabled: !records.length, title: '导出当前筛选结果为 Markdown 表格' }, h(Icon, { name: 'download', size: 13 }), 'Markdown'),
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => setConfirming('clear'), disabled: !records.length || busy, title: scope === 'workspace' ? '清空当前工作区记录' : '清空全部记录' }, h(Icon, { name: 'trash', size: 13 }), '清空')),
        confirming ? h('div', { className: 'ghl-confirmbar', role: 'alertdialog', 'aria-label': confirming === 'clear' ? '确认清空' : '确认删除' },
          h(Icon, { name: 'alert', size: 15 }),
          h('span', { className: 'ghl-confirmbar-text' }, confirming === 'clear' ? (scope === 'workspace' ? '将清空当前工作区的全部操作记录，且无法恢复。' : '将清空全部工作区的操作记录，且无法恢复。') : `将删除选中的 ${selectedIds.length} 条记录，且无法恢复。`),
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: () => setConfirming(null), disabled: busy }, '取消'),
          h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm ghl-btn-danger', onClick: () => confirming === 'clear' ? doClear() : doDelete(selectedIds), disabled: busy }, busy ? '处理中…' : '确认删除')) : null,
        h('div', { className: 'ghl-audit-meta' }, data ? (data.enabled ? h('span', { className: 'ghl-chip' }, '记录中') : h('span', { className: 'ghl-chip ghl-warn-text' }, '记录已关闭（新调用不会写入）')) : null,
          data ? h('span', { className: 'ghl-muted' }, `当前显示 ${rangeRecords.length} / ${data.total} 条 · 预算 ${Math.round((data.maxBytes || 0) / 1024 / 1024)} MB`) : null,
          data && data.lastError ? h('span', { className: 'ghl-warn-text' }, data.lastError) : null),
        res.loading ? h('div', { className: 'ghl-audit-list' }, h(Skeleton, { lines: 6 })) : null,
        res.error ? h('div', { className: 'ghl-modal-pad' }, h(ErrorBox, { error: res.error, onRetry: () => setReload((x) => x + 1) })) : null,
        data && !records.length && !res.loading ? h(EmptyState, { icon: 'book', title: records.length ? '没有记录' : (filter === 'high' ? '没有高危操作记录' : '还没有操作记录'), hint: '当 Agent 通过本插件执行 GitHub 写操作（评论、创建 PR、合并、删除等）后，会在这里留下审计记录。' }) : null,
        data && records.length ? h('div', { className: 'ghl-audit-list' }, records.map((r) => {
          const open = !!expanded[r.id];
          return h('div', { key: r.id, className: cx('ghl-audit-row', selected[r.id] && 'is-selected') },
            h('div', { className: 'ghl-audit-row-main' },
              h('input', { type: 'checkbox', checked: !!selected[r.id], onChange: () => toggle(r.id), 'aria-label': '选择这条记录' }),
              h('div', { className: 'ghl-audit-row-content' },
                h('div', { className: 'ghl-audit-summary' }, r.summary || `${r.tool} ${r.action}`),
                h('div', { className: 'ghl-audit-sub' },
                  h('span', { title: fmtDateTime(r.ts) }, relTime(r.ts)), h('span', { className: 'ghl-muted' }, '·'), h('span', { className: 'ghl-mono' }, r.tool), h('span', { className: 'ghl-muted' }, '·'), h('span', null, r.repo || (r.workspace ? r.workspace.split(/[\\/]/).pop() : '—')),
                  h('span', { className: 'ghl-badge ' + (r.risk === 'high' ? 'is-high' : 'is-write') }, r.risk === 'high' ? '高危' : '写入'),
                  r.decision ? h('span', { className: 'ghl-badge ' + (DECISION_CLS[r.decision] || 'is-closed') }, '审核 · ' + (DECISION_TEXT[r.decision] || r.decision)) : h('span', { className: 'ghl-badge is-closed' }, '未请求审核'),
                  h('span', { className: 'ghl-badge ' + (r.outcome === 'ok' ? 'is-open' : 'is-failure') }, r.outcome === 'ok' ? '成功' : '失败'))),
              h('button', { type: 'button', className: 'ghl-iconbtn', onClick: () => setExpanded((e) => Object.assign({}, e, { [r.id]: !open })), 'aria-expanded': open, title: open ? '收起详情' : '展开参数与时间', 'aria-label': '展开详情' }, h(Chevron, { open }))),
            open ? h('div', { className: 'ghl-audit-detail' },
              h('div', { className: 'ghl-audit-detail-meta' }, h('span', null, '时间：' + fmtDateTime(r.ts)), h('span', null, '动作：' + r.tool + ' / ' + r.action), r.error ? h('span', { className: 'ghl-warn-text' }, '错误：' + r.error) : null),
              h('pre', { className: 'ghl-audit-args' }, r.args && r.args.value ? r.args.value : '(无参数)'),
              r.args && r.args.truncated ? h('div', { className: 'ghl-muted' }, '参数预览已截断') : null) : null);
        })) : null);
    }
    function exportAuditMarkdown(records) {
      const esc = (v) => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
      const lines = ['# GitHub 操作记录', '', `导出时间：${fmtDateTime(Date.now())} · 共 ${records.length} 条`, '', '| 时间 | 摘要 | 审核 | 结果 | 风险 | 仓库 |', '| --- | --- | --- | --- | --- | --- |'];
      for (const r of records) lines.push(`| ${fmtDateTime(r.ts)} | ${esc(r.summary)} | ${esc(r.decision ? DECISION_TEXT[r.decision] || r.decision : '—')} | ${r.outcome === 'ok' ? '成功' : '失败'} | ${r.risk === 'high' ? '高危' : '写入'} | ${esc(r.repo || '')} |`);
      return lines.join('\n') + '\n';
    }

    // ---------------------------------------------------------------- modal host
    function ModalHost(props) {
      const modal = props.modal; const setModal = props.setModal;
      if (!modal) return null;
      const close = () => setModal(null);
      if (modal.type === 'pr') return h(PrModal, { key: `pr:${modal.repo}#${modal.number}`, repo: modal.repo, number: modal.number, onClose: close });
      if (modal.type === 'issue') return h(IssueModal, { key: `issue:${modal.repo}#${modal.number}`, repo: modal.repo, number: modal.number, onClose: close });
      if (modal.type === 'run') return h(RunModal, { key: `run:${modal.repo}#${modal.id}`, repo: modal.repo, id: modal.id, onClose: close });
      if (modal.type === 'commit') return h(CommitModal, { key: `commit:${modal.sha}`, cwd: modal.cwd, relativePath: modal.relativePath, sha: modal.sha, onClose: close });
      if (modal.type === 'file-diff') return h(FileDiffModal, { key: `diff:${modal.path}`, cwd: modal.cwd, relativePath: modal.relativePath, path: modal.path, sha: modal.sha, staged: modal.staged, onClose: close });
      if (modal.type === 'settings') return h(SettingsModal, { onClose: close, onOpenAudit: () => setModal({ type: 'audit', workspace: modal.workspace, cwd: modal.cwd }) });
      if (modal.type === 'help') return h(HelpModal, { onClose: close });
      if (modal.type === 'audit') return h(AuditModal, { workspace: modal.workspace, cwd: modal.cwd, onClose: close });
      return null;
    }
