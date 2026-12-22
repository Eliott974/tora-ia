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
  webServer: [
    { command: 'npx vite preview --port 4174 --strictPort --bypass-lock', url: 'http://localhost:4174/', reuseExistingServer: false, timeout: 30_000 },
    // Serveur de développement : seul lui contient l'écran de mesure (tests/e2e/pages.spec.ts).
    { command: 'npx vite --port 4175 --strictPort', url: 'http://localhost:4175/', reuseExistingServer: false, timeout: 30_000 },
  ],
});
