import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { listBranches, listWorktrees } from '../src/git.ts';
import { purge } from '../src/purge.ts';
import { addWorktree, fakeUi, makeRepo, sh, tempDir } from './helpers.ts';

const has = (logs: string[], text: string) => logs.some((l) => l.includes(text));
const paths = (repo: string) => listWorktrees(repo).map((w) => w.path);

test('fails early outside a git repository', async () => {
  const ui = fakeUi();
  assert.equal(await purge(ui, tempDir()), 1);
  assert.ok(has(ui.logs, 'error: Not inside a git repository.'));
});

test('fails early when there are no linked worktrees', async () => {
  const ui = fakeUi();
  assert.equal(await purge(ui, makeRepo(false)), 1);
  assert.ok(has(ui.logs, 'error: No linked worktrees found.'));
});

test('pulls, removes merged items on confirm, then force-removes selections', async () => {
  const repo = makeRepo(true);
  const merged = addWorktree(repo, 'merged', '-b', 'feat-merged');
  sh(repo, 'branch', 'feat-done');
  const dirty = addWorktree(repo, 'dirty', '-b', 'feat-dirty');
  writeFileSync(join(dirty, 'untracked.txt'), 'x');
  const wip = addWorktree(repo, 'wip', '-b', 'feat-wip');
  sh(wip, 'commit', '-q', '--allow-empty', '-m', 'unmerged');
  sh(repo, 'branch', 'stray', 'feat-wip');
  const detached = addWorktree(repo, 'detached', '--detach');

  const ui = fakeUi({
    confirm: true,
    select: (values) => {
      assert.ok(values.includes(`worktree:${detached}`) && values.includes('branch:feat-wip'));
      assert.ok(!values.includes('branch:main'), 'base branch is protected');
      return ['branch:feat-wip', 'branch:stray', `worktree:${detached}`];
    },
  });
  assert.equal(await purge(ui, wip), 0);

  assert.ok(has(ui.logs, 'success: Up to date: main'));
  assert.ok(has(ui.logs, 'warn: Could not fast-forward feat-wip'));
  assert.ok(has(ui.logs, `success: Removed worktree ${merged}`));
  assert.ok(has(ui.logs, 'success: Removed branch feat-done'));
  assert.ok(has(ui.logs, `warn: Could not remove worktree ${dirty}`), 'dirty worktree is not forced');
  assert.ok(has(ui.logs, `warn: Also removing worktree ${wip} because branch feat-wip`));
  assert.deepEqual(paths(repo), [repo, dirty]);
  assert.deepEqual(listBranches(repo), ['feat-dirty', 'main']);
});

test('keeps everything when the user declines and cancels', async () => {
  const repo = makeRepo(false);
  const merged = addWorktree(repo, 'merged', '-b', 'feat-merged');
  const ui = fakeUi({ confirm: Symbol('cancel'), select: () => Symbol('cancel') });
  assert.equal(await purge(ui, repo), 0);
  assert.ok(has(ui.logs, 'Fully merged into main'), 'falls back to the main worktree branch');
  assert.ok(has(ui.logs, 'info: Kept merged branches and worktrees.'));
  assert.deepEqual(paths(repo), [repo, merged]);
});

test('reports when nothing is merged', async () => {
  const repo = makeRepo(false);
  const wip = addWorktree(repo, 'wip', '-b', 'feat-wip');
  sh(wip, 'commit', '-q', '--allow-empty', '-m', 'unmerged');
  const ui = fakeUi({ select: () => [] });
  assert.equal(await purge(ui, repo), 0);
  assert.ok(has(ui.logs, 'info: No branches fully merged into main.'));
  assert.deepEqual(ui.prompts, ['multiselect']);
  assert.deepEqual(paths(repo), [repo, wip]);
});

test('uses HEAD as base when the main worktree is detached and skips selection when nothing is left', async () => {
  const repo = makeRepo(false);
  sh(repo, 'switch', '-q', '--detach');
  addWorktree(repo, 'feature', '-b', 'feature');
  const ui = fakeUi({ confirm: true });
  assert.equal(await purge(ui, repo), 0);
  assert.ok(has(ui.logs, 'Fully merged into HEAD'));
  assert.ok(has(ui.logs, 'info: Nothing else to remove.'));
  assert.deepEqual(paths(repo), [repo]);
});
