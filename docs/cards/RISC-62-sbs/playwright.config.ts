// RISC-62 Assess: the old app's own checks for the audit and system pages, and a probe, on the old and the new build.
import { defineConfig, devices } from '@playwright/test';
const S = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-62';
const serve = `${S}/work/docs/cards/RISC-53-verify/spa-serve.mjs`;
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const phone = { ...devices['Pixel 7'] };
const OLD = 'http://127.0.0.1:4781';
const NEW = 'http://127.0.0.1:4782';
const grep = [/Audit trail /, /System & mock API /, /renders without errors \/admin\/(audit|system)$/, /Mobile layout \/admin\/(audit|system) has/, /API outages show/, /analyst deep-linking to \/admin/];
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
		{ name: 'plan-old', testMatch: '**/plan-probe.ts', use: { ...desktop, baseURL: OLD } },
		{ name: 'probe-old', testMatch: '**/probe.ts', use: { ...desktop, baseURL: OLD } },
		{ name: 'probe-new', testMatch: '**/probe.ts', use: { ...desktop, baseURL: NEW } }
	],
	webServer: [
		{ command: `node ${serve} ${S}/ref/dist/riskguard 4781`, url: OLD, reuseExistingServer: false },
		{ command: `node ${serve} ${S}/work/build 4782`, url: NEW, reuseExistingServer: false }
	]
});
