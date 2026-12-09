import { fileURLToPath } from 'node:url';
import { git } from '../src/git.ts';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const r = git(process.cwd(), 'config', '--global', 'alias.purge', `!node "${cli}"`);
console.log(r.ok ? 'Installed: run `git purge` inside any repository with worktrees.' : r.err);
process.exitCode = r.ok ? 0 : 1;
