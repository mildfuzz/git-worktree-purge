# Contributing

Thanks for helping! This project aims to stay **small and obvious**. Please read this before opening a PR.

## Setup

```sh
bun install
```

Node ≥ 24 is also needed. Tests run under Node because its built-in coverage reports **branch**
coverage and Bun's does not. Node 24 runs TypeScript directly, so there is no build step.

## Checks (all must pass)

| Command             | What it enforces                                                                    |
| ------------------- | ----------------------------------------------------------------------------------- |
| `bun run test`      | `node --test` with **100% line, branch and function coverage** (the run fails otherwise) |
| `bun run typecheck` | `tsc --noEmit`, strict mode                                                         |
| `bun run fallow`    | [fallow](https://fallow.tools): no dead code, no duplication, healthy complexity    |

## Layout

```
src/git.ts       thin wrapper over the git CLI + worktree/branch queries
src/purge.ts     the purge flow; takes a `Ui` (subset of @clack/prompts) so it is testable
src/cli.ts       entrypoint: wires real @clack/prompts into purge(), no logic
scripts/init.ts  `bun run init`: installs the global `git purge` alias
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
