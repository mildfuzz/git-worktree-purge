# Agent guide

Guidance for AI coding agents working in this repository. Humans should read CONTRIBUTING.md,
which this file builds on.

## What this is

A TypeScript CLI (`git purge`, shipped as the `git-purge` bin). It runs directly on Node ≥ 24 in development and ships a committed `dist/` build for installs. It fast-forwards all worktrees, removes fully merged
branches and worktrees after confirmation, then lets the user multi-select further worktrees and
branches to force-remove. UI uses `@clack/prompts`.

## Before you finish any change, run all of these

```sh
npm test           # must stay at 100% line/branch/function coverage (enforced by thresholds)
npm run typecheck
npm run fallow     # must report no issues
```

## Rules

- `src/purge.ts` must never import `@clack/prompts` at runtime. Only a `type` import is allowed.
  The real UI is injected from `src/cli.ts` so tests can pass `fakeUi()` from `test/helpers.ts`.
- `src/cli.ts` stays branch-light. It is covered by a subprocess test in `test/cli.test.ts`.
- All git access goes through `git()` in `src/git.ts`. Run commands against the **main worktree path**
  so the flow keeps working after the current worktree is removed.
- List branches with `for-each-ref refs/heads/`, not `git branch`, which lists a detached HEAD as a branch.
- Tests use real git repos in temp dirs, isolated from user config (`GIT_CONFIG_GLOBAL=/dev/null`, set in
  `test/helpers.ts`). Don't mock git.
- Never use `--force` in the confirmed merged-cleanup step. Forcing is only for items the user explicitly selected.
- Use Node-strippable TypeScript (no enums/namespaces/parameter properties) and `.ts` import extensions
  (`scripts/build.ts` rewrites them to `.js` in `dist/`).
- After editing `src/`, run `npm run dist` and commit `dist/`. Never edit `dist/` by hand. Don't add `prepare`, `build`,
  `install`, `preinstall`, `postinstall` or `prepack` scripts, because they break `npm install -g` from git.
- Don't add dependencies, config files or abstractions unless a task needs them. fallow will flag dead code.
