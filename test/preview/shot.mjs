// Dev-only headless-browser driver for the preview harness (zero npm dependencies: Edge + raw CDP).
// Usage: node test/preview/shot.mjs [scenario-name-filter ...]
// Writes PNG screenshots to test/.tmp-preview/shots/ and prints console errors per scenario.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const outDir = path.join(root, 'test', '.tmp-preview', 'shots');
fs.mkdirSync(outDir, { recursive: true });
const EDGE = process.env.GHL_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.GHL_PREVIEW_URL || 'http://127.0.0.1:54799';
const filters = process.argv.slice(2);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; this.handlers = new Map(); ws.onmessage = (ev) => this.onMessage(JSON.parse(ev.data)); }
  onMessage(m) {
    if (m.id && this.pending.has(m.id)) { const { resolve, reject } = this.pending.get(m.id); this.pending.delete(m.id); if (m.error) reject(new Error(m.error.message + ' ' + (m.error.data || ''))); else resolve(m.result); return; }
    if (m.method) { this.events.push(m); const h = this.handlers.get(m.method); if (h) h(m.params); }
  }
  send(method, params = {}) { const id = ++this.id; return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  on(method, fn) { this.handlers.set(method, fn); }
}

async function launch() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ghl-edge-'));
  const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const proc = spawn(EDGE, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let buf = '';
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Edge did not report a debugging port: ' + buf.slice(-400))), 20000);
    proc.stderr.on('data', (d) => { buf += d.toString(); const m = buf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//); if (m) { clearTimeout(timer); resolve(Number(m[1])); } });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error('Edge exited early: ' + code + ' ' + buf.slice(-300))); });
  });
  let page = null;
  for (let i = 0; i < 40 && !page; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); page = list.find((t) => t.type === 'page'); } catch { /* not ready */ }
    if (!page) await sleep(150);
  }
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('CDP ws failed')); });
  const cdp = new CDP(ws);
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable');
  return { proc, cdp, ws, profile };
}

async function evaluate(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate failed: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
  return r.result && r.result.value;
}
async function waitFor(cdp, expr, timeout = 12000, label = expr) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate(cdp, expr)) return true; } catch { /* navigation in flight */ }
    await sleep(130);
  }
  throw new Error('timeout waiting for ' + label);
}
function clickTextJs(scopeSel, text) {
  return `(() => { const scope = ${scopeSel ? `document.querySelector(${JSON.stringify(scopeSel)})` : 'document'}; if (!scope) return 'NO_SCOPE'; const els = [...scope.querySelectorAll('button, a, [role=tab]')]; const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim(); const el = els.find((e) => norm(e.textContent).includes(${JSON.stringify(text)}) && e.getClientRects().length > 0); if (!el) return 'NOT_FOUND: ' + ${JSON.stringify(text)} + ' in ' + ${JSON.stringify(scopeSel || 'document')}; el.click(); return 'clicked:' + norm(el.textContent).slice(0, 50); })()`;
}
function findTextJs(scopeSel, text) {
  return `(() => { const scope = ${scopeSel ? `document.querySelector(${JSON.stringify(scopeSel)})` : 'document'}; if (!scope) return null; const els = [...scope.querySelectorAll('button, a, [role=tab]')]; const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim(); const el = els.find((e) => norm(e.textContent).includes(${JSON.stringify(text)}) && e.getClientRects().length > 0); return el || null; })()`;
}

async function runScenario(boot, sc) {
  const { cdp } = boot;
  const errors = [];
  // fresh event sink per scenario
  const startEvt = cdp.events.length;
  const width = sc.width || 1400; const height = sc.height || 920;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const url = BASE + '/' + (sc.url || '');
  const loaded = new Promise((resolve) => { cdp.on('Page.loadEventFired', resolve); setTimeout(resolve, 15000); });
  await cdp.send('Page.navigate', { url });
  await loaded;
  await waitFor(cdp, 'window.__ghlReady === true', 15000, 'harness ready');
  if (!sc.url || !sc.url.includes('view=rightbar')) {
    await waitFor(cdp, '!!document.querySelector(".ghl-stats")', 30000, 'dashboard data');
    await sleep(500);
  } else {
    await waitFor(cdp, '!!document.querySelector(".ghl-gitcard, .ghl-choose-card")', 30000, 'rightbar data');
    await sleep(350);
  }
  if (sc.steps && sc.steps[0] && sc.steps[0].waitFor) await waitFor(cdp, `!!document.querySelector(${JSON.stringify(sc.steps[0].waitFor)})`, 15000, sc.steps[0].waitFor);
  for (const step of (sc.steps || [])) {
    if (step.waitFor) { await waitFor(cdp, `!!document.querySelector(${JSON.stringify(step.waitFor)})`, step.timeout || 15000, step.waitFor); }
    if (step.wait) await sleep(step.wait);
    if (step.click) { const r = await evaluate(cdp, `(() => { const e = document.querySelector(${JSON.stringify(step.click)}); if (!e) return 'NOT_FOUND'; e.click(); return 'ok'; })()`); if (r !== 'ok') throw new Error('click ' + step.click + ' -> ' + r); }
    if (step.clickText) { const r = await evaluate(cdp, clickTextJs(step.scope || null, step.clickText)); if (!String(r).startsWith('clicked')) throw new Error('clickText ' + step.clickText + ' -> ' + r); }
    if (step.eval) { const r = await evaluate(cdp, step.eval); if (step.expect !== undefined && r !== step.expect) throw new Error('eval expected ' + step.expect + ' got ' + r); if (step.log) console.log('   eval:', r); }
    if (step.shot) {
      await sleep(step.settle == null ? 250 : step.settle);
      const params = { format: 'png', fromSurface: true };
      if (step.full) {
        const m = await cdp.send('Page.getLayoutMetrics');
        const cs = m.cssContentSize || m.contentSize;
        params.clip = { x: 0, y: 0, width: cs.width, height: Math.min(cs.height, 4000), scale: 1 };
        params.captureBeyondViewport = true;
      }
      const r = await cdp.send('Page.captureScreenshot', params);
      fs.writeFileSync(path.join(outDir, step.shot + '.png'), Buffer.from(r.data, 'base64'));
      console.log('   shot', step.shot + '.png');
    }
    if (step.shotSelector) {
      await sleep(200);
      const box = await evaluate(cdp, `(() => { const e = document.querySelector(${JSON.stringify(step.shotSelector)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth - Math.max(0, r.x)), height: Math.min(r.height, innerHeight - Math.max(0, r.y)) }; })()`);
      if (!box) throw new Error('shotSelector not found: ' + step.shotSelector);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, clip: { ...box, scale: 1 } });
      fs.writeFileSync(path.join(outDir, step.shotSelectorName + '.png'), Buffer.from(r.data, 'base64'));
      console.log('   shot', step.shotSelectorName + '.png', JSON.stringify(box));
    }
  }
  // collect console / exceptions
  for (const ev of cdp.events.slice(startEvt)) {
    if (ev.method === 'Runtime.exceptionThrown') { const d = ev.params.exceptionDetails; errors.push('EXCEPTION: ' + (d.exception && d.exception.description || d.text)); }
    if (ev.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(ev.params.type)) errors.push('CONSOLE ' + ev.params.type + ': ' + ev.params.args.map((a) => a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' ').slice(0, 500));
    if (ev.method === 'Log.entryAdded' && ['error', 'warning'].includes(ev.params.entry.level)) errors.push('LOG ' + ev.params.entry.level + ': ' + ev.params.entry.text.slice(0, 300));
  }
  const harnessErrors = await evaluate(cdp, 'window.__ghl && window.__ghl.errors').catch(() => []);
  if (harnessErrors && harnessErrors.length) errors.push(...harnessErrors.map((e) => 'HARNESS: ' + e));
  return errors;
}

const scenarios = [
  { name: 'dash-overview', url: '?view=dashboard', steps: [{ wait: 1200, shot: 'dash-overview', full: true }] },
  { name: 'dash-workspaces', url: '?view=dashboard', steps: [{ wait: 800, clickText: '工作区', scope: '.ghl-dashtabs' }, { wait: 400, shot: 'dash-workspaces' }] },
  { name: 'dash-pulls', url: '?view=dashboard', steps: [{ wait: 800, clickText: 'Pull Requests', scope: '.ghl-dashtabs' }, { wait: 300, shot: 'dash-pulls' }] },
  { name: 'dash-pr-modal', url: '?view=dashboard', steps: [{ wait: 800, clickText: 'Pull Requests', scope: '.ghl-dashtabs' }, { wait: 300, click: '.ghl-row' }, { waitFor: '.ghl-modal .ghl-pr-body' }, { wait: 650, shot: 'dash-pr-modal' }] },
  { name: 'dash-issues', url: '?view=dashboard', steps: [{ wait: 800, clickText: 'Issues', scope: '.ghl-dashtabs' }, { wait: 300, shot: 'dash-issues' }] },
  { name: 'dash-issue-modal', url: '?view=dashboard', steps: [{ wait: 800, clickText: 'Issues', scope: '.ghl-dashtabs' }, { wait: 300, click: '.ghl-row' }, { waitFor: '.ghl-modal .ghl-issue-content' }, { wait: 500, shot: 'dash-issue-modal' }] },
  { name: 'dash-repos', url: '?view=dashboard', steps: [{ wait: 800, clickText: '仓库', scope: '.ghl-dashtabs' }, { wait: 300, shot: 'dash-repos' }] },
  { name: 'dash-orgs', url: '?view=dashboard', steps: [{ wait: 800, clickText: '组织', scope: '.ghl-dashtabs' }, { wait: 900, shot: 'dash-orgs' }] },
  { name: 'dash-org-detail', url: '?view=dashboard', steps: [{ wait: 800, clickText: '组织', scope: '.ghl-dashtabs' }, { wait: 900, click: '.ghl-org-card' }, { wait: 1000, shot: 'dash-org-detail', full: true }] },
  { name: 'dash-search', url: '?view=dashboard', steps: [{ wait: 700, eval: `(() => { const i = document.querySelector('.ghl-search input'); if (!i) return 'no-input'; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(i, 'zz-no-match'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok'; })()`, expect: 'ok' }, { wait: 250, shot: 'dash-search-empty' }] },
  { name: 'dash-settings', url: '?view=dashboard', steps: [{ wait: 800, clickText: '设置' }, { waitFor: '.ghl-settings' }, { wait: 350, shot: 'dash-settings' }] },
  { name: 'dash-settings-guard', url: '?view=dashboard', steps: [{ wait: 800, clickText: '设置' }, { waitFor: '.ghl-settings' }, { clickText: '审核与权限' }, { wait: 300, shot: 'dash-settings-guard' }] },
  { name: 'dash-settings-cli', url: '?view=dashboard', steps: [{ wait: 800, clickText: '设置' }, { waitFor: '.ghl-settings' }, { clickText: 'GitHub CLI', scope: '.ghl-settings-nav' }, { wait: 300, shot: 'dash-settings-cli' }] },
  { name: 'dash-settings-audit', url: '?view=dashboard', steps: [{ wait: 800, clickText: '设置' }, { waitFor: '.ghl-settings' }, { clickText: '操作记录', scope: '.ghl-settings-nav' }, { wait: 300, shot: 'dash-settings-audit' }] },
  { name: 'dash-help', url: '?view=dashboard', steps: [{ wait: 800, clickText: '使用指南' }, { waitFor: '.ghl-help-content' }, { wait: 300, shot: 'dash-help' }] },
  { name: 'dash-help-tools', url: '?view=dashboard', steps: [{ wait: 800, clickText: '使用指南' }, { waitFor: '.ghl-help-content' }, { clickText: '工具速查', scope: '.ghl-help-tabs' }, { wait: 250, shot: 'dash-help-tools' }] },
  { name: 'dash-audit', url: '?view=dashboard', steps: [{ wait: 800, clickText: '操作记录' }, { waitFor: '.ghl-audit-list' }, { wait: 350, shot: 'dash-audit' }] },
  { name: 'dash-audit-detail', url: '?view=dashboard', steps: [{ wait: 800, clickText: '操作记录' }, { waitFor: '.ghl-audit-row' }, { click: '.ghl-audit-row .ghl-iconbtn' }, { wait: 250, shot: 'dash-audit-detail' }] },
  { name: 'dash-dark', url: '?view=dashboard&theme=dark', steps: [{ wait: 1200, shot: 'dash-dark' }] },
  { name: 'dash-narrow', url: '?view=dashboard', width: 760, height: 900, steps: [{ wait: 1200, shot: 'dash-narrow', full: true }] },
  { name: 'right-choose', url: '?view=rightbar', width: 380, height: 900, steps: [{ waitFor: '.ghl-choose-card' }, { wait: 300, shot: 'right-choose', full: true }] },
  { name: 'right-git', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { wait: 500, shot: 'right-git', full: true }] },
  { name: 'right-branch', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { click: '.ghl-branch-btn' }, { wait: 300, shot: 'right-branch' }] },
  { name: 'right-changes', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: '未提交', scope: '.ghl-side-tabs' }, { wait: 300, shot: 'right-changes', full: true }] },
  { name: 'right-prs', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: 'PR', scope: '.ghl-side-tabs' }, { wait: 400, shot: 'right-prs', full: true }] },
  { name: 'right-pr-modal', url: '?view=rightbar&repo=dsh-github-lite', width: 1200, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: 'PR', scope: '.ghl-side-tabs' }, { wait: 350, click: '.ghl-side-row' }, { waitFor: '.ghl-modal .ghl-pr-body' }, { wait: 600, shot: 'right-pr-modal' }] },
  { name: 'right-issues', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: 'Issues', scope: '.ghl-side-tabs' }, { wait: 400, shot: 'right-issues', full: true }] },
  { name: 'right-actions', url: '?view=rightbar&repo=dsh-github-lite', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: 'Actions', scope: '.ghl-side-tabs' }, { wait: 400, shot: 'right-actions', full: true }] },
  { name: 'right-run-modal', url: '?view=rightbar&repo=dsh-github-lite', width: 1100, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { clickText: 'Actions', scope: '.ghl-side-tabs' }, { wait: 350, click: '.ghl-side-row' }, { waitFor: '.ghl-run-content' }, { wait: 500, shot: 'right-run-modal' }, { clickText: '提取失败日志', scope: '.ghl-run-log' }, { wait: 1200, shot: 'right-run-log' }] },
  { name: 'right-commit-modal', url: '?view=rightbar&repo=dsh-github-lite', width: 1100, height: 900, steps: [{ waitFor: '.ghl-commit-row' }, { click: '.ghl-commit-row' }, { waitFor: '.ghl-commit-content' }, { wait: 500, shot: 'right-commit-modal' }] },
  { name: 'diag-commit', url: '?view=rightbar&repo=dsh-github-lite', width: 1100, height: 900, steps: [{ waitFor: '.ghl-commit-row' }, { click: '.ghl-commit-row' }, { wait: 3000, eval: "document.querySelector('.ghl-modal') ? document.querySelector('.ghl-modal').innerText.slice(0,400) : 'NOMODAL'", log: true }, { shot: 'diag-commit' }] },
  { name: 'right-dark', url: '?view=rightbar&repo=dsh-github-lite&theme=dark', width: 380, height: 900, steps: [{ waitFor: '.ghl-gitcard' }, { wait: 500, shot: 'right-dark', full: true }] },
];

const selected = scenarios.filter((s) => !filters.length || filters.some((f) => s.name.includes(f)));
if (!selected.length) { console.error('no scenarios matched', filters); process.exit(1); }
const boot = await launch();
let failed = 0;
for (const sc of selected) {
  try {
    const errors = await runScenario(boot, sc);
    if (errors.length) { console.log('  ! ' + sc.name + ' console issues:'); for (const e of [...new Set(errors)].slice(0, 10)) console.log('     ' + e.replace(/\s+/g, ' ').slice(0, 420)); }
    else console.log('  ok ' + sc.name);
  } catch (err) {
    failed++;
    console.log('  FAILED ' + sc.name + ': ' + (err && err.message || err));
    try {
      for (const ev of boot.cdp.events.slice(-60)) {
        if (ev.method === 'Runtime.exceptionThrown') { const d = ev.params.exceptionDetails; console.log('     EXC:', String(d.exception && d.exception.description || d.text).split('\n').slice(0, 6).join(' | ').slice(0, 700)); }
        if (ev.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(ev.params.type)) console.log('     console.' + ev.params.type + ':', ev.params.args.map((a) => a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' ').slice(0, 700));
        if (ev.method === 'Log.entryAdded' && ['error', 'warning'].includes(ev.params.entry.level)) console.log('     log.' + ev.params.entry.level + ':', ev.params.entry.text.slice(0, 300), ev.params.entry.url || '');
      }
      console.log('     probe:', await evaluate(boot.cdp, `JSON.stringify({ regs: window.__GHL_REGS__ ? Object.keys(window.__GHL_REGS__) : null, ready: window.__ghlReady, ghl: !!window.__ghl, root: document.getElementById('root') && document.getElementById('root').innerHTML.length, scripts: [...document.scripts].map(s => s.src.split('/').slice(-1)[0]) })`));
    } catch (e2) { console.log('     diag failed', e2 && e2.message); }
    // one diagnostic screenshot on failure
    try { const r = await boot.cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync(path.join(outDir, 'FAILED-' + sc.name + '.png'), Buffer.from(r.data, 'base64')); console.log('     saved FAILED-' + sc.name + '.png'); const html = await evaluate(boot.cdp, 'document.body.innerText.slice(0, 600)'); console.log('     body:', String(html).replace(/\s+/g, ' ').slice(0, 500)); } catch { /* ignore */ }
  }
}
try { boot.ws.close(); } catch { /* ignore */ }
try { boot.proc.kill(); } catch { /* ignore */ }
await sleep(400);
try { fs.rmSync(boot.profile, { recursive: true, force: true }); } catch { /* ignore */ }
console.log(failed ? `DONE with ${failed} failed scenario(s)` : 'DONE all scenarios passed');
process.exit(failed ? 2 : 0);
