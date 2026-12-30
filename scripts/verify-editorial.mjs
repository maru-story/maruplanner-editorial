import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const cwd = mkdtempSync(join(tmpdir(), 'verify-editorial-'));
const production = {
  ...process.env,
  NEXT_PUBLIC_ALLOW_DEV_MOCK: 'true',
  NEXT_PUBLIC_APP_ENV: '',
  VERCEL_ENV: '',
  NEXT_PUBLIC_STUDIO_URL: 'https://studio.maruplanner.test',
  NEXT_PUBLIC_EDITORIAL_URL: 'https://editorial.maruplanner.test',
  NEXT_PUBLIC_API_URL: 'https://api.maruplanner.test',
  NEXT_PUBLIC_CMS_URL: 'https://cms.example.com/start',
  SCREENSHOT_DIR: resolve(process.env.SCREENSHOT_DIR || 'test-results'),
  UNSPLASH_ACCESS_KEY: '',
};
const preview = {
  ...production,
  NEXT_PUBLIC_APP_ENV: 'preview',
  NEXT_PUBLIC_API_URL: '',
  NEXT_PUBLIC_CMS_URL: '',
};
const gates = [
  [
    'Build, typecheck, lint',
    [
      ['pnpm install --offline --frozen-lockfile'],
      ['pnpm turbo build'],
      ['pnpm turbo typecheck'],
      ['pnpm turbo lint'],
    ],
  ],
  ['Vitest and UTC calendar', [['pnpm turbo test', preview], ['node scripts/checks/check-day-date.mjs']]],
  ['Image, credential and copy hygiene', [['node scripts/checks/check-hygiene.mjs']]],
  [
    'Playwright quiz, guarded preview, checkout and visual checks',
    [
      ['pnpm exec playwright test --grep production'],
      ['pnpm --filter @maruplanner/studio build', preview],
      ['pnpm exec playwright test --grep-invert production', preview],
    ],
  ],
];
const summary = [];
try {
  // Keep both Next builds, next start, and Turbo cache out of the deployable workspace.
  const excluded = new Set([
    'node_modules',
    '.git',
    '.turbo',
    '.next',
    'dist',
    'coverage',
    'test-results',
    'out',
    'build',
  ]);
  cpSync('.', cwd, {
    recursive: true,
    filter: (path) => {
      const name = basename(path);
      return (
        !excluded.has(name) &&
        !name.endsWith('.tsbuildinfo') &&
        (!name.startsWith('.env') || name === '.env.example')
      );
    },
  });
  for (const [i, [name, commands]] of gates.entries()) {
    const passed = commands.every(([command, env = production]) => {
      const [bin, ...args] = command.split(' ');
      const result = spawnSync(bin, args, { cwd, env, stdio: 'inherit' });
      if (result.error) console.error(result.error);
      return result.status === 0;
    });
    summary.push('Gate ' + (i + 1) + ' ' + (passed ? 'PASS ' : 'FAIL ') + name);
    if (!passed) {
      process.exitCode = 1;
      break;
    }
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
  console.log(summary.join('\n'));
}
