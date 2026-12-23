
    // ================================================================ shared UI primitives
    function Pill(props) {
      const Tag = props.as || (props.onClick ? 'button' : 'span');
      return h(Tag, {
        className: cx('ghl-pill', props.tone ? 'is-' + props.tone : '', props.active ? 'is-active' : '', props.onClick ? 'is-clickable' : '', props.className),
        onClick: props.onClick, title: props.title, type: Tag === 'button' ? 'button' : undefined, 'aria-pressed': props.onClick ? !!props.active : undefined,
      }, props.icon ? h(Icon, { name: props.icon, size: props.iconSize || 12 }) : null, props.children);
    }
    function Spinner(props) {
      return h('span', { className: cx('ghl-spinner', props.className), style: { width: props.size || 14, height: props.size || 14 }, role: 'progressbar', 'aria-label': props.label || '加载中' });
    }
    function Avatar(props) {
      const size = props.size || 22;
      return h('span', { className: 'ghl-avatar', style: { width: size, height: size, fontSize: Math.round(size * 0.42) }, title: props.name ? '@' + props.name : undefined, 'aria-hidden': 'true' }, initials(props.name));
    }
    function Freshness(props) {
      const p = props;
      if (p.refreshing) return h('span', { className: 'ghl-fresh is-syncing' }, h(Spinner, { size: 11 }), p.compact ? '同步中' : '后台同步中…');
      if (p.error && p.syncedAt) return h('span', { className: 'ghl-fresh is-error', title: errInfo(p.error)?.message || '' }, h(Icon, { name: 'alert', size: 12 }), p.compact ? '刷新失败' : '刷新失败，显示缓存');
      if (p.error) return h('span', { className: 'ghl-fresh is-error' }, h(Icon, { name: 'alert', size: 12 }), '未连接');
      if (!p.syncedAt) return h('span', { className: 'ghl-fresh' }, h(Icon, { name: 'clock', size: 12 }), '尚未同步');
      if (p.fromCache) return h('span', { className: 'ghl-fresh is-cached', title: '数据来自本地快照' }, h(Icon, { name: 'clock', size: 12 }), `本地快照 · ${ageText(p.syncedAt)}`);
      return h('span', { className: 'ghl-fresh is-fresh', title: '数据已同步' }, h(Icon, { name: 'check', size: 12 }), p.compact ? `已是最新` : `已是最新 · ${fmtClock(p.syncedAt)}`);
    }
    function EmptyState(props) {
      return h('div', { className: cx('ghl-empty', props.className) },
        props.icon ? h('span', { className: 'ghl-empty-icon' }, h(Icon, { name: props.icon, size: props.iconSize || 22 })) : null,
        h('div', { className: 'ghl-empty-title' }, props.title || '暂无内容'),
        props.hint ? h('p', { className: 'ghl-empty-hint' }, props.hint) : null,
        props.action ? h('div', { className: 'ghl-empty-action' }, props.action) : null);
    }
    function Skeleton(props) {
      const lines = props.lines || 3;
      return h('div', { className: cx('ghl-skeleton', props.className), 'aria-hidden': 'true' },
        Array.from({ length: lines }).map((_, i) => h('div', { key: i, className: 'ghl-skel-line', style: { width: `${[92, 78, 84, 60, 70][i % 5]}%`, height: props.lineHeight || 12 } })));
    }
    function SkeletonCards(props) {
      return h('div', { className: cx('ghl-skel-grid', props.className) }, Array.from({ length: props.count || 4 }).map((_, i) => h('div', { key: i, className: 'ghl-skel-card' }, h('div', { className: 'ghl-skel-line', style: { width: '38%', height: 10 } }), h('div', { className: 'ghl-skel-line', style: { width: '68%', height: 18 } }), h('div', { className: 'ghl-skel-line', style: { width: '52%', height: 10 } }))));
    }
    function CopyButton(props) {
      return h('button', { type: 'button', className: cx('ghl-btn ghl-btn-ghost ghl-copy', props.className), onClick: (e) => { e.stopPropagation(); copyText(props.text, props.toast); }, title: props.title || '复制', 'aria-label': props.title || '复制', disabled: props.disabled },
        h(Icon, { name: 'copy', size: props.iconSize || 13 }), props.label ? h('span', null, props.label) : null);
    }
    function Kbd(props) { return h('kbd', { className: 'ghl-kbd' }, props.children); }

    /** Error box that automatically becomes the GitHub CLI guide for gh-missing/gh-auth/gh-scope. */
    function ErrorBox(props) {
      const err = props.error;
      if (!err) return null;
      if (isAuthLike(err)) return h(AuthGuide, { error: err, onRetry: props.onRetry, compact: props.compact });
      const info = errInfo(err);
      return h('div', { className: cx('ghl-errorbox', props.compact ? 'is-compact' : ''), role: 'alert' },
        h('span', { className: 'ghl-errorbox-icon' }, h(Icon, { name: 'alert', size: 18 })),
        h('div', { className: 'ghl-errorbox-body' },
          h('div', { className: 'ghl-errorbox-title' }, props.title || '加载失败'),
          h('div', { className: 'ghl-errorbox-msg' }, info.message),
          info.hint ? h('div', { className: 'ghl-errorbox-hint' }, info.hint) : null,
          props.retryText || props.onRetry ? h('div', { className: 'ghl-errorbox-actions' }, props.onRetry ? h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: props.onRetry }, h(Icon, { name: 'refresh', size: 13 }), props.retryText || '重试') : null) : null));
    }

    function AuthGuide(props) {
      const info = errInfo(props.error) || {};
      const compact = props.compact;
      let title = info.message || 'GitHub 数据暂不可用';
      let desc = info.hint || '';
      let cmds = [];
      if (info.code === 'gh-missing') {
        title = '未检测到 GitHub CLI（gh）';
        desc = 'GitHub 工具与右栏的 PR/Issue/Actions 数据依赖本机 gh。安装并登录后点击重试；本地 Git 信息不受影响。';
        cmds = [{ label: 'Windows · winget', text: 'winget install --id GitHub.cli' }, { label: 'macOS · Homebrew', text: 'brew install gh' }, { label: '登录 GitHub', text: 'gh auth login' }];
      } else if (info.code === 'gh-auth') {
        title = 'GitHub CLI 尚未登录';
        desc = '在终端完成登录后点击重试，插件会直接复用 gh 的凭据，不会另存任何 Token。';
        cmds = [{ label: '登录 GitHub', text: 'gh auth login' }];
      } else if (info.code === 'gh-scope') {
        title = 'gh 登录缺少所需权限';
        desc = '执行下面的命令刷新授权，然后点击重试。';
        cmds = [{ label: '刷新权限', text: (info.hint || '').replace(/^.*执行:\s*/, '') || 'gh auth refresh -h github.com -s read:project' }];
      } else if (info.code === 'gh-network') {
        title = '无法连接 GitHub';
        desc = desc || '请检查网络或代理设置。当前本地 Git、提交历史与未提交改动仍可正常查看。';
      } else if (info.code === 'gh-rate-limit') {
        title = 'GitHub API 速率限制已触发';
        desc = desc || '请稍后重试，或执行 gh auth status 查看限额状态。';
      } else if (info.code === 'unauthorized' || info.code === 'forbidden' || info.code === 'unavailable' || props.error?.status) {
        title = info.message;
        desc = info.hint || '请刷新页面或重新连接 DSH。';
      }
      return h('div', { className: cx('ghl-guide', compact ? 'is-compact' : ''), role: 'alert' },
        h('div', { className: 'ghl-guide-icon' }, h(Icon, { name: info.code === 'gh-missing' ? 'terminal' : info.code === 'gh-auth' ? 'key' : info.code === 'gh-scope' ? 'shield' : 'globe', size: compact ? 16 : 20 })),
        h('div', { className: 'ghl-guide-body' },
          h('div', { className: 'ghl-guide-title' }, title),
          desc ? h('p', { className: 'ghl-guide-desc' }, desc) : null,
          cmds.length ? h('div', { className: 'ghl-guide-cmds' }, cmds.map((c, i) => h('div', { key: i, className: 'ghl-guide-cmd' },
            compact ? null : h('span', { className: 'ghl-guide-cmd-label' }, c.label),
            h('code', { className: 'ghl-mono' }, c.text),
            h(CopyButton, { text: c.text, title: '复制命令 ' + c.text })))) : null,
          info.code === 'gh-missing' && !compact ? h('p', { className: 'ghl-guide-note' }, '提示：插件会自动查找常见安装位置（Windows 的 C:\\Program Files\\GitHub CLI，macOS / Linux 的 Homebrew 等），无需为此重启 DSH；若仍未检测到，可在「设置 → GitHub CLI」填写 gh.exe 的绝对路径后重试。') : null,
          h('div', { className: 'ghl-guide-actions' },
            props.onRetry ? h('button', { type: 'button', className: 'ghl-btn ghl-btn-sm', onClick: props.onRetry }, h(Icon, { name: 'refresh', size: 13 }), '已处理，重试') : null,
            h('a', { className: 'ghl-btn ghl-btn-ghost ghl-btn-sm', href: 'https://cli.github.com', target: '_blank', rel: 'noreferrer' }, h(Icon, { name: 'external', size: 13 }), 'cli.github.com'))));
    }

    // ================================================================ modal + focus/escape/body-lock
    let modalOpenCount = 0;
    function Modal(props) {
      const ref = useRef(null);
      const prevFocus = useRef(null);
      const prevOverflow = useRef('');
      useEffect(() => {
        prevFocus.current = document.activeElement;
        modalOpenCount++;
        prevOverflow.current = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const t = setTimeout(() => { try { ref.current && ref.current.focus({ preventScroll: true }); } catch { /* ignore */ } }, 30);
        return () => {
          clearTimeout(t);
          modalOpenCount = Math.max(0, modalOpenCount - 1);
          if (modalOpenCount === 0) document.body.style.overflow = prevOverflow.current;
          try { prevFocus.current && prevFocus.current.focus && prevFocus.current.focus({ preventScroll: true }); } catch { /* ignore */ }
        };
      }, []);
      useEffect(() => {
        if (props.suspended) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (props.onClose) props.onClose(); } };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
      }, [props.suspended, props.onClose]);
      return h('div', { className: 'ghl-modal-backdrop', style: { zIndex: 1300 + (props.level || 1) * 20 }, onMouseDown: (e) => { if (e.target === e.currentTarget && props.onClose) props.onClose(); } },
        h('div', { ref, className: cx('ghl-modal', props.className), style: { width: `min(${props.width || 880}px, 96vw)`, height: props.height || '86vh' }, tabIndex: -1, role: 'dialog', 'aria-modal': 'true', 'aria-label': typeof props.title === 'string' ? props.title : '对话框' },
          h('div', { className: 'ghl-modal-head' },
            props.icon ? h('span', { className: 'ghl-modal-icon' }, h(Icon, { name: props.icon, size: 18 })) : null,
            h('div', { className: 'ghl-modal-headings' },
              h('div', { className: 'ghl-modal-title' }, props.titleNode || props.title || ''),
              props.subtitle ? h('div', { className: 'ghl-modal-subtitle' }, props.subtitle) : null),
            props.headExtra || null,
            h('button', { type: 'button', className: 'ghl-iconbtn', onClick: props.onClose, 'aria-label': '关闭', title: '关闭 (Esc)' }, h(Icon, { name: 'x', size: 18 }))),
          h('div', { className: cx('ghl-modal-body', props.bodyClass) }, props.children),
          props.footer ? h('div', { className: 'ghl-modal-foot' }, props.footer) : null));
    }

    // ================================================================ markdown (safe, React elements only)
    const IMAGE_HOSTS = ['user-images.githubusercontent.com', 'private-user-images.githubusercontent.com', 'user-attachments.githubusercontent.com', 'raw.githubusercontent.com', 'camo.githubusercontent.com', 'objects.githubusercontent.com', 'avatars.githubusercontent.com', 'github.githubassets.com', 'github.com', 'www.github.com'];
    function safeImageUrl(raw) {
      const u = safeExternalUrl(raw);
      if (!u) return null;
      try { const x = new URL(u); if (x.protocol !== 'https:') return null; if (!IMAGE_HOSTS.includes(x.hostname.toLowerCase())) return null; if (x.hostname === 'github.com' && !/^\/(user-attachments|assets|octocat)\//.test(x.pathname)) return null; return u; } catch { return null; }
    }
    function safeLinkUrl(raw) {
      const s = String(raw || '').trim().replace(/^<|>$/g, '');
      if (/^mailto:/i.test(s)) return s;
      if (/^www\./i.test(s)) return safeExternalUrl('https://' + s);
      return safeExternalUrl(s);
    }
    const INLINE_RE = /(`+)([\s\S]*?)\1|!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\[((?:[^\[\]]|\[[^\]]*\])*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*\n]+)\*|(https?:\/\/[^\s<>()]+)/g;
    function renderInline(text, keyPrefix) {
      const s = String(text == null ? '' : text);
      const out = [];
      let last = 0; let m; let k = 0; let parts = 0;
      const re = new RegExp(INLINE_RE.source, 'g');
      while ((m = re.exec(s))) {
        if (m.index > last) out.push(...splitNewlines(s.slice(last, m.index), keyPrefix + '-t' + (k++)));
        last = m.index + m[0].length;
        const key = keyPrefix + '-' + (k++);
        if (m[1] !== undefined) out.push(h('code', { key, className: 'ghl-md-code' }, m[2].replace(/^ | $/g, '')));
        else if (m[3] !== undefined) {
          const src = safeImageUrl(m[4]);
          if (src) out.push(h('img', { key, className: 'ghl-md-img', src, alt: m[3] || '', loading: 'lazy', referrerPolicy: 'no-referrer' }));
          else { const href = safeLinkUrl(m[4]); out.push(h(href ? 'a' : 'span', { key, className: 'ghl-md-link', href: href || undefined, target: href ? '_blank' : undefined, rel: href ? 'noreferrer' : undefined }, `[图片: ${m[3] || '外链'}]`)); }
        } else if (m[5] !== undefined) {
          const href = safeLinkUrl(m[6]);
          const children = renderInline(m[5], key + '-l');
          out.push(href ? h('a', { key, className: 'ghl-md-link', href, target: '_blank', rel: 'noreferrer' }, children) : h('span', { key, className: 'ghl-md-link is-dead', title: '不支持的外部协议' }, children));
        } else if (m[7] !== undefined) out.push(h('strong', { key }, renderInline(m[7], key + '-b')));
        else if (m[8] !== undefined) out.push(h('strong', { key }, renderInline(m[8], key + '-b')));
        else if (m[9] !== undefined) out.push(h('del', { key }, renderInline(m[9], key + '-d')));
        else if (m[10] !== undefined) out.push(h('em', { key }, renderInline(m[10], key + '-i')));
        else if (m[11] !== undefined) {
          const href = safeLinkUrl(m[11]);
          out.push(href ? h('a', { key, className: 'ghl-md-link', href, target: '_blank', rel: 'noreferrer' }, m[11]) : h('span', { key }, m[11]));
        }
        if (++parts > 900) break;
      }
      if (last < s.length) out.push(...splitNewlines(s.slice(last), keyPrefix + '-t' + (k++)));
      return out;
    }
    function splitNewlines(text, keyPrefix) {
      const bits = String(text).split('\n');
      const out = [];
      bits.forEach((bit, i) => { if (i > 0) out.push(h('br', { key: keyPrefix + '-br' + i })); if (bit) out.push(bit); });
      return out;
    }
    function parseMarkdownBlocks(text) {
      const lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
      const blocks = []; let i = 0; let guard = 0;
      while (i < lines.length && guard++ < 4000) {
        const line = lines[i];
        if (/^\s*```/.test(line)) {
          const lang = line.replace(/^\s*```/, '').trim(); const code = []; i++;
          while (i < lines.length && !/^\s*```/.test(lines[i])) { code.push(lines[i]); i++; }
          if (i < lines.length) i++;
          blocks.push({ type: 'code', lang, text: code.join('\n') }); continue;
        }
        if (/^\s*$/.test(line)) { i++; continue; }
        const hm = line.match(/^(#{1,6})\s+(.*)$/);
        if (hm) { blocks.push({ type: 'heading', level: Math.min(hm[1].length + 1, 6), text: hm[2].replace(/\s+#+\s*$/, '') }); i++; continue; }
        if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }
        if (/^\s*>/.test(line)) {
          const buf = [];
          while (i < lines.length && /^\s*>/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
          blocks.push({ type: 'quote', text: buf.join('\n') }); continue;
        }
        if (/^\s*[-*+]\s+\[[ xX]\]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*[-*+]\s+\[[ xX]\]\s+/.test(lines[i])) { const mm = lines[i].match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/); items.push({ checked: mm[1].toLowerCase() === 'x', text: mm[2] }); i++; }
          blocks.push({ type: 'tasklist', items }); continue;
        }
        if (/^\s*[-*+]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i++; }
          blocks.push({ type: 'ul', items }); continue;
        }
        if (/^\s*\d+[.)]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; }
          blocks.push({ type: 'ol', items }); continue;
        }
        if (/\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1]) && /\|/.test(lines[i + 1])) {
          const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
          const head = cells(line); i += 2; const rows = [];
          while (i < lines.length && /\|/.test(lines[i]) && lines[i].trim() !== '') { rows.push(cells(lines[i])); i++; }
          blocks.push({ type: 'table', head, rows }); continue;
        }
        const buf = [line]; i++;
        while (i < lines.length && lines[i].trim() !== '' && !/^\s*(```|#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/.test(lines[i])) { buf.push(lines[i]); i++; }
        blocks.push({ type: 'p', text: buf.join('\n') });
      }
      return blocks;
    }
    function renderMarkdownBlocks(blocks) {
      return blocks.map((b, bi) => {
        if (b.type === 'heading') return h('h' + b.level, { key: bi, className: 'ghl-md-h' }, renderInline(b.text, 'h' + bi));
        if (b.type === 'hr') return h('hr', { key: bi, className: 'ghl-md-hr' });
        if (b.type === 'code') return h('div', { key: bi, className: 'ghl-md-codeblock' }, b.lang ? h('span', { className: 'ghl-md-lang' }, b.lang) : null, h('pre', null, h('code', null, b.text)));
        if (b.type === 'quote') return h('blockquote', { key: bi, className: 'ghl-md-quote' }, h(Markdown, { text: b.text }));
        if (b.type === 'ul') return h('ul', { key: bi, className: 'ghl-md-list' }, b.items.map((it, ii) => h('li', { key: ii }, renderInline(it, `ul${bi}-${ii}`))));
        if (b.type === 'ol') return h('ol', { key: bi, className: 'ghl-md-list' }, b.items.map((it, ii) => h('li', { key: ii }, renderInline(it, `ol${bi}-${ii}`))));
        if (b.type === 'tasklist') return h('ul', { key: bi, className: 'ghl-md-list ghl-md-tasks' }, b.items.map((it, ii) => h('li', { key: ii, className: cx(it.checked && 'is-checked') }, h('span', { className: 'ghl-md-check', 'aria-hidden': 'true' }, it.checked ? '✓' : ''), h('span', null, renderInline(it.text, `tl${bi}-${ii}`)))));
        if (b.type === 'table') return h('div', { key: bi, className: 'ghl-md-tablewrap' }, h('table', { className: 'ghl-md-table' },
          h('thead', null, h('tr', null, b.head.map((c, ci) => h('th', { key: ci }, renderInline(c, `th${bi}-${ci}`))))),
          h('tbody', null, b.rows.map((row, ri) => h('tr', { key: ri }, b.head.map((_, ci) => h('td', { key: ci }, renderInline(row[ci] || '', `td${bi}-${ri}-${ci}`))))))));
        return h('p', { key: bi, className: 'ghl-md-p' }, renderInline(b.text, 'p' + bi));
      });
    }
    function Markdown(props) {
      const text = props.text == null ? '' : String(props.text);
      const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);
      if (!text.trim()) return h('div', { className: cx('ghl-md ghl-md-empty', props.className) }, props.emptyText || '（暂无内容）');
      return h('div', { className: cx('ghl-md', props.className) }, renderMarkdownBlocks(blocks));
    }
    /** Collapse long markdown bodies/comments behind an explicit expand button. */
    function Collapsible(props) {
      const text = props.text == null ? '' : String(props.text);
      const long = !props.disableClamp && (text.length > (props.limit || 1400) || text.split('\n').length > 18);
      const [open, setOpen] = useState(false);
      const maxH = props.maxHeight || 360;
      if (!long) return h(Markdown, { text, className: props.className, emptyText: props.emptyText });
      return h('div', { className: 'ghl-collapsible' },
        h('div', { className: cx('ghl-collapse-wrap', !open && 'is-collapsed'), style: open ? null : { maxHeight: maxH } },
          h(Markdown, { text, className: props.className, emptyText: props.emptyText }),
          !open ? h('div', { className: 'ghl-collapse-fade' }) : null),
        h('button', { type: 'button', className: 'ghl-linkbtn ghl-collapse-btn', onClick: () => setOpen(!open), 'aria-expanded': open }, open ? '收起' : `展开全文（共 ${text.length} 字）`, h(Icon, { name: open ? 'down' : 'right', size: 12 })));
    }

    // ================================================================ diff parsing + viewer
    function parsePatch(patch) {
      const files = []; const lines = String(patch || '').replace(/\r\n?/g, '\n').split('\n');
      let cur = null;
      const flush = () => { if (cur) files.push(cur); cur = null; };
      for (const line of lines) {
        if (line.startsWith('diff --git ')) {
          flush();
          const m = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
          cur = { oldPath: m ? m[1] : '', newPath: m ? m[2] : '', path: m ? m[2] : '', binary: false, hunks: [], additions: 0, deletions: 0, oldLine: 0, newLine: 0 };
          continue;
        }
        if (!cur) { if (!line.trim()) continue; cur = { oldPath: '', newPath: '', path: '', binary: false, hunks: [], additions: 0, deletions: 0, oldLine: 0, newLine: 0 }; }
        if (line.startsWith('@@')) {
          const m = line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/);
          const oldStart = Number(m ? m[1] : 1); const newStart = Number(m ? m[3] : 1);
          cur.hunks.push({ header: line, context: m && m[5] ? m[5].trim() : '', lines: [], oldStart, newStart });
          cur.oldLine = oldStart; cur.newLine = newStart; continue;
        }
        if (line.startsWith('--- ')) { cur.oldPath = line.slice(4).replace(/^a\//, ''); if (!cur.path || cur.path === cur.newPath) { /* keep */ } continue; }
        if (line.startsWith('+++ ')) { cur.newPath = line.slice(4).replace(/^b\//, ''); if (cur.newPath && cur.newPath !== '/dev/null') cur.path = cur.newPath; else if (cur.oldPath) cur.path = cur.oldPath; continue; }
        if (/^(index |new file mode|deleted file mode|old mode|new mode|similarity index|dissimilarity index|rename from|rename to|copy from|copy to)/.test(line)) continue;
        if (/^Binary files .* differ$/.test(line) || line === 'GIT binary patch') { cur.binary = true; continue; }
        const hunk = cur.hunks[cur.hunks.length - 1];
        if (!hunk) continue;
        if (line.startsWith('+')) { hunk.lines.push({ type: 'add', oldNo: null, newNo: cur.newLine++, text: line.slice(1) }); cur.additions++; }
        else if (line.startsWith('-')) { hunk.lines.push({ type: 'del', oldNo: cur.oldLine++, newNo: null, text: line.slice(1) }); cur.deletions++; }
        else if (line.startsWith(' ')) { hunk.lines.push({ type: 'ctx', oldNo: cur.oldLine++, newNo: cur.newLine++, text: line.slice(1) }); }
        else if (line.startsWith('\\')) { hunk.lines.push({ type: 'meta', text: line }); }
        else if (line !== '') { hunk.lines.push({ type: 'meta', text: line }); }
      }
      flush(); return files;
    }
    function DiffFile(props) {
      const file = props.file;
      const maxLines = props.maxLines || 2600;
      let count = 0; let clipped = false;
      return h('div', { className: 'ghl-difffile' },
        h('div', { className: 'ghl-difffile-head' },
          h(Icon, { name: 'file', size: 13 }),
          h('span', { className: 'ghl-difffile-path ghl-mono', title: file.path }, file.path),
          props.onOpen ? h('button', { type: 'button', className: 'ghl-linkbtn', onClick: props.onOpen }, '在 GitHub 查看', h(Icon, { name: 'external', size: 11 })) : null,
          h('span', { className: 'ghl-diffstat' }, h('span', { className: 'is-add' }, '+' + file.additions), h('span', { className: 'is-del' }, '−' + file.deletions))),
        file.binary ? h('div', { className: 'ghl-difffile-note' }, '二进制文件，无法展示文本 Diff。')
          : file.hunks.length === 0 ? h('div', { className: 'ghl-difffile-note' }, '没有可展示的文本 Diff（可能仅修改了文件模式或为空变更）。')
            : h('div', { className: 'ghl-diffbody', role: 'region', 'aria-label': file.path + ' diff' },
              file.hunks.map((hunk, hi) => {
                const rows = [];
                if (hunk.context) rows.push(h('div', { key: 'ctx', className: 'ghl-diff-hunk ghl-diff-hunk-title' }, h('span', null, hunk.context)));
                rows.push(h('div', { key: 'head', className: 'ghl-diff-hunk' }, h('span', { className: 'ghl-mono' }, hunk.header)));
                for (let li = 0; li < hunk.lines.length; li++) {
                  if (count >= maxLines) { clipped = true; break; }
                  count++;
                  const ln = hunk.lines[li];
                  rows.push(h('div', { key: li, className: 'ghl-diff-line is-' + ln.type },
                    h('span', { className: 'ghl-diff-no' }, ln.oldNo == null ? '' : ln.oldNo),
                    h('span', { className: 'ghl-diff-no' }, ln.newNo == null ? '' : ln.newNo),
                    h('span', { className: 'ghl-diff-sign' }, ln.type === 'add' ? '+' : ln.type === 'del' ? '−' : ln.type === 'meta' ? '\\' : ' '),
                    h('span', { className: 'ghl-diff-text' }, ln.text || ' ')));
                }
                return rows;
              }),
              clipped ? h('div', { className: 'ghl-difffile-note' }, `Diff 较大，仅显示前 ${maxLines} 行；完整内容请使用 GitHub 链接查看。`) : null));
    }
    function DiffView(props) {
      const files = useMemo(() => parsePatch(props.patch), [props.patch]);
      if (!String(props.patch || '').trim()) return h(EmptyState, { icon: 'file', title: '没有 Diff 内容', hint: props.emptyHint || '这个变更没有文本差异。', className: 'is-small' });
      return h('div', { className: cx('ghl-diffview', props.className) }, files.map((f, i) => h(DiffFile, { key: i, file: f, maxLines: props.maxLines })));
    }

    // ================================================================ status helpers
    function prMeta(pr) {
      if (pr.state === 'merged' || pr.mergedAt) return { label: '已合并', cls: 'is-merged', icon: 'merge' };
      if (String(pr.state).toLowerCase() === 'closed') return { label: '已关闭', cls: 'is-closed', icon: 'pr' };
      if (pr.isDraft) return { label: '草稿', cls: 'is-draft', icon: 'pr' };
      return { label: '开放', cls: 'is-open', icon: 'pr' };
    }
    function issueMeta(issue) {
      return String(issue.state).toLowerCase() === 'closed' ? { label: '已关闭', cls: 'is-closed', icon: 'issue' } : { label: '开放', cls: 'is-open', icon: 'issue' };
    }
    function runMeta(run) {
      const st = String(run.status || '').toLowerCase();
      if (st && st !== 'completed') return { label: st === 'in_progress' ? '运行中' : st === 'queued' ? '排队中' : st, cls: 'is-pending', icon: 'clock', spin: st === 'in_progress' || st === 'queued' };
      const c = String(run.conclusion || '').toLowerCase();
      if (c === 'success') return { label: '成功', cls: 'is-open', icon: 'check' };
      if (['failure', 'timed_out', 'startup_failure'].includes(c)) return { label: '失败', cls: 'is-failure', icon: 'x' };
      if (c === 'cancelled') return { label: '已取消', cls: 'is-closed', icon: 'x' };
      if (c === 'skipped') return { label: '已跳过', cls: 'is-closed', icon: 'minus' };
      if (c === 'neutral') return { label: '中性', cls: 'is-closed', icon: 'minus' };
      return { label: c || '未知', cls: 'is-closed', icon: 'clock' };
    }
    function checkMeta(c) {
      const s = String(c.state || '').toLowerCase();
      if (['success', 'passing', 'pass', 'neutral', 'skipped'].includes(s)) return { label: s === 'neutral' || s === 'skipped' ? '中性' : '通过', cls: 'is-open', icon: s === 'neutral' || s === 'skipped' ? 'minus' : 'check' };
      if (['pending', 'queued', 'in_progress', 'expected', 'waiting'].includes(s)) return { label: '进行中', cls: 'is-pending', icon: 'clock', spin: true };
      if (['failure', 'failing', 'fail', 'error', 'timed_out', 'cancelled', 'action_required', 'startup_failure'].includes(s)) return { label: s === 'cancelled' ? '已取消' : '失败', cls: 'is-failure', icon: 'x' };
      return { label: s || '未知', cls: 'is-closed', icon: 'clock' };
    }
    function rollupSummary(checks) {
      if (!Array.isArray(checks) || checks.length === 0) return { state: 'none', total: 0, pass: 0, fail: 0, pending: 0 };
      let pass = 0, fail = 0, pending = 0;
      for (const c of checks) { const m = checkMeta(c); if (m.cls === 'is-open') pass++; else if (m.cls === 'is-failure') fail++; else if (m.cls === 'is-pending') pending++; }
      return { state: fail ? 'failure' : pending ? 'pending' : pass ? 'success' : 'neutral', total: checks.length, pass, fail, pending };
    }
    function Chevron(props) { return h(Icon, { name: props.open ? 'down' : 'right', size: props.size || 13, className: 'ghl-chevron' }); }

    // ================================================================ segmented control
    function Segmented(props) {
      return h('div', { className: cx('ghl-segmented', props.className), role: 'tablist', 'aria-label': props.ariaLabel || '视图切换' },
        props.options.map((o) => h('button', {
          key: o.value, type: 'button', role: 'tab', 'aria-selected': props.value === o.value,
          className: cx('ghl-seg-btn', props.value === o.value && 'is-active'),
          onClick: () => props.onChange(o.value),
        }, o.icon ? h(Icon, { name: o.icon, size: o.iconSize || 13 }) : null, h('span', null, o.label), o.count != null ? h('span', { className: 'ghl-seg-count' }, o.count) : null)));
    }

    // ================================================================ branch selector
    function BranchMenu(props) {
      const [open, setOpen] = useState(false);
      const [q, setQ] = useState('');
      const wrap = useRef(null);
      useEffect(() => {
        if (!open) return undefined;
        const onDoc = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
        const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); } };
        document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
      }, [open]);
      useEffect(() => { if (!open) setQ(''); }, [open]);
      const s = q.trim().toLowerCase();
      const list = (props.branches || []).filter((b) => !s || b.name.toLowerCase().includes(s) || b.short.toLowerCase().includes(s));
      const locals = list.filter((b) => !b.remote);
      const remotes = list.filter((b) => b.remote);
      const localItems = locals.map((b) => h('button', {
        key: b.name, type: 'button', role: 'menuitem', className: cx('ghl-branch-item', b.current && 'is-current'), disabled: b.current || props.loading,
        onClick: () => { setOpen(false); props.onPick(b.name); },
      }, h('span', { className: 'ghl-branch-item-name' }, b.name), b.current ? h('span', { className: 'ghl-branch-current' }, '当前') : null, h('span', { className: 'ghl-branch-sha ghl-mono' }, b.sha)));
      const remoteItems = remotes.map((b) => h('button', {
        key: b.name, type: 'button', role: 'menuitem', className: 'ghl-branch-item', disabled: props.loading,
        onClick: () => { setOpen(false); props.onPick(b.name); },
      }, h('span', { className: 'ghl-branch-item-name' }, b.name), h('span', { className: 'ghl-branch-sha ghl-mono' }, b.sha)));
      const listNode = h('div', { className: 'ghl-branch-list' },
        locals.length ? h('div', { className: 'ghl-branch-group' }, '本地分支') : null,
        localItems,
        remotes.length ? h('div', { className: 'ghl-branch-group' }, '远程分支（切出本地跟踪分支）') : null,
        remoteItems,
        !list.length ? h('div', { className: 'ghl-branch-empty' }, '没有匹配的分支') : null);
      const menuNode = open ? h('div', { className: 'ghl-branch-menu', role: 'menu' },
        h('div', { className: 'ghl-branch-search' }, h(Icon, { name: 'search', size: 13 }), h('input', { autoFocus: true, value: q, placeholder: '筛选分支…', onChange: (e) => setQ(e.target.value), 'aria-label': '筛选分支' })),
        props.dirty > 0 ? h('div', { className: 'ghl-branch-warn' }, h(Icon, { name: 'alert', size: 12 }), `工作区有 ${props.dirty} 个未提交改动，切换会被拒绝`) : null,
        listNode) : null;
      return h('div', { className: 'ghl-branch', ref: wrap },
        h('button', { type: 'button', className: 'ghl-branch-btn', title: '切换本地分支', 'aria-haspopup': 'menu', 'aria-expanded': open, disabled: props.loading, onClick: () => setOpen((o) => !o) },
          props.loading ? h(Spinner, { size: 12 }) : h(Icon, { name: 'branch', size: 14 }),
          h('span', { className: 'ghl-branch-name' }, props.current || 'detached HEAD'),
          h(Icon, { name: 'down', size: 12 })),
        menuNode);
    }

    // ================================================================ small labelled field / switch primitives for settings
    function Switch(props) {
      return h('button', { type: 'button', role: 'switch', 'aria-checked': !!props.checked, className: cx('ghl-switch', props.checked && 'is-on'), onClick: () => props.onChange(!props.checked), disabled: props.disabled, title: props.title },
        h('span', { className: 'ghl-switch-knob' }));
    }
    function Field(props) {
      return h('label', { className: cx('ghl-field', props.className) },
        h('span', { className: 'ghl-field-label' }, props.label),
        props.hint ? h('span', { className: 'ghl-field-hint' }, props.hint) : null,
        props.children);
    }
