// After an upstream merge, put this fork's extra files back into sw.js and bump VERSION.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const EXTRA = [
  'css/folio-fork.css',
  'js/folio-fork.js',
  'js/i18n-zh.js',
  'js/flat-view.js',
  'js/fork-kit.js',
  'js/zh-reading.js',
  'js/page-layout.js',
  'js/pdf-enhance.js',
  'js/fork-keys.js',
  'js/sticky-notes.js',
  'js/md-export.js',
  'js/cloud-sync.js',
  'js/fork-fonts.js',
  'js/fork-papers.js',
  'js/fork-shelves.js',
];
const path = 'sw.js';
if (!existsSync(path)) {
  console.error('sw.js is missing');
  process.exit(1);
}

let src = readFileSync(path, 'utf8');
const filesMatch = src.match(/const FILES = (\[[\s\S]*?\]);/);
if (!filesMatch) {
  console.error('Could not find FILES in sw.js');
  process.exit(1);
}

const files = JSON.parse(filesMatch[1]);
for (const f of EXTRA) if (!files.includes(f)) files.push(f);
files.sort((a, b) => {
  if (a === './') return -1;
  if (b === './') return 1;
  return a.localeCompare(b);
});

const hash = createHash('sha256');
for (const f of files) {
  hash.update(f);
  if (f !== './' && existsSync(f)) hash.update(readFileSync(f));
}
const version = hash.digest('hex').slice(0, 12);

src = src.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`);
src = src.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(files)};`);
writeFileSync(path, src);
console.log('sw.js', version, 'files', files.length);
