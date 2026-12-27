import { defineConfig, devices } from '@playwright/test';

// Draw the 3D game on the graphics card where headless Chrome can; in software it starves everything else.
const gpu = { launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] } };

export default defineConfig({
  testDir: 'e2e',
  testIgnore: '**/online/**',
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4173', trace: 'off', actionTimeout: 8_000 },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], ...gpu } },
    { name: 'iphone-safari', use: { ...devices['iPhone 13'] } },
    { name: 'android-chrome', use: { ...devices['Pixel 7'], ...gpu } },
    { name: 'ipad-safari', use: { ...devices['iPad Mini'] } },
  ],
});
