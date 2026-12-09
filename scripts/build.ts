// Compiles src/*.ts to dist/*.js using Node's built-in type stripping, so installs from git need no dev dependencies.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
mkdirSync(dist, { recursive: true });
for (const file of readdirSync(src)) {
  const js = stripTypeScriptTypes(readFileSync(new URL(file, src), 'utf8')).replaceAll(/(from '\.\/[^']+)\.ts'/g, "$1.js'");
  writeFileSync(new URL(file.replace(/\.ts$/, '.js'), dist), js);
}
