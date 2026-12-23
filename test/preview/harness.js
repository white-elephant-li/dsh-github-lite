// Dev-only preview harness boot: materializes the DSH React chunks, runs the plugin's client factory
// with a fake Cordis context, and mounts either the dashboard or the right sidebar in isolation.
(function () {
  'use strict';
  const regs = window.__GHL_REGS__;
  const chunks = {};
  for (const k of Object.keys(regs)) {
    const r = regs[k];
    if (r && r.id === '@deepseek-ai/dsh-client-ui-react' && r.chunk) chunks['./' + r.chunk] = r;
  }
  const cache = {};
  function loadChunk(name) {
    if (Object.prototype.hasOwnProperty.call(cache, name)) return cache[name];
    const r = chunks[name];
    if (!r) throw new Error('missing React chunk ' + name);
    const module = { exports: {} };
    cache[name] = module.exports;
    const req = (spec) => {
      if (spec.startsWith('./')) return loadChunk(spec);
      throw new Error('chunk ' + name + ' requested unexpected module ' + spec);
    };
    const ret = r.factory(req);
    cache[name] = ret !== undefined ? ret : module.exports;
    return cache[name];
  }
  const React = loadChunk('./client.react.js');
  const ReactDOMClient = loadChunk('./client.react-dom-client.js');
  const ourReg = regs['dsh-github-lite::'];
  if (!ourReg) throw new Error('dsh-github-lite bundle did not register itself with __ModuleLoader__');
  const plugin = ourReg.factory((id) => {
    if (id === 'react') return React;
    throw new Error('plugin requested unexpected module ' + id);
  });

  const slotRegs = {};
  let tabDef = null;
  const effectLog = [];
  const ctx = {
    effect(fn, label) { try { const d = fn(); effectLog.push(label + ':' + typeof d); return d; } catch (err) { console.error('effect failed', label, err); throw err; } },
    slots: { inject(name, cb) { return cb(); }, register(reg, comp) { slotRegs[reg.name] = comp; return () => {}; } },
    sidebarRightTabs: { register(def) { tabDef = def; return () => {}; } },
  };
  plugin.apply(ctx);

  const q = new URLSearchParams(location.search);
  const view = q.get('view') || 'dashboard';
  const theme = q.get('theme') || 'light';
  document.documentElement.dataset.theme = theme;
  const CWD = 'D:\\AI\\workspace';
  const rootEl = document.getElementById('root');

  window.__ghl = { React, ReactDOMClient, slotRegs, tabDef, plugin, effectLog, CWD, errors: [] };
  window.addEventListener('error', (e) => window.__ghl.errors.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => window.__ghl.errors.push(String(e.reason && e.reason.message || e.reason)));

  if (view === 'rightbar') {
    document.body.classList.add('is-rightbar');
    const repo = q.get('repo');
    if (repo) localStorage.setItem('ghl:repo:s1:' + CWD, JSON.stringify(repo));
    else localStorage.removeItem('ghl:repo:s1:' + CWD);
    const Comp = slotRegs['sidebar.right.pane.tab'];
    const props = {
      sessionId: 's1',
      useSessions: (selector) => selector({ byId: { s1: { cwd: CWD } } }),
    };
    ReactDOMClient.createRoot(rootEl).render(React.createElement(Comp, props));
  } else {
    document.body.classList.add('is-dashboard');
    ReactDOMClient.createRoot(rootEl).render(React.createElement(slotRegs.main, null));
  }
  window.__ghlReady = true;
})();
