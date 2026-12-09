# Contributing

Thanks for helping! This project aims to stay **small and obvious**. Please read this before opening a PR.

## Setup

```sh
npm install
```

Node ≥ 24 is required. It runs TypeScript directly, so development needs no build step. Published
installs run the committed `dist/`, because Node won't strip types inside `node_modules`. **After changing `src/`, run
`npm run dist` and commit `dist/` too.** A test fails if `dist/` is stale. `dist/` is committed rather than built
in a `prepare` script because `npm install -g <git url>` breaks on packages that have a `prepare`, `build`, `install`,
`preinstall`, `postinstall` or `prepack` script. Don't add any of those.
To try the installed command locally, run `npm link` and then `git purge`. Tests use the built-in
`node:test` runner and its coverage, which reports **branch** coverage.

## Checks (all must pass)

| Command             | What it enforces                                                                    |
| ------------------- | ----------------------------------------------------------------------------------- |
| `npm test`          | `node --test` with **100% line, branch and function coverage** (the run fails otherwise) |
| `npm run typecheck` | `tsc --noEmit`, strict mode                                                         |
| `npm run fallow`    | [fallow](https://fallow.tools): no dead code, no duplication, healthy complexity    |

## Layout

```
src/git.ts       thin wrapper over the git CLI + worktree/branch queries
src/purge.ts     the purge flow; takes a `Ui` (subset of @clack/prompts) so it is testable
scripts/build.ts `npm run dist`: strips types from src/ into dist/ (Node built-in, no deps)
dist/            committed build output; the `git-purge` bin
src/cli.ts       entrypoint and `git-purge` bin: wires real @clack/prompts into purge(), no logic
test/            integration tests against real throwaway git repos
```

## Guidelines

- **Keep it minimal.** Prefer deleting code to adding it. No new dependencies without a strong reason.
- **Test behaviour, not implementation.** Tests build real repos in temp dirs (see `test/helpers.ts`)
  and drive `purge()` with a scripted fake UI. Add a scenario for any new branch of logic.
- **Safety first.** Anything that discards unmerged work must be explicitly chosen by the user.
  The confirmed "merged" step must never use `--force` on worktrees.
- Use TypeScript that Node can strip (`erasableSyntaxOnly`): no enums, namespaces or parameter properties.
  Import local files with their `.ts` extension.
- Keep commits small and use descriptive messages. Update the README when behaviour changes.
