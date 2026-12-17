import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// RISC-36: the reference's specs for the alert investigation page (/alerts/:id), all byte-identical to risc-lab
// cba2465: e2e/alerts.spec.ts's "Alert investigation" tests and the queue's "clicking an alert ID…", auth's
// return-to-page test, the detail page's phone checks and its smoke and persistence rows. playwright.config.ts
// keeps the deferred list RISC-15's acceptance test pins, and the pages and onboarding runs pin their own lists,
// so this card runs its titles in a run of its own (answer RISC-Q65). `npm run test:e2e` runs it last.
// Not run: "Alert investigation escalating to a new case creates it and navigates there" (it checks the case
// detail page, which has no card) and the admin audit and system specs (docs/cards/RISC-36.md, Known differences).
export const alertDetailSpecs: RegExp[] = [
	/Alert investigation shows why the alert fired, the customer and the triggering activity$/,
	/Alert investigation breadcrumb returns to the queue$/,
	/Alert investigation "Assign to me" takes ownership$/,
	/Alert investigation reassigns through the assignment panel$/,
	/Alert investigation closing as false positive requires a reason and locks the alert$/,
	/Alert investigation closing as true positive uses its own reason list$/,
	/Alert investigation cancelling the close dialog leaves the alert open$/,
	/Alert investigation the escalate button is disabled until a case title is entered$/,
	/Alert investigation analyst notes are saved and listed$/,
	/Alert investigation an escalated alert links to its case and offers no triage actions$/,
	/Alert investigation an unknown alert shows a recoverable error state$/,
	/Alert queue clicking an alert ID opens its detail page$/,
	/Authentication returns to the originally requested page after sign-in$/,
	/Mobile layout \/alerts\/AL-00051 has no horizontal page scroll$/,
	/Mobile layout alert triage is possible on a phone$/,
	/Smoke: every route renders without errors \/alerts\/AL-00051$/,
	/Persistence work survives a reload and a new sign-in in the same browser$/,
	/Persistence turning persistence off keeps changes in memory only$/,
	/Persistence every browser context starts from the same pristine dataset$/
];

const project = (name: string) => {
	const found = base.projects?.find((p) => p.name === name);
	if (!found) throw new Error(`playwright.config.ts has no ${name} project`);
	return found;
};

export default defineConfig({
	...base,
	grep: alertDetailSpecs,
	grepInvert: undefined,
	outputDir: 'test-results/alert-detail',
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/alert-detail' }]] : 'list',
	projects: [
		{ name: 'desktop', testMatch: ['**/alerts.spec.ts', '**/auth.spec.ts', '**/resilience.spec.ts'], use: project('desktop').use },
		{ name: 'mobile', testMatch: ['**/ref-mobile.spec.ts'], use: project('mobile').use }
	]
});
