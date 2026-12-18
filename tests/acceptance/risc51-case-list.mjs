// RISC-51 helpers for AC1 and AC2: which reference titles the pages run's two case-list projects select, and that
// no other run selects them. Each case-list project has `caseListSpecs` as its own grep (playwright.pages.config.ts),
// as RISC-47's case-detail projects have theirs, because RISC-16's AC1 test pins the run's top-level grep and
// RISC-36's the test:e2e script. That the selected tests pass is the pipeline's "E2E tests" step on the card's last
// commit (docs/cards/RISC-51.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, runsIn } from './risc29-pages.mjs';
import { ONBOARDING_CONFIG, MAIN_CONFIG } from './risc13-onboarding.mjs';

export const DESKTOP = 'case-list-desktop';
export const PHONE = 'case-list-phone';
export const LIST = 'caseListSpecs';

/** The regular expressions of a `const <name>: RegExp[] = [...]` declaration in a config file. */
export function patterns(file, name) {
	const block = new RegExp(`const ${name}\\b[^=]*=\\s*\\[([\\s\\S]*?)\\];`).exec(text(file));
	assert.ok(block, `${file} declares ${name}`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

export const pick = (list, titles) => titles.filter((t) => list.some((p) => p.test(t)));

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${PAGES_CONFIG}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** Both case-list projects grep `caseListSpecs` and nothing else, on the main config's devices. */
export function assertProjectsGrepTheList() {
	for (const name of [DESKTOP, PHONE]) {
		assert.match(block(name), new RegExp(`grep:\\s*${LIST}\\s*,`), `${name} greps ${LIST}`);
		assert.doesNotMatch(block(name), /grepInvert/, `${name} sets no grepInvert`);
	}
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
	assert.match(block(DESKTOP), /use:\s*project\('desktop'\)\.use/, "desktop project: the main desktop project's use");
	assert.match(block(PHONE), /use:\s*project\('mobile'\)\.use/, "phone project: the main mobile project's use");
}

/** The titles the case-list projects select: their grep is caseListSpecs alone. */
export function selected(titles) {
	assertProjectsGrepTheList();
	return pick(patterns(PAGES_CONFIG, LIST), titles);
}

/** Every pattern of caseListSpecs ends with `$`, so "/cases" does not also take "/cases/new" or "/cases/CS-02051". */
export function assertAnchored() {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.ok(list.length > 0, `${LIST} is not empty`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
}

/** The titles every other run selects, and which projects of every config run a file. */
export function otherLists() {
	return {
		pageSpecs: patterns(PAGES_CONFIG, 'pageSpecs'),
		alertQueueSpecs: patterns(PAGES_CONFIG, 'alertQueueSpecs'),
		caseDetailReadSpecs: patterns(PAGES_CONFIG, 'caseDetailReadSpecs'),
		onboardingSpecs: patterns(ONBOARDING_CONFIG, 'onboardingSpecs'),
		deferredSpecs: patterns(MAIN_CONFIG, 'deferredSpecs')
	};
}

/** The pages config's project names, in order. */
export function projectNames(file = PAGES_CONFIG) {
	return [...text(file).matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
}

export { runsIn, PAGES_CONFIG, ONBOARDING_CONFIG, MAIN_CONFIG };
