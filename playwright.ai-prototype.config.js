import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:5195';

export default defineConfig({
  testDir: './e2e/ai-assistant-prototype',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: 'list',
  outputDir: 'test-results/ai-assistant-prototype',
  use: {
    baseURL: origin,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1366, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5195 --strictPort',
    url: `${origin}/CaseTrack/pages/ai-assistant-prototype.html`,
    reuseExistingServer: false,
    timeout: 60_000
  }
});
