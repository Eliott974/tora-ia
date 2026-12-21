import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4174/',
    ...devices['iPhone 14'],
    browserName: 'chromium',
    serviceWorkers: 'allow',
    trace: 'off',
  },
  webServer: {
    command: 'npx vite preview --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
