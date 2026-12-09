# git-worktree-purge

`git purge` keeps a worktree-heavy repository tidy. Run it in any repository that uses
[git worktrees](https://git-scm.com/docs/git-worktree) to:

1. **Fail early** if you are not in a git repository or it has no linked worktrees.
2. **Fast-forward** every checked-out branch (`git pull --ff-only` in each worktree).
   Branches that cannot fast-forward (no upstream, diverged, dirty) are reported and left alone.
3. **Remove fully merged work, with confirmation.** It lists the branches merged into
   `origin/HEAD` (or the main worktree's branch if there's no remote HEAD), plus their worktrees,
   and asks before removing them. Worktrees with uncommitted changes are never forced here.
4. **Pick worktrees to remove (step 1).** A multi-select lists the remaining linked worktrees.
   Selected worktrees are removed along with their branches, **even with unmerged commits or
   local changes**. Select nothing to skip.
5. **Pick branches to remove (step 2).** A multi-select lists the remaining branches. Selected
   branches are removed along with any worktree that has them checked out (you get a warning
   for each). Select nothing to skip.
6. **Summarise.** It lists the remaining worktrees and branches and how many of each were removed.

The default branch and the main worktree's branch are never offered for removal.

## Install

Requires Node.js ≥ 24 (it runs the TypeScript directly, with no build step) and git.

```sh
git clone <this repo> git-worktree-purge
cd git-worktree-purge
npm install
npm run init   # adds a global `git purge` alias pointing at this checkout
```

Then, inside any repository with worktrees:

```sh
git purge
```

To uninstall: `git config --global --unset alias.purge`.

## Why

Worktrees make parallel work cheap, but the leftover worktrees and branches add up. Existing
tools such as `git-sweep` and `git-trim` focus on branches only. This one treats worktrees and
branches as a single thing to clean up.

See [CONTRIBUTING.md](CONTRIBUTING.md) to get involved.
