// Bench v2 cloud specs: the real game against the Firebase Emulator Suite (fake Google accounts, nothing online).
// Run: npm run test:bench-cloud   (starts the emulators, then this). Not part of the normal Bench batch.
const { defineConfig } = require('@playwright/test');
const PORT = +(process.env.BENCH_PORT || 5530);
module.exports = defineConfig({
  testDir: '.',
  testMatch: ['*.spec.js'],
  timeout: 120000,
  workers: 1,
  webServer: { command: 'npx http-server . -p ' + PORT + ' -c-1 -s', port: PORT, cwd: '../../..', reuseExistingServer: true },
  use: { baseURL: 'http://localhost:' + PORT, browserName: 'chromium', headless: true, viewport: { width: 1920, height: 1080 } }
});
