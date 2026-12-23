// Dev-only: copies the DSH-bundled React chunks needed by the local preview harness.
// Run with Electron as Node so the path inside app.asar is readable:
//   ELECTRON_RUN_AS_NODE=1 <DeepSeek Harness.exe> test/preview/prep.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const app = process.env.DSH_APP_ASAR || 'C:/Users/39002/AppData/Local/Programs/DeepSeekHarness/resources/app.asar';
const src = path.join(app, 'dsh/node_modules/@deepseek-ai/dsh-client-ui-react/lib');
const dst = path.join(here, '..', '.tmp-preview', 'react');
fs.mkdirSync(dst, { recursive: true });
const files = ['client.js', 'client.rolldown-runtime.js', 'client.react.js', 'client.react-dom.js', 'client.react-dom-client.js'];
for (const f of files) {
  const s = fs.readFileSync(path.join(src, f));
  fs.writeFileSync(path.join(dst, f), s);
  const text = s.toString('utf8');
  const specs = [...new Set([...text.matchAll(/require\((["'])([^"']+)\1\)/g)].map((m) => m[2]))].filter((x) => x.length < 70 && !x.includes('production') && !x.includes('development'));
  console.log(f.padEnd(30), String(s.length).padStart(8), 'specs:', specs.slice(0, 14).join(' | '));
}
console.log('copied to', path.resolve(dst));
