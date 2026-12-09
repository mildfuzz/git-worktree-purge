import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git } from '../src/git.ts';
import type { Ui } from '../src/purge.ts';

// Isolate tests from the developer's git config (signing, hooks, templates).
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
});

export function sh(cwd: string, ...args: string[]): string {
  const r = git(cwd, ...args);
  assert.ok(r.ok, `git ${args.join(' ')}: ${r.err}`);
  return r.out;
}

export function tempDir(): string {
  return realpathSync(mkdtempSync(join(tmpdir(), 'git-purge-')));
}

/** A repo with one commit on main. With `origin`, it is cloned from a bare remote with origin/HEAD set. */
export function makeRepo(origin: boolean): string {
  const dir = tempDir();
  const repo = join(dir, 'repo');
  if (origin) {
    sh(dir, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
    sh(dir, 'clone', '-q', 'origin.git', 'repo');
    sh(repo, 'commit', '-q', '--allow-empty', '-m', 'init');
    sh(repo, 'push', '-q', '-u', 'origin', 'main');
    sh(repo, 'remote', 'set-head', 'origin', 'main');
  } else {
    mkdirSync(repo);
    sh(repo, 'init', '-q', '-b', 'main');
    sh(repo, 'commit', '-q', '--allow-empty', '-m', 'init');
  }
  return repo;
}

export function addWorktree(repo: string, name: string, ...extra: string[]): string {
  const path = join(repo, '..', name);
  sh(repo, 'worktree', 'add', '-q', ...extra, path);
  return path;
}

interface FakeUi extends Ui {
  logs: string[];
  prompts: string[];
}

/** A UI that records output and answers prompts from a script. */
export function fakeUi(answers: { confirm?: unknown; select?: (values: string[]) => unknown } = {}): FakeUi {
  const logs: string[] = [];
  const prompts: string[] = [];
  const record = (level: string) => (msg: string) => void logs.push(`${level}: ${msg}`);
  return {
    logs,
    prompts,
    intro: record('intro'),
    outro: record('outro'),
    log: { info: record('info'), warn: record('warn'), error: record('error'), success: record('success') },
    confirm: async ({ message }: { message: string }) => (prompts.push(message), answers.confirm),
    multiselect: async ({ options }: { options: { value: string }[] }) => {
      prompts.push('multiselect');
      return answers.select?.(options.map((o) => o.value));
    },
  } as unknown as FakeUi;
}
