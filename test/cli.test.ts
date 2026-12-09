import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { tempDir } from './helpers.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (file: string, cwd: string) => spawnSync(process.execPath, [join(root, file)], { cwd, encoding: 'utf8' });

test('cli exits non-zero outside a git repository', () => {
  const r = run('src/cli.ts', tempDir());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Not inside a git repository/);
});

test('committed dist is up to date and runnable', () => {
  const snapshot = () => readdirSync(join(root, 'dist')).map((f) => readFileSync(join(root, 'dist', f), 'utf8'));
  const before = snapshot();
  assert.equal(run('scripts/build.ts', root).status, 0);
  assert.deepEqual(before, snapshot(), 'dist/ was stale: it has now been rebuilt, commit it');
  const r = run('dist/cli.js', tempDir());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Not inside a git repository/);
});
