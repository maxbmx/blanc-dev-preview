import { defineConfig } from '@playwright/test';

// Testy działają na buildzie (`dist`), a nie na serwerze dev.
// verify.mjs buduje projekt przed testami. Własny serwer trzyma proces
// foreground, bo Astro 7 uruchamia `preview` jako proces w tle.
export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['json', { outputFile: 'artifacts/playwright.json' }]],
  use: { baseURL: 'http://127.0.0.1:4321' },
  webServer: {
    command: 'node scripts/test-server.mjs',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
