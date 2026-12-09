                                             
import { defaultBase, git, listBranches, listWorktrees,                            } from './git.js';

                                                                                           

                   
                    
                   
 

export async function purge(ui    , cwd        )                  {
  ui.intro('git purge');
  if (!git(cwd, 'rev-parse', '--git-dir').ok) return fail(ui, 'Not inside a git repository.');
  git(cwd, 'worktree', 'prune');
  const worktrees = listWorktrees(cwd);
  if (worktrees.length < 2) return fail(ui, 'No linked worktrees found.');

  const [main] = worktrees;
  pullAll(ui, worktrees);
  const base = defaultBase(main);
  const keep = new Set([base.replace(/^origin\//, ''), main.branch]);
  const removed          = { worktrees: 0, branches: 0 };
  await removeMerged(ui, main.path, base, keep, removed);
  await removeSelectedWorktrees(ui, main.path, keep, removed);
  summarise(ui, main.path, removed);
  ui.outro('Done');
  return 0;
}

function fail(ui    , message        )         {
  ui.log.error(message);
  ui.outro('Nothing purged');
  return 1;
}

function pullAll(ui    , worktrees            )       {
  let skipped = 0;
  for (const { path, branch } of worktrees.filter((w) => w.branch)) {
    if (git(path, 'pull', '--ff-only', '--quiet').ok) ui.log.success(`Up to date: ${branch}`);
    else skipped++;
  }
  if (skipped) ui.log.info(`${skipped} worktree(s) not fast-forwarded (no upstream, diverged or dirty).`);
}

async function removeMerged(ui    , root        , base        , keep             , removed         )                {
  const branches = listBranches(root, '--merged', base).filter((b) => !keep.has(b));
  if (!branches.length) return ui.log.info(`No branches fully merged into ${base}.`);
  const trees = listWorktrees(root).filter((w) => branches.includes(w.branch));
  const list = [...trees.map((w) => `worktree ${w.path}`), ...branches.map((b) => `branch ${b}`)];
  ui.log.info(`Fully merged into ${base}:\n${list.join('\n')}`);
  const ok = await ui.confirm({ message: `Remove these ${list.length} merged items?` });
  if (ok !== true) return ui.log.info('Kept merged branches and worktrees.');
  remove(ui, root, trees.map((w) => w.path), branches, [], removed);
}

async function removeSelectedWorktrees(ui    , root        , keep             , removed         )                {
  const trees = listWorktrees(root).slice(1);
  if (!trees.length) return ui.log.info('No linked worktrees left to review.');
  const picked = await ui.multiselect({
    message: 'Select worktrees to remove, with their branches (none selected = skip; unmerged work will be lost)',
    options: trees.map((w) => ({ value: w.path, label: w.path, hint: w.branch || 'detached' })),
    required: false,
  });
  const selected = Array.isArray(picked) ? picked : [];
  for (const w of trees.filter((t) => selected.includes(t.path))) {
    const branches = w.branch && !keep.has(w.branch) ? [w.branch] : [];
    remove(ui, root, [w.path], branches, ['--force'], removed);
  }
}

function remove(ui    , root        , paths          , branches          , force          , removed         )       {
  for (const p of paths) {
    if (report(ui, git(root, 'worktree', 'remove', ...force, p), `worktree ${p}`)) removed.worktrees++;
  }
  for (const b of branches) {
    if (report(ui, git(root, 'branch', '-D', b), `branch ${b}`)) removed.branches++;
  }
}

function report(ui    , r        , what        )          {
  if (r.ok) ui.log.success(`Removed ${what}`);
  else ui.log.warn(`Could not remove ${what}: ${r.err}`);
  return r.ok;
}

function summarise(ui    , root        , removed         )       {
  const trees = listWorktrees(root).map((w) => `  ${w.path} (${w.branch || 'detached'})`);
  const branches = listBranches(root).map((b) => `  ${b}`);
  ui.log.info(`Remaining worktrees (${trees.length}):\n${trees.join('\n')}`);
  ui.log.info(`Remaining branches (${branches.length}):\n${branches.join('\n')}`);
  ui.log.success(`Removed ${removed.worktrees} worktrees and ${removed.branches} branches.`);
}
