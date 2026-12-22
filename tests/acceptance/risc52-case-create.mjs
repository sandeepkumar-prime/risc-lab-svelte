// RISC-52 helpers for AC1 and AC2: which reference titles the pages run's case-create project selects, and that no
// other run selects them. The project has `caseCreateSpecs` as its own grep (playwright.pages.config.ts), as the
// case-detail and case-list projects have theirs, because RISC-16's AC1 test pins the run's top-level grep and
// RISC-36's the test:e2e script. That the selected tests pass is the pipeline's "E2E tests" step on the card's last
// commit (docs/cards/RISC-52.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { MAIN_CONFIG, ONBOARDING_CONFIG, PAGES_CONFIG, patterns, pick, projectNames, runsIn } from './risc51-case-list.mjs';

export const PROJECT = 'case-create-desktop';
export const LIST = 'caseCreateSpecs';
export const PROFILE_CONFIG = 'playwright.profile.config.ts';
export const ALERT_DETAIL_CONFIG = 'playwright.alert-detail.config.ts';

export const OPENING = ['validates required fields before creating', 'creates a case for a customer with linked open alerts', 'warns before discarding a half-filled form'].map(
	(t) => `Opening a case ${t}`
);
export const SMOKE = 'Smoke: every route renders without errors /cases/new';
export const PROFILE = 'Customer 360 investigators can open a case directly from the profile';

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${PAGES_CONFIG}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** The case-create project greps `caseCreateSpecs` and nothing else, on the main config's desktop use. */
export function assertProjectGrepsTheList() {
	assert.match(block(PROJECT), new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(block(PROJECT), /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(block(PROJECT), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
}

/** The titles the case-create project selects. */
export function selected(titles) {
	assertProjectGrepsTheList();
	return pick(patterns(PAGES_CONFIG, LIST), titles);
}

/** Every pattern of caseCreateSpecs ends with `$`. */
export function assertAnchored() {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.ok(list.length > 0, `${LIST} is not empty`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
}

/** Every other title list of every e2e run. */
export function otherLists() {
	return {
		pageSpecs: patterns(PAGES_CONFIG, 'pageSpecs'),
		alertQueueSpecs: patterns(PAGES_CONFIG, 'alertQueueSpecs'),
		caseDetailReadSpecs: patterns(PAGES_CONFIG, 'caseDetailReadSpecs'),
		caseDetailActionSpecs: patterns(PAGES_CONFIG, 'caseDetailActionSpecs'),
		caseListSpecs: patterns(PAGES_CONFIG, 'caseListSpecs'),
		onboardingSpecs: patterns(ONBOARDING_CONFIG, 'onboardingSpecs'),
		profileSpecs: patterns(PROFILE_CONFIG, 'profileSpecs')
	};
}

export { MAIN_CONFIG, ONBOARDING_CONFIG, PAGES_CONFIG, patterns, pick, projectNames, runsIn };
