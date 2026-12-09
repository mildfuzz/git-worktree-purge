import type * as clack from '@clack/prompts';
import { defaultBase, git, listBranches, listWorktrees, type Result, type Worktree } from './git.ts';

export type Ui = Pick<typeof clack, 'intro' | 'outro' | 'log' | 'confirm' | 'multiselect'>;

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
  await removeMerged(ui, main.path, base, keep);
  await removeSelected(ui, main.path, keep);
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

async function removeMerged(ui: Ui, root: string, base: string, keep: Set<string>): Promise<void> {
  const branches = listBranches(root, '--merged', base).filter((b) => !keep.has(b));
  if (!branches.length) return ui.log.info(`No branches fully merged into ${base}.`);
  const trees = listWorktrees(root).filter((w) => branches.includes(w.branch));
  const list = [...trees.map((w) => `worktree ${w.path}`), ...branches.map((b) => `branch ${b}`)];
  ui.log.info(`Fully merged into ${base}:\n${list.join('\n')}`);
  const ok = await ui.confirm({ message: `Remove these ${list.length} merged items?` });
  if (ok !== true) return ui.log.info('Kept merged branches and worktrees.');
  remove(ui, root, trees.map((w) => w.path), branches, []);
}

async function removeSelected(ui: Ui, root: string, keep: Set<string>): Promise<void> {
  const trees = listWorktrees(root).slice(1);
  const options = [
    ...trees.map((w) => ({ value: `worktree:${w.path}`, label: w.path, hint: w.branch || 'detached' })),
    ...listBranches(root)
      .filter((b) => !keep.has(b))
      .map((b) => ({ value: `branch:${b}`, label: b, hint: 'branch' })),
  ];
  if (!options.length) return ui.log.info('Nothing else to remove.');
  const picked = await ui.multiselect({
    message: 'Select worktrees and branches to remove (unmerged work will be lost)',
    options,
    required: false,
  });
  const selected = Array.isArray(picked) ? picked : [];
  const branches = selected.filter((v) => v.startsWith('branch:')).map((v) => v.slice('branch:'.length));
  const paths = new Set(selected.filter((v) => v.startsWith('worktree:')).map((v) => v.slice('worktree:'.length)));
  for (const w of trees.filter((t) => branches.includes(t.branch) && !paths.has(t.path))) {
    ui.log.warn(`Also removing worktree ${w.path} because branch ${w.branch} is being removed.`);
    paths.add(w.path);
  }
  remove(ui, root, [...paths], branches, ['--force']);
}

function remove(ui: Ui, root: string, paths: string[], branches: string[], force: string[]): void {
  for (const p of paths) report(ui, git(root, 'worktree', 'remove', ...force, p), `worktree ${p}`);
  for (const b of branches) report(ui, git(root, 'branch', '-D', b), `branch ${b}`);
}

function report(ui: Ui, r: Result, what: string): void {
  if (r.ok) ui.log.success(`Removed ${what}`);
  else ui.log.warn(`Could not remove ${what}: ${r.err}`);
}
