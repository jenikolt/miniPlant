// MINIPLANT — offline build: bundles the modular ES sources into one classic IIFE script
// and generates a single-file portable HTML (fonts, CSS and JS inlined).
// Usage: npm run build   → dist/miniplant.bundle.js + miniplant-standalone.html
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const read = (p) => readFile(path.join(ROOT, p), 'utf8');

await mkdir(DIST, { recursive: true });
const result = await build({
  absWorkingDir: ROOT,
  entryPoints: ['js/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  // Baked maps and models live inside the bundle: file:// blocks fetch() and taints textures.
  loader: { '.webp': 'dataurl', '.glb': 'binary' },
  outfile: 'dist/miniplant.bundle.js',
  logLevel: 'warning',
});
if (result.errors.length) { console.error(result.errors); process.exit(1); }
const bundle = await read('dist/miniplant.bundle.js');

// --- single-file portable HTML ------------------------------------------------
let index = await read('index.html');
let css = '';
for (const file of ['fonts.css', 'base.css', 'hud.css', 'responsive.css']) {
  let text = await read('css/' + file);
  if (file === 'fonts.css') {
    const fontDir = path.join(ROOT, 'assets', 'fonts');
    const available = new Set(await readdir(fontDir));
    const fontData = new Map();
    for (const name of available) fontData.set(name, (await readFile(path.join(fontDir, name))).toString('base64'));
    text = text.replace(/url\('\.\.\/assets\/fonts\/([^']+)'\)/g, (m, name) => {
      if (!available.has(name)) throw new Error('Missing font: ' + name);
      return "url('data:font/woff2;base64," + fontData.get(name) + "')";
    });
  }
  css += '\n/* ===== ' + file + ' ===== */\n' + text;
}

// The single file is not installable: drop the manifest and icon links.
index = index.replace(/^[ \t]*<link rel="(?:manifest|apple-touch-icon)"[^>]*\/>\r?\n/gm, '');
// Remove external stylesheet links; inline merged CSS.
index = index.replace(/^[ \t]*<link rel="stylesheet"[^>]*\/>\r?\n/gm, '');
// Function replacers: minified code may contain "$&", which a plain replacement string would expand.
index = index.replace('</head>', () => '  <!-- Inlined styles (fonts as data URIs) -->\n  <style>\n' + css.replace(/<\/style/gi, '<\\/style') + '\n  </style>\n</head>');
// Replace the classic bundle tag (and its comment) with the inline bundle.
index = index.replace(/^[ \t]*<!-- Classic IIFE bundle:[^\n]*-->\r?\n/m, '');
index = index.replace(/<script src="\.\/dist\/miniplant\.bundle\.js" defer><\/script>/, () => '<script>\n' + bundle.replace(/<\/script/gi, '<\\/script') + '\n</script>');
const leftovers = index.match(/(?:href|src)="\.\/(?:css|js|dist|node_modules|assets)\/|href="\.\/manifest/g);
if (leftovers) throw new Error('Standalone still references local files: ' + leftovers.join(', '));
await writeFile(path.join(ROOT, 'miniplant-standalone.html'), index, 'utf8');

// --- service worker: precache list + content hash --------------------------------
const list = async (dir, ext) => (await readdir(path.join(ROOT, dir))).filter((n) => n.endsWith(ext)).sort().map((n) => './' + dir + '/' + n);
const files = ['./', './manifest.webmanifest', './dist/miniplant.bundle.js',
  ...await list('css', '.css'), ...await list('assets/fonts', '.woff2'), ...await list('assets/icons', '.png')];
const template = await read('tools/sw.template.js');
const hash = createHash('sha256').update(template);
for (const file of files) hash.update(file).update(await readFile(path.join(ROOT, file === './' ? 'index.html' : file)));
const version = hash.digest('hex').slice(0, 12);
await writeFile(path.join(ROOT, 'sw.js'), template
  .replace('// MINIPLANT service worker. Source: tools/sw.template.js; sw.js is', '// MINIPLANT service worker. DO NOT EDIT: source is tools/sw.template.js, this file is')
  .replace('__VERSION__', version).replace('__FILES__', () => JSON.stringify(files, null, 2)), 'utf8');

const kb = (n) => (n / 1024).toFixed(0) + ' KB';
console.log('Built dist/miniplant.bundle.js  ' + kb(Buffer.byteLength(bundle)));
console.log('Built miniplant-standalone.html ' + kb(Buffer.byteLength(index)) + '  (single file, zero dependencies)');
console.log('Built sw.js                     ' + files.length + ' files, version ' + version);
console.log('Open either one by double-click: no server needed.');
