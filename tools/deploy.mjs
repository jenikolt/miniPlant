// MINIPLANT — publishes the site files to the gh-pages branch of origin (GitHub Pages source).
// Usage: npm run deploy   (builds first; the working tree and current branch stay untouched)
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = ['index.html', 'miniplant-standalone.html', 'manifest.webmanifest', 'sw.js', 'css', 'dist', 'assets/fonts', 'assets/icons'];
const tmp = await mkdtemp(path.join(os.tmpdir(), 'miniplant-deploy-'));
const env = { ...process.env, GIT_INDEX_FILE: path.join(tmp, 'index') }; // separate index
const git = (...args) => execFileSync('git', args, { cwd: ROOT, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
try {
  git('add', '--', ...SITE);
  await writeFile(path.join(tmp, 'empty'), '');
  const empty = git('hash-object', '-w', path.join(tmp, 'empty'));
  git('update-index', '--add', '--cacheinfo', '100644,' + empty + ',.nojekyll');
  const tree = git('write-tree');
  const remote = git('ls-remote', 'origin', 'refs/heads/gh-pages').split(/\s/)[0];
  if (remote) git('fetch', '--quiet', 'origin', 'gh-pages');
  if (remote && git('rev-parse', remote + '^{tree}') === tree) {
    console.log('gh-pages is up to date.');
  } else {
    const parent = remote ? ['-p', remote] : [];
    const commit = git('commit-tree', tree, ...parent, '-m', 'Deploy ' + git('rev-parse', '--short', 'HEAD'));
    git('push', 'origin', commit + ':refs/heads/gh-pages');
    console.log('Published ' + commit.slice(0, 7) + ' to gh-pages.');
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
