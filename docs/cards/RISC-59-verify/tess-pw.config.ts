import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tess-e2e', timeout: 45_000, expect: { timeout: 10_000 }, fullyParallel: true, retries: 0, workers: 4,
  reporter: [['json', { outputFile: process.env.OUT! }]],
  use: { baseURL: process.env.BASE_URL, locale: process.env.LOC || 'en-US', timezoneId: process.env.TZID || 'UTC' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec\.ts/ },
  ],
});
