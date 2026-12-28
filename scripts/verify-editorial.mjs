import { spawnSync } from 'node:child_process';
const gates = [
  ['Build, typecheck, lint', 'pnpm turbo build', 'pnpm turbo typecheck', 'pnpm turbo lint'],
  ['Vitest and UTC calendar', 'pnpm turbo test', 'node scripts/checks/check-day-date.mjs'],
  ['Image, credential and copy hygiene', 'node scripts/checks/check-hygiene.mjs'],
  ['Playwright checkout and visual checks', 'pnpm exec playwright test'],
];
const env = {
  ...process.env,
  NEXT_PUBLIC_ALLOW_DEV_MOCK: 'true',
  NEXT_PUBLIC_API_URL: '',
  UNSPLASH_ACCESS_KEY: '',
};
const summary = [];
for (const [i, [name, ...commands]] of gates.entries()) {
  const passed = commands.every((command) => {
    const [bin, ...args] = command.split(' ');
    const result = spawnSync(bin, args, { env, stdio: 'inherit' });
    if (result.error) console.error(result.error);
    return result.status === 0;
  });
  summary.push('Gate ' + (i + 1) + ' ' + (passed ? 'PASS ' : 'FAIL ') + name);
  if (!passed) {
    process.exitCode = 1;
    break;
  }
}
console.log(summary.join('\n'));
