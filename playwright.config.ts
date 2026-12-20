import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'Mobile Chromium (Android)',
      use: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } }
    },
    {
      name: 'Small Mobile (360px)',
      use: { viewport: { width: 360, height: 740 } }
    },
    {
      name: 'Desktop Split-Pane',
      use: { viewport: { width: 1280, height: 800 } }
    }
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60000
  }
});
