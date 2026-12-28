import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: { baseURL: 'http://127.0.0.1:4311', reducedMotion: 'reduce', screenshot: 'only-on-failure' },
  webServer: ['studio', 'editorial'].map((app, index) => ({
    command:
      'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ' + (4311 + index),
    cwd: 'apps/' + app,
    port: 4311 + index,
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM' as const, timeout: 5000 },
  })),
});
