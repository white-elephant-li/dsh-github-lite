// Simulates the DSH module-loader handshake and plugin apply() for the built client bundle, without a browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8');

function check(cond, msg) { if (!cond) throw new Error(msg); }
const fakeReact = {
  createElement(type, props, ...children) { return { type, props: props || {}, children }; },
  Fragment: Symbol.for('Fragment'),
  useState() { return [null, () => {}]; }, useEffect() {}, useRef() { return { current: null }; }, useMemo(f) { return f(); }, useCallback(f) { return f; }, useSyncExternalStore() {},
};
let captured = null;
const windowStub = { __ModuleLoader__: { load(reg) { captured = reg; } }, location: { origin: 'http://127.0.0.1:1' }, localStorage: { getItem() { return null; } }, addEventListener() {}, setTimeout, clearTimeout };
const head = { children: [], appendChild(n) { this.children.push(n); } };
const documentStub = {
  getElementById() { return null; },
  createElement() { return { style: {}, setAttribute() {}, textContent: '' }; },
  head,
};
globalThis.document = documentStub;

try {
  new Function('window', 'document', 'navigator', 'requestAnimationFrame', source)(windowStub, documentStub, { userAgent: 'sim' }, (fn) => setTimeout(fn, 0));
  check(captured, 'module loader registration was not captured');
  console.log('registered id:', captured.id, '| factory type:', typeof captured.factory);
  const exports = captured.factory((id) => { if (id === 'react') return fakeReact; throw new Error('unexpected require: ' + id); });
  console.log('exports keys:', Object.keys(exports || {}).join(','), '| name:', exports && exports.name, '| inject:', (exports && exports.inject || []).join(','), '| apply:', typeof (exports && exports.apply));
  check(exports && exports.name === 'dsh-github-lite' && typeof exports.apply === 'function' && Array.isArray(exports.inject), 'exports shape unexpected');

  // apply(ctx): record every registration; all services this plugin declares must be present.
  const calls = [];
  const disposers = [];
  const ctx = {
    effect(fn, label) { const d = fn(); if (typeof d === 'function') disposers.push(d); calls.push('effect ' + label); return d; },
    slots: {
      inject(name, cb) { calls.push('inject ' + name); cb(); return () => {}; },
      register(reg, comp) { calls.push('register ' + reg.name + ' ' + (reg.key || reg.id || '') + ' isFn=' + (typeof comp === 'function')); return () => {}; },
    },
    sidebarRightTabs: {
      register(def) {
        calls.push('tabtype ' + def.id + ' kind=' + def.kind + ' titleFn=' + (typeof def.title) + ' guide=' + Array.isArray(def.guide) + ' guideIcon=' + (typeof (def.guide && def.guide[0] && def.guide[0].icon)));
        check(def.title() === 'GitHub', 'tab title thunk must return GitHub');
        check(def.guide[0].title() && def.guide[0].description(), 'guide title/description thunks must return text');
        return () => {};
      },
    },
  };
  exports.apply(ctx);
  console.log(calls.join('\n'));
  check(calls.some((c) => c.startsWith('register main github-lite')), 'main slot not registered');
  check(calls.some((c) => c.startsWith('register sidebar.panellist github-lite')), 'sidebar.panellist not registered');
  check(calls.some((c) => c.startsWith('register sidebar.right.pane.tab dsh-github-lite')), 'rightbar body not registered');
  check(calls.some((c) => c.includes('tabtype dsh-github-lite kind=github-lite')), 'rightbar tab type not registered');
  check(head.children.length === 1 && head.children[0].textContent.includes('--dsw-alias-bg-base'), 'styles not injected');
  // No raw hex colors in CSS (all colors must derive from theme tokens).
  const css = head.children[0].textContent;
  const hexes = css.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  check(hexes.length === 0, 'raw hex colors found in CSS: ' + hexes.slice(0, 5).join(','));
  console.log('client-sim OK · css', css.length, 'chars · registrations', calls.filter((c) => c.startsWith('register')).length);
} catch (err) {
  console.error('client-sim FAILED:', err && err.stack || err);
  process.exitCode = 1;
}
