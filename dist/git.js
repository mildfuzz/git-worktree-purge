import { spawnSync } from 'node:child_process';

                         
              
              
              
 

                           
               
                                                                        
                 
 

export function git(cwd        , ...args          )         {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim().split('\n')[0] };
}

/** All worktrees, main worktree first. */
export function listWorktrees(cwd        )             {
  return git(cwd, 'worktree', 'list', '--porcelain')
    .out.split('\n\n')
    .map((block) => ({
      path: block.split('\n')[0].slice('worktree '.length),
      branch: /^branch refs\/heads\/(.+)$/m.exec(block)?.[1] ?? '',
    }));
}

export function listBranches(cwd        , ...filter          )           {
  return git(cwd, 'for-each-ref', '--format=%(refname:short)', ...filter, 'refs/heads/')
    .out.split('\n')
    .filter(Boolean);
}

/** The ref branches are considered merged into: origin's default branch, else the main worktree's HEAD. */
export function defaultBase(root          )         {
  const head = git(root.path, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  return head.ok ? head.out : root.branch || 'HEAD';
}
