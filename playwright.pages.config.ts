import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The reference's page specs (risc-lab cba2465, copied byte-identical into e2e/), run test by test as each
// page is built. playwright.config.ts keeps its deferred list as the shell card left it (RISC-15's acceptance
// test pins that list), and leaves these spec files out; this second run takes only the titles below.
// A card that builds a page adds its titles here. `npm run test:e2e` runs both configs (RISC-29, Test design).
export const pageSpecs: RegExp[] = [
	// RISC-29, customer list (e2e/customers.spec.ts; "Customer 360" waits for RISC-30)
	/Customer list lists all 140 customers, riskiest first$/,
	/Customer list risk chips combine and are announced as toggles$/,
	/Customer list flag chips filter PEP, sanctions, adverse media and review due$/,
	/Customer list KYC, type and segment selects filter the book$/,
	/Customer list search matches names$/,
	/Customer list impossible filter combinations show an empty state$/,
	// RISC-29, the /customers rows of the phone and resilience specs
	/Mobile layout \/customers has no horizontal page scroll$/,
	/Smoke: every route renders without errors \/customers$/,
	/Fault tolerance stored data from an older seed version is replaced$/
];

// RISC-16, alert queue (slice 1): e2e/alerts.spec.ts's "Alert queue" tests but the one that opens the detail
// page, auth's rejected-token test (it lands on /alerts) and the /alerts phone check. "Alert investigation", the
// detail-page phone checks and auth's return-to-page test wait for slice 2. These sit in their own list because
// RISC-29's AC2 test reads `pageSpecs` as RISC-29's rows only (docs/cards/RISC-16.md, Test design).
export const alertQueueSpecs: RegExp[] = [
	/Alert queue defaults to open alerts, 20 per page, newest first$/,
	/Alert queue filters by priority and reflects the filter in the URL$/,
	/Alert queue filters by scenario$/,
	/Alert queue filters by assignee: me and unassigned$/,
	/Alert queue status "All statuses" includes closed and escalated alerts$/,
	/Alert queue free-text search narrows results and can be cleared$/,
	/Alert queue shows an empty state when nothing matches$/,
	/Alert queue sorting by a column header updates order and URL$/,
	/Alert queue paginates forwards and backwards and changes page size$/,
	/Alert queue filters survive a reload because they live in the URL$/,
	/Alert queue bulk-assigns selected alerts to an analyst$/,
	/Alert queue select-all selects only open alerts on the current page$/,
	/Authentication a token the API rejects ends the session and explains why$/,
	/Mobile layout \/alerts has no horizontal page scroll$/
];

const project = (name: string) => {
	const found = base.projects?.find((p) => p.name === name);
	if (!found) throw new Error(`playwright.config.ts has no ${name} project`);
	return found;
};

export default defineConfig({
	...base,
	grep: [...pageSpecs, ...alertQueueSpecs],
	grepInvert: undefined,
	outputDir: 'test-results/pages',
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/pages' }]] : 'list',
	projects: [
		{ name: 'desktop', testMatch: ['**/customers.spec.ts', '**/resilience.spec.ts', '**/alerts.spec.ts', '**/auth.spec.ts'], use: project('desktop').use },
		{ name: 'mobile', testMatch: ['**/ref-mobile.spec.ts'], use: project('mobile').use }
	]
});
