import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { git } from '../src/git.ts';
import { tempDir } from './helpers.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (file: string, cwd: string, env: Record<string, string> = {}) =>
  spawnSync(process.execPath, [join(root, file)], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });

test('cli exits non-zero outside a git repository', () => {
  const r = run('src/cli.ts', tempDir());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Not inside a git repository/);
});

test('init registers the git purge alias', () => {
  const config = join(tempDir(), 'gitconfig');
  const r = run('scripts/init.ts', tempDir(), { GIT_CONFIG_GLOBAL: config });
  assert.equal(r.status, 0);
  assert.equal(git(root, 'config', '--file', config, 'alias.purge').out, `!node "${join(root, 'src/cli.ts')}"`);
});

test('init reports failures', () => {
  const r = run('scripts/init.ts', tempDir(), { GIT_CONFIG_GLOBAL: '/nonexistent/dir/gitconfig' });
  assert.equal(r.status, 1);
  assert.notEqual(r.stdout.trim(), '');
});
