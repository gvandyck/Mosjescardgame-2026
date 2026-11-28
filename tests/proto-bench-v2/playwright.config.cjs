// Playwright for the Bench v2 prototype only: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: '.',
  testMatch: ['*.spec.js'],
  timeout: 240000,
  workers: 1,
  webServer: { command: 'npx http-server . -p 5510 -c-1 -s', port: 5510, cwd: '../..', reuseExistingServer: true },
  use: { baseURL: 'http://localhost:5510', browserName: 'chromium', headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
});
