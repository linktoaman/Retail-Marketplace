import { defineConfig, devices } from '@playwright/test';
import { developmentPreview, productionPreview } from './support/previews';

const dependencies = 'test -x node_modules/.bin/vite || npm ci --include=dev --no-audit';
const productionOutput = '../e2e/.tmp/storefront';
const serverOptions = {
  cwd: '../frontend',
  reuseExistingServer: false,
  timeout: 180_000,
};

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: developmentPreview.url,
    headless: true,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      ...serverOptions,
      command: `(${dependencies}) && npm run dev -- --host 127.0.0.1 --port ${developmentPreview.port} --strictPort`,
      url: developmentPreview.url,
    },
    {
      ...serverOptions,
      command: `(${dependencies}) && npm run build -- --outDir ${productionOutput} --emptyOutDir && npm run preview -- --outDir ${productionOutput} --host 127.0.0.1 --port ${productionPreview.port} --strictPort`,
      url: productionPreview.url,
    },
  ],
});
