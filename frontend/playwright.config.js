import { defineConfig, devices } from '@playwright/test';

const previewURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './e2e',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: previewURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run preview',
    url: previewURL,
    reuseExistingServer: false,
  },
});
