import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve('dist');
const stage = path.resolve('offline-preview');
const zipPath = '/opt/cursor/artifacts/at-mobile-mechanics-offline.zip';
const base = '/at-mobile-mechanics/';

rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
cpSync(root, stage, { recursive: true });

const textExt = new Set(['.html', '.css', '.js', '.svg', '.txt', '.xml', '.json', '.webmanifest']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

for (const file of walk(stage)) {
  if (!textExt.has(path.extname(file))) continue;
  const rel = path.relative(stage, file);
  const depth = rel.split(path.sep).length - 1;
  const prefix = depth === 0 ? './' : '../'.repeat(depth);
  const source = readFileSync(file, 'utf8');
  const next = source.replace(/(?<![\w.])\/at-mobile-mechanics\//g, prefix);
  if (next !== source) writeFileSync(file, next);
  if (/(?<![\w.])\/at-mobile-mechanics\//.test(next)) {
    throw new Error(`still has a root-absolute production path: ${rel}`);
  }
}

const index = readFileSync(path.join(stage, 'index.html'), 'utf8');
if (!index.includes('./_astro/') && !index.includes('href="./')) {
  throw new Error('homepage links were not rewritten to relative paths');
}

rmSync(zipPath, { force: true });
const zip = spawnSync('zip', ['-r', '-q', zipPath, '.'], { cwd: stage });
if (zip.status !== 0) {
  throw new Error(zip.stderr?.toString() || 'zip failed');
}
console.log(zipPath);
