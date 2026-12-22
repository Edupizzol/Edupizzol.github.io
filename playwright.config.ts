import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  workers: 1, // o voo em WebGL gasta memória: dois de uma vez derrubam abas em máquina de 8 GB
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4322',
    launchOptions: { executablePath: process.env.PW_CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'python3 -m http.server 4322 --bind 127.0.0.1 --directory dist', url: 'http://127.0.0.1:4322/', reuseExistingServer: true },
});
