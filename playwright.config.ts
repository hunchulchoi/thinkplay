import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.pw.ts',
  use: { baseURL: 'http://127.0.0.1:4173', browserName: process.env.PLAYWRIGHT_BROWSER === 'webkit' ? 'webkit' : 'chromium', channel: process.env.PLAYWRIGHT_BROWSER === 'webkit' ? undefined : process.env.PLAYWRIGHT_CHANNEL ?? 'chrome', trace: 'retain-on-failure' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
});
