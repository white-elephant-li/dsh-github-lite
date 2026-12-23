#!/usr/bin/env node
/**
 * Zero-dependency client bundler.
 * Concatenates client/*.js (sorted by name, one shared factory scope) and inlines
 * client/styles.css into a single CommonJS-free bundle for DSH's __ModuleLoader__.
 * No transpiler, no minifier, no node_modules.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const OUT = path.join(ROOT, 'client.js');

const jsFiles = fs.readdirSync(CLIENT_DIR).filter((f) => f.endsWith('.js')).sort();
if (!jsFiles.length) throw new Error('client/*.js not found');
const css = fs.readFileSync(path.join(CLIENT_DIR, 'styles.css'), 'utf8');
const parts = jsFiles.map((f) => `\n/* ---- ${f} ---- */\n` + fs.readFileSync(path.join(CLIENT_DIR, f), 'utf8'));
const source = parts.join('\n');
if (!source.includes('__GHL_STYLES__')) throw new Error('style placeholder missing in client/00-core.js');
if (/^\s*(import|export)\s/m.test(source)) throw new Error('client sources must not use ESM import/export (single factory scope)');
const bundle = source.replace('__GHL_STYLES__', () => JSON.stringify(css));

fs.writeFileSync(OUT, bundle, 'utf8');

// Syntax check (node --check parses without executing the browser code).
execFileSync(process.execPath, ['--check', OUT], { stdio: 'inherit' });

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log(`[build-client] client.js ${kb(Buffer.byteLength(bundle))} (js ${kb(Buffer.byteLength(source))} + css ${kb(Buffer.byteLength(css))}) · ${jsFiles.length} parts:`);
for (const f of jsFiles) console.log('  · ' + f + ' (' + kb(fs.statSync(path.join(CLIENT_DIR, f)).size) + ')');
