import { defineConfig } from '@playwright/test';

// Testy działają na buildzie (`astro preview`), a nie na serwerze dev.
// verify.mjs buduje projekt przed testami.
export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['json', { outputFile: 'artifacts/playwright.json' }]],
  use: { baseURL: 'http://127.0.0.1:4321' },
  webServer: {
    command: 'npx astro preview --host 127.0.0.1 --port 4321',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
