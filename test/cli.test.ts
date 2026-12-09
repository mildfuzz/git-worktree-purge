import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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

test('build emits runnable JavaScript in dist', () => {
  assert.equal(run('scripts/build.ts', root).status, 0);
  const r = run('dist/cli.js', tempDir());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Not inside a git repository/);
});
