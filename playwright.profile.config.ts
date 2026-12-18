import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// RISC-30: the reference's tests that open the customer profile (/customers/:id), all byte-identical to risc-lab
// cba2465, and this card's own profile-text comparison. playwright.config.ts keeps the deferred list RISC-15's
// acceptance test pins, and the pages and onboarding runs pin their own lists (RISC-29, RISC-13), so this card
// runs its titles in a run of its own. `npm run test:e2e` runs it last.
// Left out by title until their landing pages are ported (RISC-Q82 item 2): "Customer 360 header shortcuts open
// screening and transactions for this customer" (transactions, screening) and "Customer 360 investigators can
// open a case directly from the profile" (new case). This card proves those links' addresses itself (AC3).
export const profileSpecs: RegExp[] = [
	// AC1, e2e/customers.spec.ts
	/Customer 360 profile header, KPIs and tabs$/,
	/Customer 360 a sanctioned customer shows the compliance banner$/,
	/Customer 360 risk assessment explains the weighted factors$/,
	/Customer 360 accounts are converted with live FX rates from the public API$/,
	/Customer 360 alerts and cases tabs link through$/,
	/Customer 360 completing a KYC review moves the next review date$/,
	/Customer 360 analysts cannot override ratings, freeze accounts or open cases$/,
	/Customer 360 investigators can freeze and unfreeze an account$/,
	/Customer 360 compliance officers can override the risk rating with a justification$/,
	/Customer 360 an unknown customer returns to the list with an explanation$/,
	// AC2, the other reference tests that open a profile
	/Mobile layout \/customers\/C10001 has no horizontal page scroll$/,
	/Smoke: every route renders without errors \/customers\/C10001$/,
	/Customer onboarding wizard a clean applicant is approved and becomes customer C10141$/,
	/Top bar global search finds customers, alerts and cases and navigates to them$/,
	// AC5, this card's comparison of the profile's text with the old build's
	/AC5 the profile reads as in the old app /
];

const project = (name: string) => {
	const found = base.projects?.find((p) => p.name === name);
	if (!found) throw new Error(`playwright.config.ts has no ${name} project`);
	return found;
};

export default defineConfig({
	...base,
	grep: profileSpecs,
	grepInvert: undefined,
	outputDir: 'test-results/profile',
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/profile' }]] : 'list',
	projects: [
		{
			name: 'desktop',
			testMatch: ['**/customers.spec.ts', '**/resilience.spec.ts', '**/onboarding.spec.ts', '**/shell-navigation.spec.ts', '**/risc-30-profile-text.spec.ts'],
			use: project('desktop').use
		},
		{ name: 'mobile', testMatch: ['**/ref-mobile.spec.ts'], use: project('mobile').use }
	]
});
