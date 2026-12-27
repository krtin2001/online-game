import { defineConfig, devices } from '@playwright/test';

/**
 * Multiplayer tests. Each player is a separate browser session, talking through
 * the real supabase-js client to scripts/realtime-standin.mjs.
 */
export default defineConfig({
  testDir: 'e2e/online',
  fullyParallel: true,
  workers: 4,
  timeout: 120_000,
  reporter: 'line',
  use: { baseURL: 'http://localhost:54399', trace: 'off', actionTimeout: 10_000, launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] } },
  webServer: { command: 'npm run build:online && SERVE=dist-online LATENCY=45 JITTER=30 npm run realtime', port: 54399, reuseExistingServer: true, timeout: 90_000 },
  projects: [
    { name: 'multiplayer', testMatch: 'multiplayer.spec.ts', use: { ...devices['Desktop Chrome'] } },
    // Cuts everybody's connection, so it waits until nobody else is playing.
    { name: 'outage', testMatch: 'outage.spec.ts', dependencies: ['multiplayer'], use: { ...devices['Desktop Chrome'] } },
  ],
});
