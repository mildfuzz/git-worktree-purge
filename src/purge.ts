import type * as clack from '@clack/prompts';
import { defaultBase, git, listBranches, listWorktrees, type Result, type Worktree } from './git.ts';

export type Ui = Pick<typeof clack, 'intro' | 'outro' | 'log' | 'confirm' | 'multiselect'>;

interface Removed {
  worktrees: number;
  branches: number;
}

export async function purge(ui: Ui, cwd: string): Promise<number> {
  ui.intro('git purge');
  if (!git(cwd, 'rev-parse', '--git-dir').ok) return fail(ui, 'Not inside a git repository.');
  git(cwd, 'worktree', 'prune');
  const worktrees = listWorktrees(cwd);
  if (worktrees.length < 2) return fail(ui, 'No linked worktrees found.');

  const [main] = worktrees;
  pullAll(ui, worktrees);
  const base = defaultBase(main);
  const keep = new Set([base.replace(/^origin\//, ''), main.branch]);
  const removed: Removed = { worktrees: 0, branches: 0 };
  await removeMerged(ui, main.path, base, keep, removed);
  await removeSelectedWorktrees(ui, main.path, keep, removed);
  await removeSelectedBranches(ui, main.path, keep, removed);
  summarise(ui, main.path, removed);
  ui.outro('Done');
  return 0;
}

function fail(ui: Ui, message: string): number {
  ui.log.error(message);
  ui.outro('Nothing purged');
  return 1;
}

function pullAll(ui: Ui, worktrees: Worktree[]): void {
  for (const { path, branch } of worktrees.filter((w) => w.branch)) {
    const r = git(path, 'pull', '--ff-only', '--quiet');
    if (r.ok) ui.log.success(`Up to date: ${branch}`);
    else ui.log.warn(`Could not fast-forward ${branch}: ${r.err}`);
  }
}

async function removeMerged(ui: Ui, root: string, base: string, keep: Set<string>, removed: Removed): Promise<void> {
  const branches = listBranches(root, '--merged', base).filter((b) => !keep.has(b));
  if (!branches.length) return ui.log.info(`No branches fully merged into ${base}.`);
  const trees = listWorktrees(root).filter((w) => branches.includes(w.branch));
  const list = [...trees.map((w) => `worktree ${w.path}`), ...branches.map((b) => `branch ${b}`)];
  ui.log.info(`Fully merged into ${base}:\n${list.join('\n')}`);
  const ok = await ui.confirm({ message: `Remove these ${list.length} merged items?` });
  if (ok !== true) return ui.log.info('Kept merged branches and worktrees.');
  remove(ui, root, trees.map((w) => w.path), branches, [], removed);
}

async function removeSelectedWorktrees(ui: Ui, root: string, keep: Set<string>, removed: Removed): Promise<void> {
  const trees = listWorktrees(root).slice(1);
  if (!trees.length) return ui.log.info('No linked worktrees left to review.');
  const picked = await ui.multiselect({
    message: 'Step 1/2: select worktrees to remove, with their branches (none selected = skip; unmerged work will be lost)',
    options: trees.map((w) => ({ value: w.path, label: w.path, hint: w.branch || 'detached' })),
    required: false,
  });
  const selected = Array.isArray(picked) ? picked : [];
  for (const w of trees.filter((t) => selected.includes(t.path))) {
    const branches = w.branch && !keep.has(w.branch) ? [w.branch] : [];
    remove(ui, root, [w.path], branches, ['--force'], removed);
  }
}

async function removeSelectedBranches(ui: Ui, root: string, keep: Set<string>, removed: Removed): Promise<void> {
  const options = listBranches(root)
    .filter((b) => !keep.has(b))
    .map((b) => ({ value: b, label: b, hint: worktreeOf(root, b) ?? 'no worktree' }));
  if (!options.length) return ui.log.info('No branches left to review.');
  const picked = await ui.multiselect({
    message: 'Step 2/2: select branches to remove, with their worktrees (none selected = skip; unmerged work will be lost)',
    options,
    required: false,
  });
  const selected = Array.isArray(picked) ? picked : [];
  for (const b of selected) {
    const path = worktreeOf(root, b);
    if (path) ui.log.warn(`Also removing worktree ${path} because branch ${b} is being removed.`);
    remove(ui, root, path ? [path] : [], [b], ['--force'], removed);
  }
}

function worktreeOf(root: string, branch: string): string | undefined {
  return listWorktrees(root).find((w, i) => i > 0 && w.branch === branch)?.path;
}

function remove(ui: Ui, root: string, paths: string[], branches: string[], force: string[], removed: Removed): void {
  for (const p of paths) {
    if (report(ui, git(root, 'worktree', 'remove', ...force, p), `worktree ${p}`)) removed.worktrees++;
  }
  for (const b of branches) {
    if (report(ui, git(root, 'branch', '-D', b), `branch ${b}`)) removed.branches++;
  }
}

function report(ui: Ui, r: Result, what: string): boolean {
  if (r.ok) ui.log.success(`Removed ${what}`);
  else ui.log.warn(`Could not remove ${what}: ${r.err}`);
  return r.ok;
}

function summarise(ui: Ui, root: string, removed: Removed): void {
  const trees = listWorktrees(root).map((w) => `  ${w.path} (${w.branch || 'detached'})`);
  const branches = listBranches(root).map((b) => `  ${b}`);
  ui.log.info(`Remaining worktrees (${trees.length}):\n${trees.join('\n')}`);
  ui.log.info(`Remaining branches (${branches.length}):\n${branches.join('\n')}`);
  ui.log.success(`Removed ${removed.worktrees} worktrees and ${removed.branches} branches.`);
}
