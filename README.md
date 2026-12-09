# git-worktree-purge

`git purge` keeps a worktree-heavy repository tidy. Run it in any repository that uses
[git worktrees](https://git-scm.com/docs/git-worktree) to:

1. **Fail early** if you are not in a git repository or it has no linked worktrees.
2. **Fast-forward** every checked-out branch (`git pull --ff-only` in each worktree).
   Branches that cannot fast-forward (no upstream, diverged, dirty) are left alone and counted in one summary line.
3. **Remove fully merged work, with confirmation.** It lists the branches merged into
   `origin/HEAD` (or the main worktree's branch if there's no remote HEAD), plus their worktrees,
   and asks before removing them. Worktrees with uncommitted changes are never forced here.
4. **Pick worktrees to remove.** A multi-select lists the remaining linked worktrees.
   Selected worktrees are removed along with their branches, **even with unmerged commits or
   local changes**. Select nothing to skip.
5. **Summarise.** It lists the remaining worktrees and branches and how many of each were removed.

The default branch and the main worktree's branch are never offered for removal.

## Install

Requires Node.js ≥ 24 and git. You don't need to clone the repo.

Install it globally. This puts a `git-purge` executable on your PATH, and git runs any `git-<name>`
executable on your PATH as `git <name>`:

```sh
npm install -g github:mildfuzz/git-worktree-purge
```

Then, inside any repository with worktrees:

```sh
git purge
```

Or run it once without installing:

```sh
npx github:mildfuzz/git-worktree-purge
```

npm builds the package during install (the `prepare` script compiles `src/` to `dist/`), so installing
straight from GitHub works.

To uninstall: `npm uninstall -g git-worktree-purge`.

## Why

Worktrees make parallel work cheap, but the leftover worktrees and branches add up. Existing
tools such as `git-sweep` and `git-trim` focus on branches only. This one treats worktrees and
branches as a single thing to clean up.

See [CONTRIBUTING.md](CONTRIBUTING.md) to get involved.
