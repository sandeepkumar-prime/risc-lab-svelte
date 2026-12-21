import { defineConfig, devices } from '@playwright/test';
// Tess (Verify) scratch config: the reference's transactions, smoke and phone specs, unfiltered, against BASE_URL.
export default defineConfig({
	testDir: './e2e',
	timeout: 45_000,
	expect: { timeout: 10_000 },
	fullyParallel: true,
	reporter: 'list',
	outputDir: '../out-' + (process.env['LABEL'] ?? 'x'),
	use: { baseURL: process.env['BASE_URL'], locale: 'en-US', timezoneId: 'UTC', acceptDownloads: true },
	projects: [
		{ name: 'desktop', testMatch: ['**/transactions.spec.ts', '**/resilience.spec.ts'], grep: [/Transaction explorer/, /\/transactions$/], use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
		{ name: 'phone', testMatch: ['**/ref-mobile.spec.ts'], grep: [/\/transactions /], use: { ...devices['Pixel 7'] } }
	]
});
