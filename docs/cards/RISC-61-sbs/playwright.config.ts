import { defineConfig, devices } from '@playwright/test';
const S = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-61';
const serve = `${S}/work/docs/cards/RISC-53-verify/spa-serve.mjs`;
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const phone = { ...devices['Pixel 7'] };
const OLD = 'http://127.0.0.1:4761';
const NEW = 'http://127.0.0.1:4762';
const grep = [/Users & roles/, /renders without errors \/admin$/, /Mobile layout \/admin has/, /investigator deep-linking to \/admin/, /analyst deep-linking to \/admin/];
const specs = ['**/admin.spec.ts', '**/resilience.spec.ts', '**/shell-navigation.spec.ts'];
export default defineConfig({
  testDir: './e2e',
  timeout: 20_000,
  workers: 4,
  outputDir: './out',
  reporter: 'list',
  use: { locale: 'en-US', timezoneId: 'UTC' },
  projects: [
    { name: 'old', testMatch: specs, grep, use: { ...desktop, baseURL: OLD } },
    { name: 'new', testMatch: specs, grep, use: { ...desktop, baseURL: NEW } },
    { name: 'old-phone', testMatch: '**/mobile.spec.ts', grep, use: { ...phone, baseURL: OLD } },
    { name: 'new-phone', testMatch: '**/mobile.spec.ts', grep, use: { ...phone, baseURL: NEW } },
    { name: 'probe-old', testMatch: '**/probe.ts', use: { ...desktop, baseURL: OLD } },
    { name: 'probe-new', testMatch: '**/probe.ts', use: { ...desktop, baseURL: NEW } },
    { name: 'old2', testMatch: '**/probe2.ts', use: { ...desktop, baseURL: OLD } },
    { name: 'new2', testMatch: '**/probe2.ts', use: { ...desktop, baseURL: NEW } },
    { name: 'old3', testMatch: '**/probe3.ts', use: { ...desktop, baseURL: OLD } },
    { name: 'new3', testMatch: '**/probe3.ts', use: { ...desktop, baseURL: NEW } }
  ],
  // Projects old2 and new2 below run probe2.ts (Test design).
  webServer: [
    { command: `node ${serve} ${S}/ref/dist/riskguard 4761`, url: OLD, reuseExistingServer: false },
    { command: `node ${serve} ${S}/work/build 4762`, url: NEW, reuseExistingServer: false }
  ]
});
