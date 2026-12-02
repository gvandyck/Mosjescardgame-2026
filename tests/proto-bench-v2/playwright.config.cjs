// Playwright for the Bench v2 prototype only: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs
const { defineConfig } = require('@playwright/test');
// BENCH_PORT: each parallel chat (git worktree) uses its own port, so a server from another folder is never reused.
const PORT = +(process.env.BENCH_PORT || 5510);
module.exports = defineConfig({
  testDir: '.',
  testMatch: ['*.spec.js'],
  testIgnore: ['cloud/**'],   // the cloud specs need the Firebase emulator: npm run test:bench-cloud
  timeout: 240000,
  workers: 1,
  webServer: { command: 'npx http-server . -p ' + PORT + ' -c-1 -s', port: PORT, cwd: '../..', reuseExistingServer: true },
  use: { baseURL: 'http://localhost:' + PORT, browserName: 'chromium', headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
});
