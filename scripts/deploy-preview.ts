import { execFileSync, spawnSync } from 'node:child_process';

// Deploys a preview named after its pull request, for example
// https://12.pr.ubiquiti-in-the-box.dimitropoulos.dev. Cloudflare's builds only
// know the branch and the commit, but GitHub has a ref for every pull request.
// Run it in the folder of the Worker. It passes its arguments on to cf.
const REPOSITORY = 'https://github.com/dimitropoulos/ubiquiti-in-the-box.git';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const commit = process.env.WORKERS_CI_COMMIT_SHA ?? git('rev-parse', 'HEAD');

const pullRequest = git('ls-remote', REPOSITORY, 'refs/pull/*/head')
  .split('\n')
  .filter((line) => line.startsWith(commit))
  .map((line) => Number(line.match(/refs\/pull\/(\d+)\/head$/)?.[1]))
  .sort((a, b) => b - a)
  .at(0);

if (!pullRequest) {
  console.error(`There's no pull request for ${commit} yet, so the preview is named after the branch.`);
}

const { status } = spawnSync(
  'pnpm',
  [
    'exec',
    'cf',
    'previews',
    'deploy',
    ...process.argv.slice(2),
    ...(pullRequest ? ['--preview-name', String(pullRequest)] : [])
  ],
  { stdio: 'inherit' }
);
process.exit(status ?? 1);
