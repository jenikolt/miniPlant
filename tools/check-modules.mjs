// MINIPLANT — module-size guard: every JS file is a semantic unit <= 800 lines.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targets = [];
async function walk(dir) {
  for (const name of await readdir(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === 'miniplant-standalone.html' || name === '.npm-cache' || name.startsWith('.')) continue;
    const full = path.join(dir, name);
    const st = await stat(full);
    if (st.isDirectory()) await walk(full);
    else if (/\.(js|mjs|css|html)$/.test(name)) targets.push(full);
  }
}
await walk(ROOT);
let bad = 0;
const rows = [];
for (const file of targets.sort()) {
  const text = await readFile(file, 'utf8');
  const lines = text.split(/\r?\n/).length;
  const bytes = Buffer.byteLength(text, 'utf8');
  const approxTokens = Math.round(bytes / 3.6);
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  rows.push({ rel, lines, bytes, approxTokens });
  if (/\.m?js$/.test(file) && (lines > 800 || approxTokens > 30000)) bad += 1;
}
const pad = (s, n) => String(s).padEnd(n);
console.log(pad('file', 44), pad('lines', 7), pad('KB', 7), '~tokens');
for (const r of rows) {
  const flag = /\.m?js$/.test(r.rel) && (r.lines > 800 || r.approxTokens > 30000) ? '  <-- OVER LIMIT' : '';
  console.log(pad(r.rel, 44), pad(r.lines, 7), pad((r.bytes / 1024).toFixed(1), 7), r.approxTokens + flag);
}
const js = rows.filter((r) => /\.m?js$/.test(r.rel));
const totalLines = js.reduce((a, r) => a + r.lines, 0);
console.log('\nJS files: ' + js.length + ' | total lines: ' + totalLines + ' | limit: 800 lines / 30k tokens per file');
if (bad) { console.error('FAIL: ' + bad + ' JS file(s) exceed the semantic size limit.'); process.exitCode = 1; }
else console.log('OK: all JS modules are within the size limit.');
