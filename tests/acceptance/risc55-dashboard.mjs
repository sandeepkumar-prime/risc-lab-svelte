// RISC-55 helpers for AC1: which reference titles the pages run's two dashboard projects select, and that no other
// run selects them. Each dashboard project has `dashboardSpecs` as its own grep (playwright.pages.config.ts), as
// RISC-47's and RISC-51's projects have theirs, because RISC-16's AC1 test pins the run's top-level grep and
// RISC-36's the test:e2e script. That the selected tests pass is the pipeline's "E2E tests" step on the card's last
// commit (docs/cards/RISC-55.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, runsIn } from './risc29-pages.mjs';
import { ONBOARDING_CONFIG, MAIN_CONFIG } from './risc13-onboarding.mjs';
import { patterns, pick } from './risc51-case-list.mjs';

export const DESKTOP = 'dashboard-desktop';
export const PHONE = 'dashboard-phone';
export const LIST = 'dashboardSpecs';

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${PAGES_CONFIG}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** Both dashboard projects grep `dashboardSpecs` and nothing else, on the main config's devices. */
export function assertProjectsGrepTheList() {
	for (const name of [DESKTOP, PHONE]) {
		assert.match(block(name), new RegExp(`grep:\\s*${LIST}\\s*,`), `${name} greps ${LIST}`);
		assert.doesNotMatch(block(name), /grepInvert/, `${name} sets no grepInvert`);
	}
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
	assert.match(block(DESKTOP), /use:\s*project\('desktop'\)\.use/, "desktop project: the main desktop project's use");
	assert.match(block(PHONE), /use:\s*project\('mobile'\)\.use/, "phone project: the main mobile project's use");
}

/** The titles the dashboard projects select: their grep is dashboardSpecs alone. */
export function selected(titles) {
	assertProjectsGrepTheList();
	return pick(patterns(PAGES_CONFIG, LIST), titles);
}

/** Every pattern of dashboardSpecs ends with `$`, so no longer title that ends the same way is taken. */
export function assertAnchored() {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.ok(list.length > 0, `${LIST} is not empty`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
}

/** The titles every other list selects. */
export function otherLists() {
	return {
		pageSpecs: patterns(PAGES_CONFIG, 'pageSpecs'),
		alertQueueSpecs: patterns(PAGES_CONFIG, 'alertQueueSpecs'),
		caseDetailReadSpecs: patterns(PAGES_CONFIG, 'caseDetailReadSpecs'),
		caseListSpecs: patterns(PAGES_CONFIG, 'caseListSpecs'),
		caseDetailActionSpecs: patterns(PAGES_CONFIG, 'caseDetailActionSpecs'),
		transactionListSpecs: patterns(PAGES_CONFIG, 'transactionListSpecs'),
		onboardingSpecs: patterns(ONBOARDING_CONFIG, 'onboardingSpecs')
	};
}

/** "<describe> <test>" for every literal test title of a spec file. */
export function literalTitles(file) {
	const body = text(file);
	const describes = [...body.matchAll(/test\.describe\('([^']+)'/g)].map((m) => ({ at: m.index, name: m[1] }));
	return [...body.matchAll(/^\s*test\('([^']+)'/gm)].map((m) => `${describes.filter((d) => d.at < m.index).at(-1).name} ${m[1]}`);
}

export { pick, patterns, runsIn, PAGES_CONFIG, ONBOARDING_CONFIG, MAIN_CONFIG };
