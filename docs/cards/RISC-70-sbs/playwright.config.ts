// RISC-70 Assess side by side: old build (risc-lab cba2465) on 4771, new build (card/RISC-70 head) on 4772.
// Run from the worktree: npx playwright test -c docs/cards/RISC-70-sbs/playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
const S = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-70';
const serve = `${S}/work/docs/cards/RISC-53-verify/spa-serve.mjs`;
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const OLD = 'http://127.0.0.1:4771';
const NEW = 'http://127.0.0.1:4772';
export default defineConfig({
	testDir: '.',
	testMatch: '**/probe.ts',
	timeout: 60_000,
	workers: 2,
	outputDir: `${S}/sbs-out`,
	reporter: 'list',
	use: { locale: 'en-US', timezoneId: 'UTC' },
	projects: [
		{ name: 'old', use: { ...desktop, baseURL: OLD } },
		{ name: 'new', use: { ...desktop, baseURL: NEW } }
	],
	webServer: [
		{ command: `node ${serve} ${S}/old/dist/riskguard 4771`, url: OLD, reuseExistingServer: false },
		{ command: `node ${serve} ${S}/work/build 4772`, url: NEW, reuseExistingServer: false }
	]
});
