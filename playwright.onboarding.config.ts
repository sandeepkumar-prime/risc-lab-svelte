import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// RISC-13: the reference's onboarding wizard specs (e2e/onboarding.spec.ts) and the /customers/onboard rows of
// its phone and smoke specs (e2e/ref-mobile.spec.ts, e2e/resilience.spec.ts), all byte-identical to risc-lab
// cba2465. playwright.config.ts keeps the deferred list RISC-15's acceptance test pins, and another card's
// page run pins its own list, so this card runs its titles in a run of its own. `npm run test:e2e` runs it last.
export const onboardingSpecs: RegExp[] = [
	/Customer onboarding wizard shows four steps and a live preliminary risk panel$/,
	/Customer onboarding wizard identity step validates every field$/,
	/Customer onboarding wizard rejects minors and future dates of birth$/,
	/Customer onboarding wizard detects an e-mail that already belongs to a customer$/,
	/Customer onboarding wizard country list is loaded from the public countries API$/,
	/Customer onboarding wizard switching to a business changes labels, fields and required documents$/,
	/Customer onboarding wizard documents step lists what is still missing and requires consent$/,
	/Customer onboarding wizard declaring PEP status raises the preliminary risk to EDD$/,
	/Customer onboarding wizard back keeps entered data; review summarises everything$/,
	// "a clean applicant is approved and becomes customer C10141" opens the customer profile: RISC-30.
	/Customer onboarding wizard a PEP applicant is opened with enhanced due diligence pending$/,
	/Customer onboarding wizard a strong sanctions match blocks onboarding$/,
	/Customer onboarding wizard "Onboard another" starts a fresh wizard$/,
	/Customer onboarding wizard leaving a dirty wizard asks for confirmation$/,
	/Customer onboarding wizard a pristine wizard can be left without a prompt$/,
	/Mobile layout \/customers\/onboard has no horizontal page scroll$/,
	/Smoke: every route renders without errors \/customers\/onboard$/
];

const project = (name: string) => {
	const found = base.projects?.find((p) => p.name === name);
	if (!found) throw new Error(`playwright.config.ts has no ${name} project`);
	return found;
};

export default defineConfig({
	...base,
	grep: onboardingSpecs,
	grepInvert: undefined,
	outputDir: 'test-results/onboarding',
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/onboarding' }]] : 'list',
	projects: [
		{ name: 'desktop', testMatch: ['**/onboarding.spec.ts', '**/resilience.spec.ts'], use: project('desktop').use },
		{ name: 'mobile', testMatch: ['**/ref-mobile.spec.ts'], use: project('mobile').use }
	]
});
