# git-worktree-purge

`git purge` keeps a worktree-heavy repository tidy. Run it in any repository that uses
[git worktrees](https://git-scm.com/docs/git-worktree) to:

1. **Fail early** if you are not in a git repository or it has no linked worktrees.
2. **Fast-forward** every checked-out branch (`git pull --ff-only` in each worktree).
   Branches that cannot fast-forward (no upstream, diverged, dirty) are reported and left alone.
3. **Remove fully merged work, with confirmation.** It lists the branches merged into
   `origin/HEAD` (or the main worktree's branch if there's no remote HEAD), plus their worktrees,
   and asks before removing them. Worktrees with uncommitted changes are never forced here.
4. **Let you pick anything else to remove.** A multi-select lists the remaining worktrees and
   branches. Selected items are removed **even if they have unmerged commits or local changes**.
   Removing a branch also removes any worktree that has it checked out, and you get a warning
   for each one.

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
