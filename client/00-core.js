window.__ModuleLoader__.load({
  id: 'dsh-github-lite',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo, useCallback, useSyncExternalStore } = React;

    const PLUGIN_ID = 'dsh-github-lite';
    const CSS_ID = 'ghl-styles';
    const API = '/api/github-lite';
    const STYLES = __GHL_STYLES__;
    const VERSION = '1.0.1';

    // ================================================================ tiny utils
    const pad2 = (n) => String(n).padStart(2, '0');
    function parseDate(v) { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d : null; }
    function fmtDateTime(v) {
      const d = parseDate(v); if (!d) return '—';
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }
    function fmtClock(v) { const d = parseDate(v); return d ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}` : '—'; }
    function fmtTime(v) { const d = parseDate(v); return d ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}` : '—'; }
    function relTime(v) {
      const d = parseDate(v); if (!d) return '';
      const s = Math.round((Date.now() - d.getTime()) / 1000);
      if (s < 45) return '刚刚';
      if (s < 3600) return `${Math.max(1, Math.round(s / 60))} 分钟前`;
      if (s < 86400) return `${Math.round(s / 3600)} 小时前`;
      if (s < 86400 * 30) return `${Math.round(s / 86400)} 天前`;
      if (s < 86400 * 365) return `${Math.round(s / (86400 * 30))} 个月前`;
      return `${Math.round(s / (86400 * 365))} 年前`;
    }
    function ageText(ts) {
      if (!ts) return '未知';
      const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
      if (s < 60) return '刚刚';
      if (s < 3600) return `${Math.round(s / 60)} 分钟前`;
      if (s < 86400) return `${Math.round(s / 3600)} 小时前`;
      return `${Math.round(s / 86400)} 天前`;
    }
    function duration(a, b) {
      const s = Math.round(((parseDate(b) || new Date()).getTime() - (parseDate(a) || new Date()).getTime()) / 1000);
      if (!Number.isFinite(s) || s < 0) return '';
      if (s < 60) return `${s} 秒`;
      if (s < 3600) return `${Math.floor(s / 60)} 分 ${s % 60} 秒`;
      return `${Math.floor(s / 3600)} 小时 ${Math.floor((s % 3600) / 60)} 分`;
    }
    function humanSize(n) {
      if (!Number.isFinite(n)) return '';
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / 1024 / 1024).toFixed(1)} MB`;
    }
    function cx(...parts) { return parts.filter(Boolean).join(' '); }
    function initials(name) {
      const s = String(name || '?').replace(/^@/, '').trim();
      if (!s) return '?';
      const bits = s.split(/[\s._-]+/).filter(Boolean);
      return (bits.length > 1 ? bits[0][0] + bits[1][0] : s.slice(0, 2)).toUpperCase();
    }
    function safeExternalUrl(url) {
      try { const u = new URL(String(url), window.location.origin); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
    }
    function storageGet(key, fallback) {
      try { const raw = window.localStorage.getItem(key); return raw == null ? fallback : JSON.parse(raw); } catch { return fallback; }
    }
    function storageSet(key, value) {
      try { if (value === undefined || value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota / privacy mode */ }
    }

    class PanelError extends Error {
      constructor(message, code, hint, status) { super(message); this.name = 'PanelError'; this.code = code || 'error'; this.hint = hint || ''; this.status = status || 0; }
    }
    async function api(op, params, opts) {
      const options = opts || {};
      let res;
      try {
        res = await window.fetch(API, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', redirect: 'error',
          body: JSON.stringify(Object.assign({ op }, params || {})), signal: options.signal,
        });
      } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        throw new PanelError('无法连接 DSH，请检查连接后重试。', 'network', '', 0);
      }
      let text = '';
      try { text = await res.text(); } catch { /* ignore */ }
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
      if (!res.ok) {
        const e = json && json.error;
        const msg = res.status === 401 ? 'DSH 登录已失效，请重新连接。'
          : res.status === 403 ? '当前身份无权访问 GitHub 工作台（仅宿主所有者可用）。'
          : res.status === 503 ? 'DSH 认证服务暂不可用，请稍后重试。'
          : (e && e.message) || `请求失败（HTTP ${res.status}）`;
        throw new PanelError(msg, (e && e.code) || 'http-' + res.status, (e && e.hint) || '', res.status);
      }
      if (!json || json.ok !== true) {
        const e = json && json.error;
        throw new PanelError((e && e.message) || '请求失败', (e && e.code) || 'error', (e && e.hint) || '', res.status);
      }
      return json.data;
    }
    function errInfo(err) {
      if (!err) return null;
      return { code: err.code || 'error', message: err.message || String(err), hint: err.hint || '', status: err.status || 0 };
    }
    const AUTH_CODES = ['gh-missing', 'gh-auth', 'gh-scope', 'gh-network', 'gh-rate-limit', 'unauthorized', 'forbidden', 'unavailable'];
    function isAuthLike(err) { return !!(err && AUTH_CODES.includes(err.code)); }

    // ================================================================ global store: sync settings + toasts
    const SYNC_KEY = 'ghl:sync:v1';
    const DEFAULT_SYNC = { mode: 'swr', intervalMin: 15, refreshOnFocus: true };
    let syncSettings = Object.assign({}, DEFAULT_SYNC, storageGet(SYNC_KEY, {}));
    const syncListeners = new Set();
    function getSyncSettings() { return syncSettings; }
    function setSyncSettings(next) {
      syncSettings = Object.assign({}, DEFAULT_SYNC, next);
      storageSet(SYNC_KEY, syncSettings);
      syncListeners.forEach((fn) => { try { fn(syncSettings); } catch { /* ignore */ } });
    }
    function useSyncSettings() {
      const [s, setS] = useState(syncSettings);
      useEffect(() => { const fn = (v) => setS(v); syncListeners.add(fn); return () => { syncListeners.delete(fn); }; }, []);
      return s;
    }

    const toastListeners = new Set();
    let toastSeq = 0;
    const toastTimers = new Map();
    function pushToast(text, kind) {
      const t = { id: ++toastSeq, text: String(text), kind: kind || 'info' };
      toastListeners.forEach((fn) => { try { fn(t); } catch { /* ignore */ } });
      const timer = setTimeout(() => {
        toastTimers.delete(t.id);
        toastListeners.forEach((fn) => { try { fn(Object.assign({}, t, { remove: true })); } catch { /* ignore */ } });
      }, kind === 'error' ? 5200 : 3200);
      toastTimers.set(t.id, timer);
    }
    function Toasts() {
      const [items, setItems] = useState([]);
      useEffect(() => {
        const fn = (t) => setItems((list) => t.remove ? list.filter((x) => x.id !== t.id) : [...list.filter((x) => x.id !== t.id), t].slice(-4));
        toastListeners.add(fn);
        return () => { toastListeners.delete(fn); };
      }, []);
      return h('div', { className: 'ghl-toasts', role: 'region', 'aria-label': '通知' },
        items.map((t) => h('div', { key: t.id, className: 'ghl-toast ' + (t.kind === 'error' ? 'is-error' : t.kind === 'success' ? 'is-success' : ''), role: 'status' },
          h(Icon, { name: t.kind === 'error' ? 'alert' : t.kind === 'success' ? 'check' : 'info', size: 14 }),
          h('span', null, t.text))));
    }
    function copyText(text, okMsg) {
      const s = String(text == null ? '' : text);
      const done = () => pushToast(okMsg || '已复制到剪贴板', 'success');
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
          document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove();
          if (ok) done(); else pushToast('复制失败，请手动选择文本复制', 'error');
        } catch { pushToast('复制失败，请手动选择文本复制', 'error'); }
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(done, fallback);
      else fallback();
    }

    // ================================================================ cached resource hook (SWR)
    const SNAP_PREFIX = 'ghl:snap:v1:';
    function readSnap(cacheKey, enabled) {
      const snap = cacheKey ? storageGet(cacheKey, null) : null;
      if (snap && snap.data !== undefined) return { data: snap.data, error: null, loading: false, refreshing: false, syncedAt: snap.at || 0, fromCache: true, ready: enabled };
      return { data: null, error: null, loading: !!enabled, refreshing: false, syncedAt: 0, fromCache: false, ready: enabled };
    }
    function useResource(key, op, params, opts) {
      const o = opts || {};
      const enabled = o.enabled !== false;
      const ttl = o.ttl || 15000;
      const cacheKey = key ? SNAP_PREFIX + key : null;
      const paramsRef = useRef(params || {}); paramsRef.current = params || {};
      const [state, setState] = useState(() => readSnap(cacheKey, enabled));
      const seq = useRef(0);
      const fetchNow = useCallback(async (force) => {
        if (!enabled) return;
        const my = ++seq.current;
        setState((s) => Object.assign({}, s, { refreshing: true, loading: !s.data, error: null }));
        try {
          const query = Object.assign({}, paramsRef.current);
          if (force) query.force = true;
          const data = await api(op, query);
          if (seq.current !== my) return;
          const at = Date.now();
          setState({ data, error: null, loading: false, refreshing: false, syncedAt: at, fromCache: false, ready: true });
          if (cacheKey) storageSet(cacheKey, { data, at });
        } catch (err) {
          if (seq.current !== my) return;
          setState((s) => Object.assign({}, s, { loading: false, refreshing: false, error: err }));
        }
      }, [op, enabled, cacheKey]);
      const pkey = JSON.stringify(params || {});
      useEffect(() => {
        const init = readSnap(cacheKey, enabled);
        setState(init);
        if (!enabled) return undefined;
        // Stale-while-revalidate: paint the snapshot immediately, then always revalidate in the background.
        // Only "manual" mode skips the background refresh while the snapshot is still within its TTL.
        // This matters after recovering from a failed state (e.g. gh was not on the Host PATH): a page
        // refresh must not keep showing the cached "未连接" snapshot for up to TTL before re-asking the Host.
        const manualFresh = init.fromCache && Date.now() - init.syncedAt < ttl && getSyncSettings().mode === 'manual';
        if (!manualFresh) fetchNow(false);
        return () => { seq.current++; };
      }, [cacheKey, pkey, enabled]);
      return Object.assign({}, state, { refresh: useCallback((force) => { if (force === false) return fetchNow(false); return fetchNow(true); }, [fetchNow]) });
    }

    /** Auto refresh according to the user's sync policy: SWR (open/focus), scheduled polling, or manual only. */
    function useAutoRefresh(refresh, settings) {
      const mode = settings && settings.mode;
      const intervalMin = settings && Number(settings.intervalMin) || 15;
      const onFocus = !settings || settings.refreshOnFocus !== false;
      useEffect(() => {
        if (!mode || mode === 'manual') return undefined;
        if (mode === 'scheduled') {
          const id = setInterval(() => { if (!document.hidden) refresh(false); }, Math.max(5, intervalMin) * 60000);
          return () => clearInterval(id);
        }
        return undefined;
      }, [mode, intervalMin, refresh]);
      useEffect(() => {
        if (!onFocus || !mode || mode === 'manual') return undefined;
        const onVisible = () => {
          const last = lastFocusRefresh;
          if (document.hidden || Date.now() - last < 8000) return;
          lastFocusRefresh = Date.now();
          refresh(false);
        };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onVisible);
        return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', onVisible); };
      }, [onFocus, mode, refresh]);
    }
    let lastFocusRefresh = 0;

    // ================================================================ icons (original stroke glyphs + GitHub mark)
    const ICON_PATHS = {
      branch: [['path', 'M6 7.2v9.6'], ['circle', 6, 5, 2.2], ['circle', 6, 19, 2.2], ['circle', 18, 8, 2.2], ['path', 'M18 10.2v1.3a3 3 0 0 1-3 3H9a3 3 0 0 0-3 3']],
      commit: [['circle', 12, 12, 3.3], ['path', 'M3 12h5.7M15.3 12H21']],
      pr: [['circle', 6, 5, 2.2], ['circle', 6, 19, 2.2], ['circle', 18, 19, 2.2], ['path', 'M6 7.2v9.6'], ['path', 'M18 16.8V9a4 4 0 0 0-4-4h-2.3'], ['path', 'M13.7 2.8 11.5 5l2.2 2.2']],
      merge: [['circle', 6, 5, 2.2], ['circle', 6, 19, 2.2], ['circle', 18, 12, 2.2], ['path', 'M6 7.2v9.6'], ['path', 'M6 15c0-4 5-3 9.8-3']],
      issue: [['circle', 12, 12, 8.6], ['circle', 12, 12, 1.7]],
      check: [['path', 'M5 12.6l4.2 4.2L19 7']],
      x: [['path', 'M6 6l12 12M18 6L6 18']],
      alert: [['path', 'M12 3.6 21.2 19.8H2.8z'], ['path', 'M12 9.6v4.2'], ['circle', 12, 16.7, 0.9]],
      refresh: [['path', 'M20 11a8 8 0 0 0-14.3-4.2M4 5v4h4'], ['path', 'M4 13a8 8 0 0 0 14.3 4.2M20 19v-4h-4']],
      sliders: [['path', 'M4 7h9M18 7h2M4 17h1M10 17h10'], ['circle', 15.5, 7, 2.2], ['circle', 7.5, 17, 2.2]],
      book: [['path', 'M4 5.2A2.2 2.2 0 0 1 6.2 3H20v14H6.2A2.2 2.2 0 0 0 4 19.2z'], ['path', 'M4 19.2A2.2 2.2 0 0 0 6.2 21.4H20v-4.4']],
      folder: [['path', 'M3 6.6A1.6 1.6 0 0 1 4.6 5h4.8l2.1 2.5h8A1.5 1.5 0 0 1 21 9v9a1.6 1.6 0 0 1-1.6 1.6h-15A1.5 1.5 0 0 1 3 18z']],
      star: [['path', 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z']],
      lock: [['rect', 5, 10.5, 14, 9.6, 2], ['path', 'M8 10.5V8a4 4 0 0 1 8 0v2.5']],
      globe: [['circle', 12, 12, 8.6], ['path', 'M3.4 12h17.2M12 3.4c2.6 2.6 2.6 14.6 0 17.2M12 3.4c-2.6 2.6-2.6 14.6 0 17.2']],
      external: [['path', 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5']],
      down: [['path', 'M6 9l6 6 6-6']],
      right: [['path', 'M9 6l6 6-6 6']],
      search: [['circle', 11, 11, 6.8], ['path', 'M16 16l5 5']],
      copy: [['rect', 9, 9, 11, 11, 2], ['path', 'M5 15H4a1.1 1.1 0 0 1-1.1-1.1V4.1A1.1 1.1 0 0 1 4 3h9.9A1.1 1.1 0 0 1 15 4.1V5']],
      trash: [['path', 'M4 7h16M9 7V4.8h6V7M6.5 7l1 12.6h9l1-12.6M10 11v5M14 11v5']],
      download: [['path', 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14']],
      clock: [['circle', 12, 12, 8.6], ['path', 'M12 7.4V12l3.2 2.1']],
      flame: [['path', 'M12 3c1 3.4 4.6 4.8 4.6 9.2A4.6 4.6 0 0 1 12 17a4.6 4.6 0 0 1-4.6-4.8c0-1.9.8-3.2 1.8-4.4.3 1.5 1 2.3 1.9 2.7C11.2 8.3 11.3 5.4 12 3z'], ['path', 'M12 17c-1.3 0-2.3 1-2.3 2.2S10.5 21 12 21s2.3-.8 2.3-2.1S13.3 17 12 17z']],
      info: [['circle', 12, 12, 8.6], ['path', 'M12 11v5'], ['circle', 12, 7.8, 0.9]],
      file: [['path', 'M6 3h8l4 4v14H6z'], ['path', 'M14 3v4h4']],
      plus: [['path', 'M12 5v14M5 12h14']],
      minus: [['path', 'M5 12h14']],
      terminal: [['path', 'M4 6l5 5-5 5M12 17h8']],
      arrow: [['path', 'M5 12h14M13 6l6 6-6 6']],
      comment: [['path', 'M4 5.5h16v10H11l-4.5 3.6v-3.6H4z']],
      tag: [['path', 'M3.6 12.3V4.6a1 1 0 0 1 1-1h7.7l8.2 8.2-8.7 8.7z'], ['circle', 8, 8, 1.3]],
      users: [['circle', 9, 8, 3.2], ['path', 'M3.4 20c0-3.4 2.6-5.4 5.6-5.4s5.6 2 5.6 5.4'], ['path', 'M16 5.2a3 3 0 0 1 0 5.7M17.5 14.9c1.9.6 3.1 2.1 3.1 4.3']],
      filter: [['path', 'M4 6h16M7 12h10M10 18h4']],
      sort: [['path', 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3']],
      key: [['circle', 8, 15, 3.6], ['path', 'M10.6 12.4 19 4M15.5 7.5l2.7 2.7M18 5l2.2 2.2']],
      shield: [['path', 'M12 3.2 19 6v5.6c0 4.2-2.8 7.4-7 9.2-4.2-1.8-7-5-7-9.2V6z'], ['path', 'M9 12l2.2 2.2L15.2 10']],
      spark: [['path', 'M12 3l1.7 5.1L19 10l-5.3 1.9L12 17l-1.7-5.1L5 10l5.3-1.9z'], ['path', 'M18.5 16.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z']],
      eye: [['path', 'M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z'], ['circle', 12, 12, 2.8]],
      play: [['circle', 12, 12, 8.6], ['path', 'M10 8.4l5.4 3.6L10 15.6z']],
      mail: [['rect', 3.5, 5.5, 17, 13, 2], ['path', 'M4 7l8 6 8-6']],
      box: [['path', 'M4 8l8-4 8 4v8l-8 4-8-4z'], ['path', 'M4 8l8 4 8-4M12 12v8']],
    };
    function Icon(props) {
      const name = props.name || 'info';
      const size = props.size || 16;
      const cls = cx('ghl-icon', props.className);
      if (name === 'github') {
        return h('svg', { className: cls, width: size, height: size, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': 'true' },
          h('path', { d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z' }));
      }
      const spec = ICON_PATHS[name] || ICON_PATHS.info;
      return h('svg', { className: cls, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: props.strokeWidth || 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        spec.map((p, i) => p[0] === 'circle' ? h('circle', { key: i, cx: p[1], cy: p[2], r: p[3] })
          : p[0] === 'rect' ? h('rect', { key: i, x: p[1], y: p[2], width: p[3], height: p[4], rx: p[5] || 0 })
          : h('path', { key: i, d: p[1] })));
    }
