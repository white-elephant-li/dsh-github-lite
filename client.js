
/* ---- 00-core.js ---- */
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
    const STYLES = "/* dsh-github-lite — all colors derive from DSH theme tokens (--dsw-alias-*). */\n.ghl-dash, .ghl-side, .ghl-modal, .ghl-toasts {\n  --ghl-bg: var(--dsw-alias-bg-base);\n  --ghl-bg1: var(--dsw-alias-bg-layer-1);\n  --ghl-bg2: var(--dsw-alias-bg-layer-2);\n  --ghl-bd: var(--dsw-alias-border-l1);\n  --ghl-bd2: var(--dsw-alias-border-l2);\n  --ghl-fg: var(--dsw-alias-label-primary);\n  --ghl-fg2: var(--dsw-alias-label-secondary);\n  --ghl-brand: var(--dsw-alias-brand-primary);\n  --ghl-ok: var(--dsw-alias-state-success-primary);\n  --ghl-err: var(--dsw-alias-state-error-primary);\n  --ghl-warn: var(--dsw-alias-state-warn-primary);\n  --ghl-idle: var(--dsw-alias-state-idle-primary);\n  font-family: ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans SC\", sans-serif;\n  color: var(--ghl-fg);\n  font-size: 13px;\n  line-height: 1.55;\n  -webkit-font-smoothing: antialiased;\n}\n.ghl-dash *, .ghl-side *, .ghl-modal *, .ghl-toasts * { box-sizing: border-box; }\n.ghl-dash button, .ghl-side button, .ghl-modal button, .ghl-dash input, .ghl-side input, .ghl-modal input, .ghl-dash select, .ghl-side select, .ghl-modal select, .ghl-modal textarea { font: inherit; color: inherit; }\n.ghl-dash a, .ghl-side a, .ghl-modal a { color: var(--ghl-brand); text-decoration: none; }\n.ghl-dash a:hover, .ghl-side a:hover, .ghl-modal a:hover { text-decoration: underline; }\n.ghl-dash h1, .ghl-dash h2, .ghl-dash h3, .ghl-dash h4, .ghl-side h1, .ghl-side h2, .ghl-side h3, .ghl-modal h1, .ghl-modal h2, .ghl-modal h3, .ghl-modal h4 { margin: 0; font-weight: 650; }\n.ghl-dash p, .ghl-side p, .ghl-modal p { margin: 0; }\n.ghl-dash ::-webkit-scrollbar, .ghl-side ::-webkit-scrollbar, .ghl-modal ::-webkit-scrollbar { width: 9px; height: 9px; }\n.ghl-dash ::-webkit-scrollbar-thumb, .ghl-side ::-webkit-scrollbar-thumb, .ghl-modal ::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--ghl-fg2) 28%, transparent); border-radius: 8px; border: 2px solid transparent; background-clip: padding-box; }\n.ghl-dash ::-webkit-scrollbar-thumb:hover, .ghl-side ::-webkit-scrollbar-thumb:hover, .ghl-modal ::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--ghl-fg2) 45%, transparent); background-clip: padding-box; }\n.ghl-icon { flex: none; display: inline-block; vertical-align: -0.16em; }\n.ghl-mono { font-family: ui-monospace, \"SF Mono\", \"Cascadia Code\", \"JetBrains Mono\", Consolas, monospace; font-size: 0.94em; }\n.ghl-muted { color: var(--ghl-fg2); }\n.ghl-warn-text { color: var(--ghl-warn); }\n.ghl-spacer { flex: 1 1 auto; }\n.ghl-spin { animation: ghl-rotate 0.9s linear infinite; }\n.ghl-spinner { display: inline-block; flex: none; border-radius: 50%; border: 1.8px solid color-mix(in srgb, currentColor 25%, transparent); border-top-color: currentColor; animation: ghl-rotate 0.75s linear infinite; }\n@keyframes ghl-rotate { to { transform: rotate(360deg); } }\n@keyframes ghl-fade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }\n@keyframes ghl-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }\n\n/* ---------------- buttons / pills / badges */\n.ghl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); color: var(--ghl-fg); font-size: 12.5px; font-weight: 520; white-space: nowrap; cursor: pointer; text-decoration: none; transition: background .12s, border-color .12s, color .12s; }\n.ghl-btn:hover:not(:disabled) { background: var(--ghl-bg2); border-color: var(--ghl-bd2); text-decoration: none; }\n.ghl-btn:disabled { opacity: .48; cursor: default; }\n.ghl-btn:focus-visible, .ghl-iconbtn:focus-visible, .ghl-dashtab:focus-visible, .ghl-side-tab:focus-visible, .ghl-tab:focus-visible, .ghl-row:focus-visible, .ghl-side-row:focus-visible, .ghl-commit-row:focus-visible, .ghl-card:focus-visible, .ghl-pill:focus-visible { outline: 2px solid var(--ghl-brand); outline-offset: 1px; }\n.ghl-btn-primary { background: var(--ghl-brand); border-color: transparent; color: var(--ghl-bg); font-weight: 620; }\n.ghl-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--ghl-brand) 86%, var(--ghl-fg)); border-color: transparent; }\n.ghl-btn-danger { color: var(--ghl-err); border-color: color-mix(in srgb, var(--ghl-err) 36%, var(--ghl-bd)); }\n.ghl-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--ghl-err) 10%, transparent); border-color: var(--ghl-err); }\n.ghl-btn-ghost { background: transparent; border-color: transparent; color: var(--ghl-fg2); }\n.ghl-btn-ghost:hover:not(:disabled) { background: var(--ghl-bg2); color: var(--ghl-fg); }\n.ghl-btn-sm { height: 26px; padding: 0 8px; font-size: 12px; border-radius: 7px; gap: 4px; }\n.ghl-iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; border: 0; border-radius: 7px; background: transparent; color: var(--ghl-fg2); cursor: pointer; text-decoration: none; }\n.ghl-iconbtn:hover { background: var(--ghl-bg2); color: var(--ghl-fg); text-decoration: none; }\n.ghl-iconbtn:disabled { opacity: .4; cursor: default; }\n.ghl-linkbtn { display: inline-flex; align-items: center; gap: 3px; border: 0; background: transparent; padding: 0; color: var(--ghl-brand); font-size: 12px; cursor: pointer; }\n.ghl-linkbtn:hover { text-decoration: underline; }\n.ghl-pill { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 999px; border: 1px solid var(--ghl-bd); background: color-mix(in srgb, var(--ghl-fg2) 5%, transparent); color: var(--ghl-fg2); font-size: 11px; font-weight: 550; line-height: 1; white-space: nowrap; }\n.ghl-pill.is-brandish { color: var(--ghl-brand); border-color: color-mix(in srgb, var(--ghl-brand) 34%, transparent); background: color-mix(in srgb, var(--ghl-brand) 9%, transparent); }\nbutton.ghl-pill { cursor: pointer; }\n.ghl-plugin-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: .01em; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 12%, transparent); border: 1px solid color-mix(in srgb, var(--ghl-brand) 26%, transparent); }\n.ghl-chip { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 6px; background: var(--ghl-bg2); color: var(--ghl-fg2); font-size: 11px; line-height: 1; white-space: nowrap; }\n.ghl-badge { display: inline-flex; align-items: center; height: 19px; padding: 0 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600; line-height: 1; white-space: nowrap; border: 1px solid transparent; }\n.ghl-badge.is-open, .ghl-badge.is-approved { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 12%, transparent); border-color: color-mix(in srgb, var(--ghl-ok) 26%, transparent); }\n.ghl-badge.is-failure, .ghl-badge.is-high { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 11%, transparent); border-color: color-mix(in srgb, var(--ghl-err) 28%, transparent); }\n.ghl-badge.is-merged { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 12%, transparent); border-color: color-mix(in srgb, var(--ghl-brand) 28%, transparent); }\n.ghl-badge.is-pending { color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 12%, transparent); border-color: color-mix(in srgb, var(--ghl-warn) 28%, transparent); }\n.ghl-badge.is-closed { color: var(--ghl-fg2); background: color-mix(in srgb, var(--ghl-fg2) 9%, transparent); border-color: var(--ghl-bd); }\n.ghl-badge.is-write { color: var(--ghl-idle); background: color-mix(in srgb, var(--ghl-idle) 12%, transparent); border-color: color-mix(in srgb, var(--ghl-idle) 28%, transparent); }\n.ghl-badge.is-draft { color: var(--ghl-fg2); background: var(--ghl-bg2); border-color: var(--ghl-bd); }\n.ghl-badge.is-brandish { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 10%, transparent); border-color: color-mix(in srgb, var(--ghl-brand) 26%, transparent); }\n.ghl-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--ghl-fg2); flex: none; }\n.ghl-dot.is-warn { background: var(--ghl-warn); }\n.ghl-dot.is-ok { background: var(--ghl-ok); }\n.ghl-dot.is-brand { background: var(--ghl-brand); }\n.ghl-glyph, .ghl-statepill, .ghl-sync, .ghl-dirty, .ghl-clean, .ghl-avatar, .ghl-fresh { flex: none; }\n.ghl-glyph { display: inline-flex; width: 22px; height: 22px; align-items: center; justify-content: center; border-radius: 50%; }\n.ghl-glyph.is-open { color: var(--ghl-ok); }\n.ghl-glyph.is-merged { color: var(--ghl-brand); }\n.ghl-glyph.is-failure { color: var(--ghl-err); }\n.ghl-glyph.is-pending { color: var(--ghl-warn); }\n.ghl-glyph.is-closed, .ghl-glyph.is-draft { color: var(--ghl-fg2); }\n.ghl-statepill { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }\n.ghl-statepill.is-open { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 13%, transparent); }\n.ghl-statepill.is-merged { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 13%, transparent); }\n.ghl-statepill.is-failure { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 12%, transparent); }\n.ghl-statepill.is-pending { color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 13%, transparent); }\n.ghl-statepill.is-closed, .ghl-statepill.is-draft { color: var(--ghl-fg2); background: var(--ghl-bg2); }\n.ghl-avatar { display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; font-weight: 700; letter-spacing: .01em; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 13%, var(--ghl-bg1)); border: 1px solid color-mix(in srgb, var(--ghl-brand) 24%, transparent); flex: none; }\n.ghl-labelchip { display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 8px 0 6px; border-radius: 999px; background: color-mix(in srgb, var(--ghl-fg2) 7%, transparent); border: 1px solid var(--ghl-bd); font-size: 11px; color: var(--ghl-fg2); max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-labeldot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--ghl-fg2); }\n.ghl-kbd { display: inline-block; padding: 0 5px; border-radius: 4px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg2); font-family: ui-monospace, Consolas, monospace; font-size: 11px; line-height: 18px; }\n\n/* ---------------- generic state boxes */\n.ghl-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; padding: 44px 20px; color: var(--ghl-fg2); }\n.ghl-empty.is-small { padding: 24px 12px; }\n.ghl-empty-icon { display: inline-flex; width: 44px; height: 44px; align-items: center; justify-content: center; border-radius: 14px; background: var(--ghl-bg2); border: 1px solid var(--ghl-bd); margin-bottom: 2px; color: var(--ghl-fg2); }\n.ghl-empty.is-small .ghl-empty-icon { width: 36px; height: 36px; border-radius: 11px; }\n.ghl-empty-title { font-size: 14px; font-weight: 620; color: var(--ghl-fg); }\n.ghl-empty.is-small .ghl-empty-title { font-size: 13px; }\n.ghl-empty-hint { max-width: 420px; font-size: 12.5px; line-height: 1.65; color: var(--ghl-fg2); }\n.ghl-empty-action { margin-top: 4px; }\n.ghl-errorbox { display: flex; gap: 10px; padding: 14px 16px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--ghl-err) 34%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-err) 7%, var(--ghl-bg1)); }\n.ghl-errorbox.is-compact { padding: 9px 11px; border-radius: 9px; gap: 8px; }\n.ghl-errorbox-icon { color: var(--ghl-err); flex: none; margin-top: 1px; }\n.ghl-errorbox-body { min-width: 0; display: flex; flex-direction: column; gap: 3px; }\n.ghl-errorbox-title { font-weight: 650; }\n.ghl-errorbox-msg { font-size: 12.5px; color: var(--ghl-fg2); word-break: break-word; }\n.ghl-errorbox-hint { font-size: 12px; color: var(--ghl-fg2); }\n.ghl-errorbox-actions { margin-top: 5px; }\n.ghl-guide { display: flex; gap: 12px; padding: 16px 18px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--ghl-warn) 30%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-warn) 6%, var(--ghl-bg1)); }\n.ghl-guide.is-compact { padding: 10px 12px; gap: 9px; border-radius: 10px; }\n.ghl-guide-icon { flex: none; width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 13%, transparent); }\n.ghl-guide.is-compact .ghl-guide-icon { width: 26px; height: 26px; border-radius: 8px; }\n.ghl-guide-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 7px; }\n.ghl-guide-title { font-size: 13.5px; font-weight: 650; }\n.ghl-guide.is-compact .ghl-guide-title { font-size: 12.5px; }\n.ghl-guide-desc { font-size: 12.5px; line-height: 1.65; color: var(--ghl-fg2); }\n.ghl-guide-cmds { display: flex; flex-direction: column; gap: 6px; }\n.ghl-guide-cmd { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n.ghl-guide-cmd-label { font-size: 11px; color: var(--ghl-fg2); width: 112px; flex: none; }\n.ghl-guide-cmd code { padding: 4px 9px; border-radius: 6px; background: var(--ghl-bg2); border: 1px solid var(--ghl-bd); font-size: 12px; word-break: break-all; }\n.ghl-guide-note { font-size: 11.5px; color: var(--ghl-fg2); }\n.ghl-guide-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 2px; }\n.ghl-inline-banner, .ghl-side-banner { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding: 8px 12px; border-radius: 9px; font-size: 12px; color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 10%, transparent); border: 1px solid color-mix(in srgb, var(--ghl-warn) 24%, transparent); }\n.ghl-side-banner { padding: 6px 9px; font-size: 11.5px; }\n.ghl-side-banner .ghl-icon { flex: none; }\n.ghl-note { display: flex; align-items: flex-start; gap: 7px; padding: 9px 11px; border-radius: 9px; background: color-mix(in srgb, var(--ghl-brand) 7%, transparent); border: 1px solid color-mix(in srgb, var(--ghl-brand) 18%, transparent); font-size: 12px; line-height: 1.65; color: var(--ghl-fg2); }\n.ghl-note .ghl-icon { color: var(--ghl-brand); margin-top: 2px; flex: none; }\n.ghl-note-col { flex-direction: column; align-items: stretch; gap: 4px; }\n.ghl-note code { display: block; }\n.ghl-toasts { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 2400; display: flex; flex-direction: column; align-items: center; gap: 7px; pointer-events: none; }\n.ghl-toast { display: inline-flex; align-items: center; gap: 7px; max-width: min(520px, 86vw); padding: 8px 14px; border-radius: 10px; background: var(--ghl-bg1); color: var(--ghl-fg); border: 1px solid var(--ghl-bd2); box-shadow: 0 10px 30px color-mix(in srgb, var(--ghl-fg) 16%, transparent); font-size: 12.5px; animation: ghl-fade .18s ease-out; }\n.ghl-toast.is-success .ghl-icon { color: var(--ghl-ok); }\n.ghl-toast.is-error { border-color: color-mix(in srgb, var(--ghl-err) 40%, var(--ghl-bd)); }\n.ghl-toast.is-error .ghl-icon { color: var(--ghl-err); }\n.ghl-toast .ghl-icon { color: var(--ghl-brand); }\n\n/* ---------------- skeleton */\n.ghl-skeleton { display: flex; flex-direction: column; gap: 9px; }\n.ghl-skel-line { border-radius: 6px; background: linear-gradient(90deg, var(--ghl-bg2) 0%, color-mix(in srgb, var(--ghl-bg2) 55%, var(--ghl-bd)) 50%, var(--ghl-bg2) 100%); background-size: 200% 100%; animation: ghl-shimmer 1.3s linear infinite; }\n@keyframes ghl-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }\n.ghl-skel-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }\n.ghl-skel-card, .ghl-skel-panel { border-radius: 14px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); padding: 16px; display: flex; flex-direction: column; gap: 10px; }\n\n/* ---------------- dashboard */\n.ghl-dash { flex: 1 1 auto; min-width: 0; height: 100%; overflow: auto; background: var(--ghl-bg); }\n.ghl-dash-inner { max-width: 1240px; margin: 0 auto; padding: 24px 28px 36px; display: flex; flex-direction: column; gap: 16px; }\n.ghl-dash-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }\n.ghl-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }\n.ghl-brand-tile { width: 44px; height: 44px; flex: none; border-radius: 13px; display: inline-flex; align-items: center; justify-content: center; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 12%, var(--ghl-bg1)); border: 1px solid color-mix(in srgb, var(--ghl-brand) 26%, transparent); }\n.ghl-title { font-size: 21px; font-weight: 700; letter-spacing: -0.01em; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; line-height: 1.3; }\n.ghl-subtitle { font-size: 12.5px; color: var(--ghl-fg2); margin-top: 2px !important; }\n.ghl-head-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }\n.ghl-fresh { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border-radius: 999px; font-size: 11.5px; white-space: nowrap; color: var(--ghl-fg2); background: color-mix(in srgb, var(--ghl-fg2) 7%, transparent); border: 1px solid var(--ghl-bd); }\n.ghl-fresh.is-fresh { color: var(--ghl-ok); border-color: color-mix(in srgb, var(--ghl-ok) 28%, transparent); background: color-mix(in srgb, var(--ghl-ok) 8%, transparent); }\n.ghl-fresh.is-syncing { color: var(--ghl-brand); border-color: color-mix(in srgb, var(--ghl-brand) 28%, transparent); }\n.ghl-fresh.is-error { color: var(--ghl-err); border-color: color-mix(in srgb, var(--ghl-err) 30%, transparent); }\n.ghl-fresh.is-cached { color: var(--ghl-warn); border-color: color-mix(in srgb, var(--ghl-warn) 28%, transparent); }\n.ghl-dash-loading, .ghl-dash-error { display: flex; flex-direction: column; gap: 14px; }\n.ghl-dash-guide { display: flex; }\n\n.ghl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }\n.ghl-stat { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 14px 15px 12px; border-radius: 14px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); min-height: 118px; overflow: hidden; }\n.ghl-stat::after { content: \"\"; position: absolute; right: -28px; top: -34px; width: 110px; height: 110px; border-radius: 50%; background: color-mix(in srgb, var(--ghl-brand) 6%, transparent); pointer-events: none; }\n.ghl-stat-top { display: flex; align-items: center; gap: 7px; color: var(--ghl-fg2); }\n.ghl-stat-icon { width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); }\n.ghl-stat-icon.is-blue { color: var(--ghl-idle); background: color-mix(in srgb, var(--ghl-idle) 12%, transparent); }\n.ghl-stat-icon.is-violet { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); }\n.ghl-stat-icon.is-green { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 12%, transparent); }\n.ghl-stat-label { font-size: 12px; font-weight: 550; }\n.ghl-stat-value { font-size: 25px; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }\n.ghl-stat-unit { font-size: 12px; font-weight: 500; color: var(--ghl-fg2); letter-spacing: 0; }\n.ghl-stat-dim { font-size: 20px; color: var(--ghl-fg2); }\n.ghl-stat-sub { font-size: 11.5px; color: var(--ghl-fg2); line-height: 1.5; }\n.ghl-stat-account { display: flex; align-items: center; gap: 8px; min-width: 0; }\n.ghl-stat-login { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ghl-stat-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--ghl-ok); margin-top: 2px; }\n.ghl-stat-link { align-self: flex-start; margin-top: auto; padding: 0; border: 0; background: transparent; color: var(--ghl-brand); font-size: 11.5px; display: inline-flex; align-items: center; gap: 2px; cursor: pointer; }\n.ghl-stat-link:hover { text-decoration: underline; }\n\n.ghl-todo-strip { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 7px 10px; border-radius: 12px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-todo-title { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ghl-fg2); font-weight: 550; margin-right: 3px; }\n.ghl-todo-pill { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); font-size: 12px; cursor: pointer; }\n.ghl-todo-pill:hover { border-color: color-mix(in srgb, var(--ghl-brand) 40%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-brand) 6%, var(--ghl-bg)); }\n.ghl-todo-pill strong { font-weight: 700; font-variant-numeric: tabular-nums; }\n\n.ghl-tabsbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--ghl-bd); flex-wrap: wrap; }\n.ghl-dashtabs { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; }\n.ghl-dashtab { position: relative; display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px; border: 0; background: transparent; color: var(--ghl-fg2); font-size: 13px; font-weight: 550; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; white-space: nowrap; }\n.ghl-dashtab:hover { color: var(--ghl-fg); }\n.ghl-dashtab.is-active { color: var(--ghl-brand); border-bottom-color: var(--ghl-brand); font-weight: 650; }\n.ghl-dashtab-count, .ghl-tab-count, .ghl-side-tab-count { display: inline-flex; align-items: center; justify-content: center; min-width: 19px; height: 18px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--ghl-fg2) 11%, transparent); color: var(--ghl-fg2); font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.ghl-dashtab.is-active .ghl-dashtab-count, .ghl-tab.is-active .ghl-tab-count, .ghl-side-tab.is-active .ghl-side-tab-count { background: color-mix(in srgb, var(--ghl-brand) 14%, transparent); color: var(--ghl-brand); }\n.ghl-search { display: flex; align-items: center; gap: 6px; height: 32px; min-width: 210px; max-width: 320px; flex: 1 1 220px; padding: 0 9px; border-radius: 9px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); color: var(--ghl-fg2); margin-bottom: 6px; }\n.ghl-search:focus-within { border-color: color-mix(in srgb, var(--ghl-brand) 55%, var(--ghl-bd)); }\n.ghl-search input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--ghl-fg); font-size: 12.5px; height: 100%; }\n.ghl-search input::placeholder { color: color-mix(in srgb, var(--ghl-fg2) 76%, transparent); }\n.ghl-search-clear { border: 0; background: transparent; color: var(--ghl-fg2); cursor: pointer; display: inline-flex; padding: 2px; border-radius: 4px; }\n.ghl-search-clear:hover { background: var(--ghl-bg2); color: var(--ghl-fg); }\n.ghl-tabpane { display: flex; flex-direction: column; gap: 10px; min-height: 160px; animation: ghl-fade .16s ease-out; }\n.ghl-dash-foot { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding-top: 10px; border-top: 1px solid var(--ghl-bd); color: var(--ghl-fg2); font-size: 11.5px; }\n.ghl-dash-foot > span { display: inline-flex; align-items: center; gap: 4px; }\n.ghl-foot-sep { opacity: .5; }\n\n/* workspaces */\n.ghl-ws-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(430px, 1fr)); gap: 12px; }\n.ghl-ws-card { border-radius: 14px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; display: flex; flex-direction: column; }\n.ghl-ws-head { display: flex; align-items: flex-start; gap: 10px; padding: 13px 14px 11px; }\n.ghl-ws-icon { width: 32px; height: 32px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: var(--ghl-bg2); color: var(--ghl-fg2); }\n.ghl-ws-icon.is-git { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); }\n.ghl-ws-titles { flex: 1; min-width: 0; }\n.ghl-ws-title { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 14px; font-weight: 650; }\n.ghl-ws-path { font-size: 11px; color: var(--ghl-fg2); word-break: break-all; margin-top: 2px; line-height: 1.5; }\n.ghl-ws-self { margin: 0 10px 10px; padding: 10px 12px; border-radius: 10px; background: var(--ghl-bg2); border: 1px solid var(--ghl-bd); }\n.ghl-ws-self-main { display: flex; flex-direction: column; gap: 6px; }\n.ghl-ws-repo { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; word-break: break-all; }\n.ghl-ws-repo-big { font-size: 13.5px; }\n.ghl-ws-self-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.ghl-branchpill { display: inline-flex; align-items: center; gap: 4px; height: 21px; padding: 0 7px; border-radius: 6px; background: var(--ghl-bg1); border: 1px solid var(--ghl-bd); font-size: 11px; color: var(--ghl-fg); max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-sync { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; }\n.ghl-sync.is-synced { color: var(--ghl-ok); }\n.ghl-sync.is-ahead { color: var(--ghl-brand); gap: 6px; }\n.ghl-dirty, .ghl-clean { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; }\n.ghl-dirty { color: var(--ghl-warn); font-weight: 600; }\n.ghl-clean { color: var(--ghl-fg2); }\n.ghl-ws-children { display: flex; flex-direction: column; padding: 0 8px 8px; gap: 2px; }\n.ghl-ws-child { display: flex; align-items: flex-start; gap: 8px; padding: 8px 6px; border-radius: 9px; }\n.ghl-ws-child:hover { background: color-mix(in srgb, var(--ghl-bg2) 60%, transparent); }\n.ghl-ws-child-icon { color: var(--ghl-fg2); margin-top: 2px; flex: none; }\n.ghl-ws-child-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }\n.ghl-ws-child-line { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }\n.ghl-ws-child-name { font-size: 12.5px; font-weight: 600; }\n.ghl-ws-child-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.ghl-ws-rel { font-size: 11px; }\n.ghl-ws-none { display: flex; align-items: flex-start; gap: 9px; margin: 0 12px 12px; padding: 12px 13px; border-radius: 10px; border: 1px dashed var(--ghl-bd); color: var(--ghl-fg2); font-size: 12px; line-height: 1.6; }\n.ghl-ws-none > .ghl-icon { margin-top: 2px; }\n\n/* repos */\n.ghl-repo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }\n.ghl-repo-card { display: flex; flex-direction: column; gap: 6px; padding: 13px 14px; border-radius: 13px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); min-width: 0; }\n.ghl-repo-card:hover { border-color: color-mix(in srgb, var(--ghl-brand) 32%, var(--ghl-bd)); }\n.ghl-repo-head { display: flex; align-items: center; gap: 7px; min-width: 0; }\n.ghl-repo-icon { width: 26px; height: 26px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; background: var(--ghl-bg2); color: var(--ghl-fg2); }\n.ghl-repo-name { flex: 1; min-width: 0; font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-repo-linkbtn { text-align: left; border: 0; background: transparent; padding: 0; cursor: pointer; color: var(--ghl-brand); }\n.ghl-repo-linkbtn:hover { text-decoration: underline; }\n.ghl-repo-desc { font-size: 12px; color: var(--ghl-fg2); line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 38px; }\n.ghl-repo-foot { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 3px; font-size: 11.5px; }\n.ghl-repo-star { display: inline-flex; align-items: center; gap: 3px; color: var(--ghl-fg2); font-variant-numeric: tabular-nums; }\n.ghl-repo-updated { margin-left: auto; }\n\n/* rows (dashboard) */\n.ghl-list { display: flex; flex-direction: column; gap: 7px; }\n.ghl-list.is-flat { gap: 5px; }\n.ghl-row-wrap { position: relative; display: flex; align-items: stretch; border-radius: 12px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); transition: border-color .12s, background .12s; }\n.ghl-row-wrap:hover { border-color: color-mix(in srgb, var(--ghl-brand) 36%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-brand) 3%, var(--ghl-bg1)); }\n.ghl-row { flex: 1; min-width: 0; display: flex; align-items: flex-start; gap: 10px; padding: 10px 8px 10px 12px; border: 0; background: transparent; text-align: left; cursor: pointer; border-radius: 12px; }\n.ghl-row > .ghl-glyph { margin-top: 2px; }\n.ghl-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }\n.ghl-row-title { font-size: 13px; font-weight: 600; line-height: 1.45; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; word-break: break-word; }\n.ghl-row-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11.5px; color: var(--ghl-fg2); line-height: 1.5; }\n.ghl-row-meta .ghl-icon { margin-right: 2px; }\n.ghl-row-side { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: flex-end; max-width: 300px; padding-top: 1px; }\n.ghl-row-ext { align-self: center; margin: 0 5px 0 0; }\n.ghl-list.is-flat .ghl-row { padding: 8px 8px 8px 10px; }\n.ghl-list.is-flat .ghl-row-title { font-size: 12.5px; }\n\n/* filters */\n.ghl-filterbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.ghl-filterpill { display: inline-flex; align-items: center; gap: 6px; height: 27px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); color: var(--ghl-fg2); font-size: 12px; cursor: pointer; white-space: nowrap; }\n.ghl-filterpill:hover { color: var(--ghl-fg); border-color: var(--ghl-bd2); }\n.ghl-filterpill.is-active { color: var(--ghl-brand); border-color: color-mix(in srgb, var(--ghl-brand) 42%, transparent); background: color-mix(in srgb, var(--ghl-brand) 9%, transparent); font-weight: 600; }\n.ghl-filterpill-count { font-size: 10.5px; font-weight: 650; opacity: .8; font-variant-numeric: tabular-nums; }\n.ghl-filterbar-sm { gap: 5px; }\n.ghl-filterbar-sm .ghl-filterpill { height: 25px; padding: 0 8px; font-size: 11.5px; }\n\n/* orgs */\n.ghl-org-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }\n.ghl-org-card { display: flex; align-items: center; gap: 10px; padding: 13px 14px; border-radius: 13px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); text-align: left; cursor: pointer; }\n.ghl-org-card:hover { border-color: color-mix(in srgb, var(--ghl-brand) 38%, var(--ghl-bd)); }\n.ghl-org-avatar { width: 38px; height: 38px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; font-weight: 700; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, var(--ghl-bg2)); border: 1px solid color-mix(in srgb, var(--ghl-brand) 22%, transparent); }\n.ghl-org-avatar.is-small { width: 32px; height: 32px; border-radius: 9px; }\n.ghl-org-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n.ghl-org-login { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-org-desc { font-size: 11.5px; color: var(--ghl-fg2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-org-detail { display: flex; flex-direction: column; gap: 12px; }\n.ghl-crumbs { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ghl-fg2); flex-wrap: wrap; }\n.ghl-crumbs .ghl-linkbtn { color: var(--ghl-fg2); font-size: 12px; gap: 4px; }\n.ghl-crumbs .ghl-linkbtn:hover { color: var(--ghl-brand); }\n.ghl-crumb-current { color: var(--ghl-fg); font-weight: 600; }\n.ghl-org-detail-head { display: flex; align-items: center; gap: 11px; flex-wrap: wrap; }\n.ghl-org-detail-title { font-size: 17px; font-weight: 700; }\n.ghl-org-detail-head > div { flex: 1; min-width: 0; }\n.ghl-org-detail-head p { font-size: 12px; color: var(--ghl-fg2); margin-top: 1px; }\n.ghl-org-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }\n.ghl-mini-label { font-size: 11.5px; color: var(--ghl-fg2); font-weight: 600; margin-bottom: 6px; }\n.ghl-section-label { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 650; color: var(--ghl-fg); margin: 2px 0 7px; }\n.ghl-section-label .ghl-muted { font-weight: 450; font-size: 11.5px; }\n.ghl-section-label.gspan { margin-bottom: 0; }\n.ghl-section-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n\n/* ---------------- right sidebar */\n.ghl-side { display: flex; flex-direction: column; height: 100%; min-height: 0; min-width: 0; font-size: 12.5px; color: var(--ghl-fg); }\n.ghl-side-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 12px 8px; flex: none; }\n.ghl-side-brand { display: flex; align-items: center; gap: 8px; min-width: 0; }\n.ghl-side-icon { width: 28px; height: 28px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); }\n.ghl-side-titles { min-width: 0; }\n.ghl-side-title { display: flex; align-items: center; gap: 5px; font-size: 13.5px; font-weight: 680; line-height: 1.25; }\n.ghl-side-title .ghl-plugin-badge { height: 17px; padding: 0 6px; font-size: 10px; }\n.ghl-side-sub { font-size: 10.5px; color: var(--ghl-fg2); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ghl-side-actions { display: flex; align-items: center; gap: 1px; flex: none; }\n.ghl-side-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 10px 22px; display: flex; flex-direction: column; gap: 9px; }\n.ghl-side-loading { display: flex; flex-direction: column; gap: 9px; padding: 2px 10px; }\n.ghl-skl-tabs { display: flex; gap: 6px; }\n.ghl-side-pad { padding: 4px 2px; }\n.ghl-side-card { border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); padding: 10px 11px; min-width: 0; }\n.ghl-repo-hero { display: flex; flex-direction: column; gap: 6px; }\n.ghl-repo-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }\n.ghl-repo-hero-name { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }\n.ghl-repo-hero-link { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 650; color: var(--ghl-fg) !important; min-width: 0; word-break: break-all; }\na.ghl-repo-hero-link:hover { color: var(--ghl-brand) !important; }\n.ghl-repo-hero-desc { font-size: 11.5px; color: var(--ghl-fg2); line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n.ghl-repo-hero-foot { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 1px; }\n.ghl-repo-hero-foot .ghl-iconbtn { width: 24px; height: 24px; }\n.ghl-repo-switch { display: flex; flex-direction: column; gap: 4px; padding-top: 7px; margin-top: 2px; border-top: 1px dashed var(--ghl-bd); }\n.ghl-repo-switch-label { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--ghl-fg2); }\n.ghl-select { height: 30px; width: 100%; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); color: var(--ghl-fg); padding: 0 7px; font-size: 12px; outline: none; }\n.ghl-select:focus { border-color: color-mix(in srgb, var(--ghl-brand) 55%, var(--ghl-bd)); }\n.ghl-select-sm { height: 27px; font-size: 11.5px; }\n.ghl-side-tabs { display: flex; align-items: center; gap: 1px; padding: 3px; border-radius: 10px; background: color-mix(in srgb, var(--ghl-fg2) 7%, transparent); border: 1px solid var(--ghl-bd); flex-wrap: nowrap; overflow-x: auto; }\n.ghl-side-tab { flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 28px; padding: 0 6px; border: 0; background: transparent; border-radius: 7px; color: var(--ghl-fg2); font-size: 11.5px; font-weight: 550; cursor: pointer; white-space: nowrap; }\n.ghl-side-tab:hover { color: var(--ghl-fg); }\n.ghl-side-tab.is-active { background: var(--ghl-bg1); color: var(--ghl-fg); font-weight: 650; box-shadow: 0 1px 2px color-mix(in srgb, var(--ghl-fg) 8%, transparent); }\n.ghl-side-tab.is-active .ghl-icon { color: var(--ghl-brand); }\n.ghl-side-tab-label { overflow: hidden; text-overflow: ellipsis; }\n.ghl-side-tab-count { height: 17px; min-width: 17px; padding: 0 4px; font-size: 10px; }\n.ghl-side-pane { display: flex; flex-direction: column; gap: 8px; min-height: 100px; animation: ghl-fade .15s ease-out; }\n.ghl-gitcard { display: flex; flex-direction: column; gap: 7px; }\n.ghl-git-top { display: flex; align-items: center; gap: 7px; justify-content: space-between; }\n.ghl-branch-count { font-size: 10.5px; color: var(--ghl-fg2); white-space: nowrap; }\n.ghl-branch { position: relative; flex: 1; min-width: 0; }\n.ghl-branch-btn { display: inline-flex; align-items: center; gap: 5px; height: 29px; max-width: 100%; padding: 0 8px; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); color: var(--ghl-fg); font-size: 12px; font-weight: 600; cursor: pointer; }\n.ghl-branch-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--ghl-brand) 42%, var(--ghl-bd)); }\n.ghl-branch-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n.ghl-branch-menu { position: absolute; z-index: 60; top: calc(100% + 4px); left: 0; width: max(100%, 232px); max-width: min(340px, 82vw); border-radius: 10px; border: 1px solid var(--ghl-bd2); background: var(--ghl-bg1); box-shadow: 0 12px 32px color-mix(in srgb, var(--ghl-fg) 18%, transparent); padding: 7px; display: flex; flex-direction: column; gap: 5px; }\n.ghl-branch-search { display: flex; align-items: center; gap: 5px; height: 28px; padding: 0 7px; border-radius: 7px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); color: var(--ghl-fg2); }\n.ghl-branch-search input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; font-size: 12px; }\n.ghl-branch-warn { display: flex; align-items: flex-start; gap: 5px; font-size: 11px; line-height: 1.5; color: var(--ghl-warn); padding: 5px 6px; border-radius: 6px; background: color-mix(in srgb, var(--ghl-warn) 9%, transparent); }\n.ghl-branch-list { max-height: 252px; overflow-y: auto; display: flex; flex-direction: column; gap: 1px; }\n.ghl-branch-group { font-size: 10.5px; color: var(--ghl-fg2); font-weight: 600; padding: 4px 5px 2px; position: sticky; top: 0; background: var(--ghl-bg1); }\n.ghl-branch-item { display: flex; align-items: center; gap: 6px; width: 100%; padding: 5px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--ghl-fg); text-align: left; font-size: 12px; cursor: pointer; }\n.ghl-branch-item:hover:not(:disabled) { background: var(--ghl-bg2); }\n.ghl-branch-item:disabled { opacity: .55; cursor: default; }\n.ghl-branch-item.is-current { color: var(--ghl-brand); }\n.ghl-branch-item-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-branch-current { font-size: 10px; padding: 1px 5px; border-radius: 999px; background: color-mix(in srgb, var(--ghl-brand) 13%, transparent); }\n.ghl-branch-sha { font-size: 10px; color: var(--ghl-fg2); flex: none; }\n.ghl-branch-empty { padding: 8px 6px; font-size: 11.5px; color: var(--ghl-fg2); }\n.ghl-git-sync { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: space-between; font-size: 11px; color: var(--ghl-fg2); }\n.ghl-sync-line { display: inline-flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-sync-nums { display: inline-flex; align-items: center; gap: 6px; }\n.ghl-sync-nums .is-ahead { color: var(--ghl-brand); font-weight: 600; }\n.ghl-sync-nums .is-behind { color: var(--ghl-warn); font-weight: 600; }\n.ghl-sync-ok { display: inline-flex; align-items: center; gap: 3px; color: var(--ghl-ok); font-weight: 550; }\n.ghl-git-warn, .ghl-switch-error { display: flex; align-items: flex-start; gap: 5px; font-size: 11px; line-height: 1.55; padding: 6px 7px; border-radius: 7px; }\n.ghl-git-warn { color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 8%, transparent); }\n.ghl-switch-error { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 8%, transparent); margin-top: 6px; }\n.ghl-git-warn .ghl-icon, .ghl-switch-error .ghl-icon { flex: none; margin-top: 2px; }\n.ghl-release { display: flex; align-items: center; gap: 5px; padding: 5px 7px; border-radius: 7px; background: var(--ghl-bg2); color: var(--ghl-fg) !important; font-size: 11.5px; font-weight: 600; text-decoration: none !important; }\n.ghl-release .ghl-muted { font-weight: 450; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-release:hover { background: color-mix(in srgb, var(--ghl-brand) 9%, var(--ghl-bg2)); }\n.ghl-commits { display: flex; flex-direction: column; gap: 4px; }\n.ghl-commit-row { display: flex; flex-direction: column; gap: 2px; width: 100%; text-align: left; padding: 8px 9px; border-radius: 9px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); cursor: pointer; }\n.ghl-commit-row:hover { border-color: color-mix(in srgb, var(--ghl-brand) 34%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-brand) 3%, var(--ghl-bg1)); }\n.ghl-commit-row-top { display: flex; align-items: center; gap: 6px; font-size: 10.5px; }\n.ghl-commit-sha { color: var(--ghl-brand); font-weight: 600; }\n.ghl-commit-ref { max-width: 46%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 5px; border-radius: 4px; border: 1px solid color-mix(in srgb, var(--ghl-brand) 28%, transparent); color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 8%, transparent); line-height: 16px; }\n.ghl-commit-when { margin-left: auto; white-space: nowrap; }\n.ghl-commit-subject { font-size: 12px; font-weight: 550; line-height: 1.45; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }\n.ghl-commit-author { display: flex; align-items: center; gap: 5px; font-size: 11px; }\n.ghl-loadmore { display: flex; align-items: center; justify-content: center; gap: 5px; height: 30px; border-radius: 8px; border: 1px dashed var(--ghl-bd); background: transparent; color: var(--ghl-fg2); font-size: 11.5px; cursor: pointer; }\n.ghl-loadmore:hover:not(:disabled) { color: var(--ghl-brand); border-color: color-mix(in srgb, var(--ghl-brand) 45%, var(--ghl-bd)); }\n.ghl-files { display: flex; flex-direction: column; gap: 4px; }\n.ghl-file-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 8px; border-radius: 9px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); cursor: pointer; text-align: left; }\n.ghl-file-row:hover { border-color: color-mix(in srgb, var(--ghl-brand) 34%, var(--ghl-bd)); }\n.ghl-file-badge { flex: none; width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; border-radius: 5px; font-size: 10.5px; font-weight: 700; font-family: ui-monospace, Consolas, monospace; }\n.ghl-file-badge.is-mod { color: var(--ghl-warn); background: color-mix(in srgb, var(--ghl-warn) 12%, transparent); }\n.ghl-file-badge.is-add { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 12%, transparent); }\n.ghl-file-badge.is-del { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 12%, transparent); }\n.ghl-file-badge.is-ren { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 12%, transparent); }\n.ghl-file-badge.is-conf { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 16%, transparent); }\n.ghl-file-badge.is-ign { color: var(--ghl-fg2); background: var(--ghl-bg2); }\n.ghl-file-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }\n.ghl-file-row-path { font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-file-row-state { font-size: 10.5px; color: var(--ghl-fg2); }\n.ghl-side-list { display: flex; flex-direction: column; gap: 5px; }\n.ghl-side-row-wrap { display: flex; align-items: stretch; border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-side-row-wrap:hover { border-color: color-mix(in srgb, var(--ghl-brand) 34%, var(--ghl-bd)); }\n.ghl-side-row { flex: 1; min-width: 0; display: flex; align-items: flex-start; gap: 8px; padding: 8px 6px 8px 8px; border: 0; border-radius: 10px; background: transparent; text-align: left; cursor: pointer; }\n.ghl-side-row > .ghl-glyph { margin-top: 1px; }\n.ghl-side-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }\n.ghl-side-row-title { font-size: 12px; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }\n.ghl-side-row-meta { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; font-size: 10.5px; line-height: 1.45; }\n.ghl-side-row-tags { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; row-gap: 4px; }\n.ghl-side-row-tags .ghl-chip { height: 18px; padding: 0 5px; font-size: 10px; }\n.ghl-side-row-tags .ghl-badge { height: 18px; padding: 0 6px; font-size: 10px; }\n.ghl-side-row-tags .ghl-labelchip { height: 18px; font-size: 10px; padding: 0 6px 0 5px; }\n.ghl-side-row-ext { align-self: center; margin-right: 3px; width: 24px; height: 24px; }\n.ghl-run-dur { font-size: 10.5px; }\n.ghl-choose-card { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-choose-title { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 650; }\n.ghl-choose-list { display: flex; flex-direction: column; gap: 5px; }\n.ghl-choose-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); text-align: left; cursor: pointer; }\n.ghl-choose-item:hover { border-color: color-mix(in srgb, var(--ghl-brand) 40%, var(--ghl-bd)); }\n.ghl-choose-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }\n.ghl-choose-main strong { font-size: 12px; }\n.ghl-choose-main .ghl-muted { font-size: 10.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-choose-repo { font-size: 11px; color: var(--ghl-brand); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-side-guide { margin-top: 2px; }\n.ghl-guide.is-compact .ghl-guide-body { gap: 5px; }\n.ghl-guide.is-compact .ghl-guide-desc { font-size: 11.5px; line-height: 1.55; }\n.ghl-guide.is-compact .ghl-guide-cmd code { font-size: 11px; padding: 3px 7px; }\n.ghl-guide.is-compact .ghl-guide-cmd { gap: 5px; }\n.ghl-rightbar-title { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 600; white-space: nowrap; }\n\n/* ---------------- modal shell */\n.ghl-modal-backdrop { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; padding: 18px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 36%, transparent); backdrop-filter: blur(2px); animation: ghl-fade .14s ease-out; }\n.ghl-modal { display: flex; flex-direction: column; max-width: 96vw; max-height: 94vh; border-radius: 16px; border: 1px solid var(--ghl-bd2); background: var(--ghl-bg); color: var(--ghl-fg); box-shadow: 0 24px 70px color-mix(in srgb, var(--ghl-fg) 24%, transparent); overflow: hidden; outline: none; }\n.ghl-modal-head { display: flex; align-items: flex-start; gap: 10px; padding: 15px 16px 12px; border-bottom: 1px solid var(--ghl-bd); flex: none; background: var(--ghl-bg1); }\n.ghl-modal-icon { width: 32px; height: 32px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); margin-top: 1px; }\n.ghl-modal-headings { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n.ghl-modal-title { font-size: 15px; font-weight: 680; line-height: 1.45; min-width: 0; }\n.ghl-title-row { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }\n.ghl-title-row > .ghl-glyph, .ghl-title-row > .ghl-icon { margin-top: 2px; }\n.ghl-title-text { min-width: 0; word-break: break-word; overflow-wrap: anywhere; }\n.ghl-diff-title { font-size: 13px; }\n.ghl-modal-subtitle { font-size: 11.5px; color: var(--ghl-fg2); line-height: 1.5; word-break: break-word; }\n.ghl-modal-head .ghl-iconbtn { margin: -4px -6px 0 0; }\n.ghl-head-link { margin-top: 2px; flex: none; }\n.ghl-modal-body { flex: 1; min-height: 0; overflow: auto; padding: 0; display: flex; flex-direction: column; }\n.ghl-modal-loading, .ghl-modal-pad { padding: 18px; display: flex; flex-direction: column; gap: 10px; }\n.ghl-modal-foot { flex: none; padding: 10px 16px; border-top: 1px solid var(--ghl-bd); display: flex; justify-content: flex-end; gap: 8px; }\n\n/* PR / Issue / Run content */\n.ghl-pr-body { overflow: hidden; }\n.ghl-pr-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding: 11px 16px 4px; border: 0; flex: none; }\n.ghl-branchpair { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; padding: 3px 7px; border-radius: 6px; background: var(--ghl-bg2); color: var(--ghl-fg2); max-width: 100%; overflow-wrap: anywhere; }\n.ghl-diffstat { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }\n.ghl-diffstat .is-add { color: var(--ghl-ok); font-weight: 600; }\n.ghl-diffstat .is-del { color: var(--ghl-err); font-weight: 600; }\n.ghl-tabs { display: flex; align-items: center; gap: 2px; padding: 0 14px; border-bottom: 1px solid var(--ghl-bd); flex: none; overflow-x: auto; }\n.ghl-tab { display: inline-flex; align-items: center; gap: 5px; height: 36px; padding: 0 10px; border: 0; border-bottom: 2px solid transparent; margin-bottom: -1px; background: transparent; color: var(--ghl-fg2); font-size: 12.5px; font-weight: 550; cursor: pointer; white-space: nowrap; }\n.ghl-tab:hover { color: var(--ghl-fg); }\n.ghl-tab.is-active { color: var(--ghl-brand); border-bottom-color: var(--ghl-brand); font-weight: 650; }\n.ghl-pr-overview, .ghl-issue-content, .ghl-run-content, .ghl-commit-content, .ghl-filediff-content { padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 12px; }\n.ghl-pr-overview { flex: 1; min-height: 0; overflow: auto; }\n.ghl-panel { border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-panel-head { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border-bottom: 1px solid var(--ghl-bd); font-size: 12px; font-weight: 620; color: var(--ghl-fg2); background: color-mix(in srgb, var(--ghl-bg2) 55%, transparent); }\n.ghl-panel-author { display: inline-flex; align-items: center; gap: 6px; color: var(--ghl-fg); font-weight: 550; flex-wrap: wrap; }\n.ghl-issue-content .ghl-panel-head { justify-content: space-between; }\n.ghl-panel-body { padding: 12px 13px; min-width: 0; }\n.ghl-closeissues { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 7px 10px; border-radius: 8px; background: var(--ghl-bg2); font-size: 12px; }\n.ghl-closeissues a { margin-left: 4px; }\n.ghl-timeline { display: flex; flex-direction: column; gap: 10px; }\n.ghl-timeline-item { display: flex; gap: 9px; }\n.ghl-timeline-main { flex: 1; min-width: 0; border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-timeline-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 7px 11px; border-bottom: 1px solid var(--ghl-bd); font-size: 12px; background: color-mix(in srgb, var(--ghl-bg2) 50%, transparent); }\n.ghl-timeline-author { font-weight: 620; }\n.ghl-timeline-assoc { font-size: 10px; padding: 1px 6px; border-radius: 999px; border: 1px solid var(--ghl-bd); color: var(--ghl-fg2); }\n.ghl-reviewbadge { font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px; border: 1px solid transparent; }\n.ghl-reviewbadge.is-open { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 11%, transparent); }\n.ghl-reviewbadge.is-failure { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 11%, transparent); }\n.ghl-reviewbadge.is-closed { color: var(--ghl-fg2); background: var(--ghl-bg2); }\n.ghl-timeline-time { margin-left: auto; font-size: 11px; color: var(--ghl-fg2); white-space: nowrap; }\n.ghl-timeline-body { padding: 9px 12px; font-size: 12.5px; }\n.ghl-agent-box { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; padding: 10px 12px; border-radius: 11px; border: 1px dashed color-mix(in srgb, var(--ghl-brand) 34%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-brand) 4%, transparent); }\n.ghl-agent-box-title { display: inline-flex; align-items: center; gap: 5px; font-weight: 650; font-size: 12.5px; color: var(--ghl-brand); white-space: nowrap; }\n.ghl-agent-box p { flex: 1 1 220px; font-size: 12px; color: var(--ghl-fg2); line-height: 1.55; }\n.ghl-pad-y { padding: 8px 2px; }\n\n/* files pane */\n.ghl-files-pane { flex: 1; min-height: 0; display: flex; gap: 0; overflow: hidden; border-top: 0; }\n.ghl-filelist { width: 262px; flex: none; border-right: 1px solid var(--ghl-bd); overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 2px; background: color-mix(in srgb, var(--ghl-bg1) 55%, transparent); }\n.ghl-filelist-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--ghl-fg2); font-weight: 600; padding: 3px 6px 6px; }\n.ghl-fileitem { display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 6px; border: 0; border-radius: 7px; background: transparent; color: var(--ghl-fg); cursor: pointer; text-align: left; }\n.ghl-fileitem:hover { background: var(--ghl-bg2); }\n.ghl-fileitem.is-active { background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); color: var(--ghl-brand); }\n.ghl-filetype { flex: none; width: 17px; height: 17px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center; font-size: 9.5px; font-weight: 700; font-family: ui-monospace, Consolas, monospace; color: var(--ghl-fg2); background: var(--ghl-bg2); }\n.ghl-filetype.ct-added { color: var(--ghl-ok); background: color-mix(in srgb, var(--ghl-ok) 13%, transparent); }\n.ghl-filetype.ct-deleted { color: var(--ghl-err); background: color-mix(in srgb, var(--ghl-err) 13%, transparent); }\n.ghl-filetype.ct-renamed { color: var(--ghl-brand); background: color-mix(in srgb, var(--ghl-brand) 13%, transparent); }\n.ghl-fileitem-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; }\n.ghl-fileitem .ghl-diffstat { font-size: 10.5px; gap: 4px; flex: none; }\n.ghl-diffpane { flex: 1; min-width: 0; overflow: auto; background: var(--ghl-bg); }\n.ghl-diffmissing { display: flex; align-items: flex-start; gap: 10px; padding: 26px 22px; color: var(--ghl-fg2); font-size: 12.5px; line-height: 1.65; }\n.ghl-diffmissing p { margin: 4px 0 10px; max-width: 460px; }\n.ghl-diff-note { display: flex; align-items: flex-start; gap: 6px; padding: 7px 12px; font-size: 11.5px; color: var(--ghl-warn); border-top: 1px solid var(--ghl-bd); background: color-mix(in srgb, var(--ghl-warn) 7%, transparent); }\n.ghl-pr-checks { padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 6px; overflow: auto; }\n.ghl-checkrow { display: flex; align-items: center; gap: 9px; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-checkrow-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }\n.ghl-checkrow-name { font-size: 12.5px; font-weight: 600; word-break: break-word; }\n.ghl-checkrow-meta { font-size: 11px; color: var(--ghl-fg2); }\n.ghl-checkrow-state { font-size: 11.5px; font-weight: 600; white-space: nowrap; }\n.ghl-checkrow-state.is-open { color: var(--ghl-ok); }\n.ghl-checkrow-state.is-failure { color: var(--ghl-err); }\n.ghl-checkrow-state.is-pending { color: var(--ghl-warn); }\n.ghl-checkrow-state.is-closed { color: var(--ghl-fg2); }\n\n/* run details */\n.ghl-run-jobs { display: flex; flex-direction: column; gap: 6px; }\n.ghl-job { border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-job-head { display: flex; align-items: center; gap: 7px; width: 100%; padding: 8px 10px; border: 0; background: transparent; text-align: left; cursor: pointer; }\n.ghl-job-head:hover { background: var(--ghl-bg2); }\n.ghl-job-name { font-size: 12.5px; font-weight: 600; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-job-time { font-size: 11px; white-space: nowrap; }\n.ghl-job-state, .ghl-step-state { font-size: 11.5px; font-weight: 600; white-space: nowrap; }\n.ghl-job-state.is-open, .ghl-step-state.is-open { color: var(--ghl-ok); }\n.ghl-job-state.is-failure, .ghl-step-state.is-failure { color: var(--ghl-err); }\n.ghl-job-state.is-pending, .ghl-step-state.is-pending { color: var(--ghl-warn); }\n.ghl-job-state.is-closed, .ghl-step-state.is-closed { color: var(--ghl-fg2); }\n.ghl-job-steps { border-top: 1px solid var(--ghl-bd); padding: 6px 8px; display: flex; flex-direction: column; gap: 1px; background: color-mix(in srgb, var(--ghl-bg2) 35%, transparent); }\n.ghl-step { display: flex; align-items: center; gap: 7px; padding: 5px 6px; border-radius: 6px; font-size: 12px; }\n.ghl-step.is-failure { background: color-mix(in srgb, var(--ghl-err) 8%, transparent); }\n.ghl-step-num { width: 16px; text-align: right; color: var(--ghl-fg2); font-size: 10.5px; flex: none; font-variant-numeric: tabular-nums; }\n.ghl-step-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-step-time { font-size: 10.5px; white-space: nowrap; }\n.ghl-run-log { display: flex; flex-direction: column; gap: 7px; }\n.ghl-run-log-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }\n.ghl-run-log-hint { font-size: 12px; line-height: 1.65; color: var(--ghl-fg2); }\n.ghl-logbox { border-radius: 10px; border: 1px solid var(--ghl-bd); overflow: hidden; background: var(--ghl-bg1); }\n.ghl-logbox-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 7px 10px; border-bottom: 1px solid var(--ghl-bd); font-size: 11.5px; color: var(--ghl-fg2); }\n.ghl-logbox-head .ghl-copy { margin-left: auto; }\n.ghl-logtext { margin: 0; padding: 11px 12px; max-height: 340px; overflow: auto; font-family: ui-monospace, \"Cascadia Code\", Consolas, monospace; font-size: 11.5px; line-height: 1.6; white-space: pre; tab-size: 4; color: var(--ghl-fg); background: var(--ghl-bg1); }\n\n/* commit modal */\n.ghl-commit-meta { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }\n.ghl-commit-meta > div:nth-child(2) { flex: 1; min-width: 180px; }\n.ghl-commit-author { font-size: 12.5px; }\n.ghl-commit-stats { display: flex; align-items: center; gap: 6px; }\n.ghl-commit-badge { display: inline-flex; width: 24px; height: 24px; align-items: center; justify-content: center; border-radius: 7px; background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); color: var(--ghl-brand); flex: none; }\n.ghl-commit-msg { padding: 11px 13px; }\n.ghl-commit-files { display: flex; flex-direction: column; gap: 4px; }\n.ghl-commit-file { display: flex; align-items: center; gap: 7px; width: 100%; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); cursor: pointer; text-align: left; }\n.ghl-commit-file:hover { border-color: color-mix(in srgb, var(--ghl-brand) 36%, var(--ghl-bd)); }\n.ghl-commit-file-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghl-filediff-content { gap: 10px; }\n.ghl-filediff-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.ghl-diffview { display: flex; flex-direction: column; gap: 10px; }\n.ghl-difffile { border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-difffile-head { display: flex; align-items: center; gap: 6px; padding: 7px 10px; background: color-mix(in srgb, var(--ghl-bg2) 70%, transparent); border-bottom: 1px solid var(--ghl-bd); font-size: 12px; flex-wrap: wrap; }\n.ghl-difffile-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }\n.ghl-difffile-note { padding: 10px 12px; font-size: 12px; color: var(--ghl-fg2); }\n.ghl-diffbody { overflow-x: auto; font-family: ui-monospace, \"Cascadia Code\", Consolas, monospace; font-size: 11.5px; line-height: 1.6; }\n.ghl-diff-hunk { display: block; padding: 3px 12px; background: color-mix(in srgb, var(--ghl-brand) 8%, transparent); color: var(--ghl-fg2); white-space: pre; }\n.ghl-diff-hunk-title { color: var(--ghl-fg2); font-style: italic; }\n.ghl-diff-line { display: flex; align-items: flex-start; min-width: max-content; white-space: pre; }\n.ghl-diff-line.is-add { background: color-mix(in srgb, var(--ghl-ok) 12%, transparent); }\n.ghl-diff-line.is-del { background: color-mix(in srgb, var(--ghl-err) 11%, transparent); }\n.ghl-diff-line.is-add .ghl-diff-sign { color: var(--ghl-ok); }\n.ghl-diff-line.is-del .ghl-diff-sign { color: var(--ghl-err); }\n.ghl-diff-line.is-meta { color: var(--ghl-fg2); font-style: italic; }\n.ghl-diff-no { flex: none; width: 42px; text-align: right; padding-right: 7px; color: var(--ghl-fg2); opacity: .72; user-select: none; font-size: 10.5px; line-height: 1.8; }\n.ghl-diff-sign { flex: none; width: 18px; text-align: center; user-select: none; }\n.ghl-diff-text { flex: 1; padding-right: 13px; }\n\n/* markdown */\n.ghl-md { font-size: 12.8px; line-height: 1.7; color: var(--ghl-fg); overflow-wrap: anywhere; word-break: break-word; }\n.ghl-md > :first-child { margin-top: 0; }\n.ghl-md > :last-child { margin-bottom: 0; }\n.ghl-md-h { margin: 14px 0 6px !important; line-height: 1.4; font-weight: 660 !important; }\n.ghl-md h2 { font-size: 16px; }\n.ghl-md h3 { font-size: 14.5px; }\n.ghl-md h4 { font-size: 13.5px; }\n.ghl-md h5, .ghl-md h6 { font-size: 12.8px; color: var(--ghl-fg2); }\n.ghl-md-p { margin: 0 0 9px !important; }\n.ghl-md-list { margin: 4px 0 9px; padding-left: 20px; display: flex; flex-direction: column; gap: 3px; }\n.ghl-md-list li { padding-left: 1px; }\n.ghl-md-tasks { list-style: none; padding-left: 2px; }\n.ghl-md-tasks li { display: flex; align-items: flex-start; gap: 7px; }\n.ghl-md-tasks li.is-checked { color: var(--ghl-fg2); }\n.ghl-md-check { flex: none; width: 14px; height: 14px; margin-top: 4px; border-radius: 4px; border: 1px solid var(--ghl-bd2); display: inline-flex; align-items: center; justify-content: center; font-size: 10px; line-height: 1; color: var(--ghl-bg); background: var(--ghl-bg1); }\n.ghl-md-tasks li.is-checked .ghl-md-check { background: var(--ghl-ok); border-color: var(--ghl-ok); }\n.ghl-md-quote { margin: 6px 0 9px; padding: 3px 11px; border-left: 3px solid color-mix(in srgb, var(--ghl-brand) 55%, var(--ghl-bd)); color: var(--ghl-fg2); background: color-mix(in srgb, var(--ghl-brand) 4%, transparent); border-radius: 0 6px 6px 0; }\n.ghl-md-hr { border: 0; border-top: 1px solid var(--ghl-bd); margin: 12px 0; }\n.ghl-md-code { padding: 1px 5px; border-radius: 4px; background: var(--ghl-bg2); font-family: ui-monospace, \"Cascadia Code\", Consolas, monospace; font-size: 0.9em; }\n.ghl-md-codeblock { position: relative; margin: 6px 0 10px; border-radius: 9px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg2); overflow: hidden; }\n.ghl-md-codeblock pre { margin: 0; padding: 10px 12px; overflow-x: auto; font-family: ui-monospace, \"Cascadia Code\", Consolas, monospace; font-size: 11.5px; line-height: 1.6; }\n.ghl-md-lang { position: absolute; right: 8px; top: 5px; font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; color: var(--ghl-fg2); opacity: .8; }\n.ghl-md-img { display: inline-block; max-width: 100%; height: auto; border-radius: 6px; vertical-align: middle; }\n.ghl-md-link { color: var(--ghl-brand); text-decoration: none; }\n.ghl-md-link:hover { text-decoration: underline; }\n.ghl-md-link.is-dead { color: var(--ghl-fg2); text-decoration: line-through; }\n.ghl-md-tablewrap { overflow-x: auto; margin: 6px 0 10px; border-radius: 8px; border: 1px solid var(--ghl-bd); }\n.ghl-md-table { width: 100%; border-collapse: collapse; font-size: 12px; }\n.ghl-md-table th, .ghl-md-table td { padding: 6px 10px; text-align: left; border-bottom: 1px solid var(--ghl-bd); }\n.ghl-md-table th { background: var(--ghl-bg2); font-weight: 600; color: var(--ghl-fg2); }\n.ghl-md-table tr:last-child td { border-bottom: 0; }\n.ghl-md-empty { color: var(--ghl-fg2); font-size: 12.5px; }\n.ghl-collapsible { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; min-width: 0; }\n.ghl-collapse-wrap { position: relative; width: 100%; overflow: hidden; }\n.ghl-collapse-wrap.is-collapsed { overflow: hidden; }\n.ghl-collapse-fade { position: absolute; left: 0; right: 0; bottom: 0; height: 54px; background: linear-gradient(to bottom, transparent, var(--ghl-bg1)); pointer-events: none; }\n.ghl-collapse-btn { font-weight: 600; }\n\n/* settings */\n.ghl-settings-body { overflow: hidden; }\n.ghl-settings { flex: 1; min-height: 0; display: flex; }\n.ghl-settings-nav { width: 166px; flex: none; padding: 12px 9px; border-right: 1px solid var(--ghl-bd); display: flex; flex-direction: column; gap: 2px; background: color-mix(in srgb, var(--ghl-bg1) 60%, transparent); }\n.ghl-settings-navbtn { display: flex; align-items: center; gap: 7px; width: 100%; height: 32px; padding: 0 9px; border: 0; border-radius: 8px; background: transparent; color: var(--ghl-fg2); font-size: 12.5px; cursor: pointer; text-align: left; }\n.ghl-settings-navbtn:hover { background: var(--ghl-bg2); color: var(--ghl-fg); }\n.ghl-settings-navbtn.is-active { background: color-mix(in srgb, var(--ghl-brand) 11%, transparent); color: var(--ghl-brand); font-weight: 600; }\n.ghl-settings-main { flex: 1; min-width: 0; overflow-y: auto; padding: 16px 18px; }\n.ghl-settings-section { display: flex; flex-direction: column; gap: 10px; }\n.ghl-settings-h { font-size: 15px; font-weight: 680; }\n.ghl-settings-lead { font-size: 12.5px; line-height: 1.7; color: var(--ghl-fg2); }\n.ghl-radio-group { display: flex; flex-direction: column; gap: 6px; }\n.ghl-radio-card { display: flex; align-items: flex-start; gap: 9px; padding: 10px 11px; border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); cursor: pointer; text-align: left; width: 100%; }\n.ghl-radio-card:hover { border-color: var(--ghl-bd2); }\n.ghl-radio-card.is-active { border-color: color-mix(in srgb, var(--ghl-brand) 48%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-brand) 5%, var(--ghl-bg1)); }\n.ghl-radio-dot { flex: none; width: 15px; height: 15px; margin-top: 2px; border-radius: 50%; border: 1.5px solid var(--ghl-bd2); display: inline-flex; align-items: center; justify-content: center; }\n.ghl-radio-card.is-active .ghl-radio-dot { border-color: var(--ghl-brand); }\n.ghl-radio-card.is-active .ghl-radio-dot::after { content: \"\"; width: 7px; height: 7px; border-radius: 50%; background: var(--ghl-brand); }\n.ghl-radio-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.ghl-radio-title { font-size: 12.5px; font-weight: 620; }\n.ghl-radio-desc { font-size: 11.5px; line-height: 1.6; color: var(--ghl-fg2); }\n.ghl-checkline { display: flex; align-items: flex-start; gap: 7px; font-size: 12.5px; line-height: 1.6; cursor: pointer; }\n.ghl-checkline input { margin-top: 3px; accent-color: var(--ghl-brand); }\n.ghl-checkline-card { padding: 10px 11px; border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-inline-field { display: flex; align-items: center; gap: 10px; font-size: 12.5px; }\n.ghl-inline-field label { flex: none; color: var(--ghl-fg); min-width: 76px; }\n.ghl-inline-field .ghl-select { max-width: 200px; }\n.ghl-field { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; }\n.ghl-field-label { font-weight: 600; }\n.ghl-field-hint { font-size: 11.5px; color: var(--ghl-fg2); line-height: 1.6; }\n.ghl-input { height: 32px; border-radius: 8px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg); color: var(--ghl-fg); padding: 0 9px; font-size: 12.5px; outline: none; width: 100%; }\n.ghl-input:focus { border-color: color-mix(in srgb, var(--ghl-brand) 55%, var(--ghl-bd)); }\n.ghl-settings-foot { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-top: 1px solid var(--ghl-bd); background: var(--ghl-bg1); }\n.ghl-settings-foot-note { flex: 1; min-width: 120px; font-size: 11.5px; color: var(--ghl-fg2); }\n.ghl-about-grid { display: flex; flex-direction: column; border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-about-row { display: flex; gap: 10px; padding: 8px 11px; border-bottom: 1px solid var(--ghl-bd); font-size: 12.5px; }\n.ghl-about-row:last-child { border-bottom: 0; }\n.ghl-about-row .ghl-muted { width: 100px; flex: none; }\n.ghl-about-val { flex: 1; min-width: 0; word-break: break-word; }\n\n/* help */\n.ghl-help-tabs { padding: 0 16px; }\n.ghl-help-content { padding: 14px 18px 20px; overflow: auto; }\n.ghl-help-section { display: flex; flex-direction: column; gap: 10px; font-size: 13px; }\n.ghl-help-section h3 { font-size: 13.5px; margin-top: 4px !important; }\n.ghl-steps { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }\n.ghl-steps li p { font-size: 12.5px; color: var(--ghl-fg2); line-height: 1.65; margin-top: 1px !important; }\n.ghl-steps code { padding: 1px 5px; border-radius: 4px; background: var(--ghl-bg2); }\n.ghl-bullets { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; line-height: 1.7; color: var(--ghl-fg2); }\n.ghl-bullets strong { color: var(--ghl-fg); }\n.ghl-help-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }\n.ghl-help-card { padding: 11px 12px; border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); display: flex; flex-direction: column; gap: 4px; }\n.ghl-help-card .ghl-icon { color: var(--ghl-brand); }\n.ghl-help-card strong { font-size: 12.5px; }\n.ghl-help-card p { font-size: 11.5px; line-height: 1.6; color: var(--ghl-fg2); }\n.ghl-prompt-card { padding: 10px 12px; border-radius: 11px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); display: flex; flex-direction: column; gap: 5px; }\n.ghl-prompt-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; }\n.ghl-prompt-text { font-size: 12.5px; line-height: 1.7; color: var(--ghl-fg2); user-select: text; }\n.ghl-table-wrap { overflow-x: auto; border-radius: 10px; border: 1px solid var(--ghl-bd); }\n.ghl-help-table { width: 100%; border-collapse: collapse; font-size: 12px; }\n.ghl-help-table th, .ghl-help-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--ghl-bd); vertical-align: top; }\n.ghl-help-table th { background: var(--ghl-bg2); font-weight: 600; color: var(--ghl-fg2); }\n.ghl-help-table tr:last-child td { border-bottom: 0; }\n.ghl-help-table td:first-child { white-space: nowrap; color: var(--ghl-brand); }\n.ghl-faq { padding: 9px 11px; border-radius: 10px; background: var(--ghl-bg1); border: 1px solid var(--ghl-bd); }\n.ghl-faq-q { display: flex; align-items: center; gap: 6px; font-weight: 620; font-size: 12.5px; }\n.ghl-faq-q .ghl-icon { color: var(--ghl-warn); }\n.ghl-faq p { font-size: 12px; line-height: 1.65; color: var(--ghl-fg2); margin-top: 3px !important; }\n\n/* audit */\n.ghl-audit-toolbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 11px 16px 6px; }\n.ghl-audit-scope, .ghl-audit-filter { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 9px; background: var(--ghl-bg2); border: 1px solid var(--ghl-bd); }\n.ghl-segmented { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 9px; background: var(--ghl-bg2); border: 1px solid var(--ghl-bd); }\n.ghl-seg-btn { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--ghl-fg2); font-size: 11.5px; cursor: pointer; white-space: nowrap; }\n.ghl-seg-btn:hover { color: var(--ghl-fg); }\n.ghl-seg-btn.is-active { background: var(--ghl-bg1); color: var(--ghl-fg); font-weight: 600; }\n.ghl-seg-count { font-size: 10px; opacity: .7; }\n.ghl-confirmbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 4px 16px; padding: 8px 11px; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--ghl-err) 36%, var(--ghl-bd)); background: color-mix(in srgb, var(--ghl-err) 7%, var(--ghl-bg1)); font-size: 12px; }\n.ghl-confirmbar > .ghl-icon { color: var(--ghl-err); flex: none; }\n.ghl-confirmbar-text { flex: 1; min-width: 160px; }\n.ghl-audit-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 2px 16px 6px; font-size: 11.5px; }\n.ghl-audit-list { display: flex; flex-direction: column; gap: 6px; padding: 4px 16px 18px; }\n.ghl-audit-row { border-radius: 10px; border: 1px solid var(--ghl-bd); background: var(--ghl-bg1); overflow: hidden; }\n.ghl-audit-row.is-selected { border-color: color-mix(in srgb, var(--ghl-brand) 45%, var(--ghl-bd)); }\n.ghl-audit-row-main { display: flex; align-items: flex-start; gap: 8px; padding: 9px 8px 9px 11px; }\n.ghl-audit-row-main input[type=checkbox] { margin-top: 3px; accent-color: var(--ghl-brand); }\n.ghl-audit-row-content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }\n.ghl-audit-summary { font-size: 12.5px; font-weight: 600; line-height: 1.5; word-break: break-word; }\n.ghl-audit-sub { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; font-size: 11px; row-gap: 4px; }\n.ghl-audit-detail { border-top: 1px solid var(--ghl-bd); padding: 9px 12px 11px; display: flex; flex-direction: column; gap: 6px; background: color-mix(in srgb, var(--ghl-bg2) 30%, transparent); }\n.ghl-audit-detail-meta { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11.5px; color: var(--ghl-fg2); }\n.ghl-audit-args { margin: 0; padding: 9px 10px; border-radius: 8px; background: var(--ghl-bg); border: 1px solid var(--ghl-bd); font-family: ui-monospace, Consolas, monospace; font-size: 11px; line-height: 1.6; white-space: pre-wrap; word-break: break-all; max-height: 220px; overflow: auto; }\n\n/* ---------------- responsive */\n@media (max-width: 1020px) {\n  .ghl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .ghl-ws-grid { grid-template-columns: 1fr; }\n  .ghl-org-cols { grid-template-columns: 1fr; }\n}\n@media (max-width: 820px) {\n  .ghl-dash-inner { padding: 18px 16px 28px; }\n  .ghl-head-actions { width: 100%; }\n  .ghl-btn-label { display: none; }\n  .ghl-head-actions .ghl-btn { width: 32px; padding: 0; }\n  .ghl-head-actions .ghl-fresh { margin-right: auto; }\n  .ghl-files-pane { flex-direction: column; overflow: auto; }\n  .ghl-filelist { width: 100%; flex: none; max-height: 168px; border-right: 0; border-bottom: 1px solid var(--ghl-bd); }\n  .ghl-diffpane { flex: none; overflow: visible; }\n  .ghl-pr-body { overflow: auto; }\n  .ghl-row-side { max-width: 140px; }\n  .ghl-settings-nav { width: 118px; }\n  .ghl-modal-backdrop { padding: 8px; }\n  .ghl-modal { max-height: 96vh; border-radius: 13px; }\n}\n@media (max-width: 560px) {\n  .ghl-stats { grid-template-columns: 1fr 1fr; gap: 8px; }\n  .ghl-stat { min-height: 104px; padding: 11px 11px 10px; }\n  .ghl-stat-value { font-size: 21px; }\n  .ghl-title { font-size: 18px; }\n  .ghl-repo-grid, .ghl-org-grid { grid-template-columns: 1fr; }\n  .ghl-row-side { display: none; }\n  .ghl-settings { flex-direction: column; }\n  .ghl-settings-nav { width: 100%; flex-direction: row; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--ghl-bd); padding: 7px 8px; }\n  .ghl-settings-navbtn { width: auto; white-space: nowrap; }\n  .ghl-side-tab { padding: 0 5px; font-size: 11px; gap: 3px; }\n  .ghl-side-tab .ghl-icon { display: none; }\n  .ghl-help-tabs { padding: 0 10px; }\n  .ghl-help-content { padding: 12px 12px 18px; }\n}\n";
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


/* ---- 10-ui.js ---- */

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


/* ---- 20-modals-detail.js ---- */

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


/* ---- 25-modals-system.js ---- */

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


/* ---- 30-dashboard.js ---- */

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


/* ---- 40-rightbar.js ---- */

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


/* ---- 90-register.js ---- */

    // ================================================================ plugin registration
    function SidebarIcon(props) {
      const size = (props && props.size) || 16;
      return h('span', { className: 'ghl-sidebar-glyph', style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'github', size }));
    }
    function GuideIcon(props) { return h(Icon, { name: 'github', size: (props && props.size) || 16 }); }

    const inject = ['slots', 'sidebarRightTabs', 'sidebarRight'];
    function apply(ctx) {
      // Styles: one scoped <style> node, removed on dispose.
      ctx.effect(() => {
        let el = document.getElementById(CSS_ID);
        if (!el) {
          el = document.createElement('style');
          el.id = CSS_ID;
          el.setAttribute('data-plugin', PLUGIN_ID);
          document.head.appendChild(el);
        }
        el.textContent = STYLES;
        return () => {
          const node = document.getElementById(CSS_ID);
          if (node && node.getAttribute('data-plugin') === PLUGIN_ID) node.remove();
        };
      }, 'github-lite: styles');

      // Left navigation entry + main workspace panel.
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'github-lite', order: 19, label: 'GitHub' }, SidebarIcon));
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'github-lite' }, Dashboard));

      // Session right sidebar tab type + body + title.
      try {
        if (ctx.sidebarRightTabs && typeof ctx.sidebarRightTabs.register === 'function') {
          ctx.effect(() => ctx.sidebarRightTabs.register({
            id: 'dsh-github-lite',
            kind: 'github-lite',
            priority: 'extension',
            title: () => 'GitHub',
            guide: [{
              id: 'workspace.github-lite',
              order: 40,
              title: () => 'GitHub 仓库',
              description: () => '查看当前工作区仓库的本地 Git、未提交改动、PR、Issues 与 Actions',
              icon: GuideIcon,
            }],
          }), 'github-lite: rightbar tab type');
        }
      } catch (err) { console.warn('[dsh-github-lite] 注册右栏标签类型失败：', err && err.message ? err.message : err); }

      ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: 'dsh-github-lite' }, Rightbar));
      ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: 'dsh-github-lite' }, RightbarTitle));

      if (typeof console !== 'undefined' && console.info) console.info('[dsh-github-lite] web client ready: dashboard (main key "github-lite") + right sidebar tab (kind "github-lite")');
    }

    return { name: PLUGIN_ID, inject, apply };
  },
});
