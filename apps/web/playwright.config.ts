import { defineConfig, devices } from '@playwright/test';
import { API_PORT, WEB_PORT } from './e2e/constants';

// Project servers start after global setup, so they inherit the DATABASE_URL it sets.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 7'],
        baseURL: `http://127.0.0.1:${WEB_PORT}`,
        colorScheme: 'light',
        serviceWorkers: 'block',
      },
      webServer: [
        {
          command: 'vp exec tsx src/listener.ts',
          cwd: '../api',
          env: { PORT: String(API_PORT), LLM_MODE: 'fake' },
          url: `http://127.0.0.1:${API_PORT}/healthz`,
        },
        {
          command: `vp dev --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
          env: {
            API_ORIGIN: `http://127.0.0.1:${API_PORT}`,
            DEVTOOLS_CONSOLE_PIPING: 'off',
          },
          url: `http://127.0.0.1:${WEB_PORT}`,
        },
      ],
    },
  ],
});
