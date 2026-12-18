// RISC-47 helpers for AC1 and AC2: which reference titles the pages run's two case-detail projects select.
// Each project has `caseDetailReadSpecs` as its own grep (playwright.pages.config.ts), so these checks read that
// list and the projects' testMatch. That the selected tests pass is the pipeline's "E2E tests" step on the card's
// last commit (docs/cards/RISC-47.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, runsIn } from './risc29-pages.mjs';

export const DESKTOP = 'case-detail-desktop';
export const PHONE = 'case-detail-phone';

/** The regular expressions of an exported RegExp[] array in a config file. */
export function patterns(file, name) {
	const block = new RegExp(`${name}[^=]*=\\s*\\[([\\s\\S]*?)\\];`).exec(text(file));
	assert.ok(block, `${file} declares ${name}`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

export const pick = (list, titles) => titles.filter((t) => list.some((p) => p.test(t)));

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** Both case-detail projects grep `caseDetailReadSpecs` and nothing else. */
export function assertProjectsGrepTheList() {
	for (const name of [DESKTOP, PHONE]) {
		assert.match(block(name), /grep:\s*caseDetailReadSpecs\s*,/, `${name} greps caseDetailReadSpecs`);
		assert.doesNotMatch(block(name), /grepInvert/, `${name} sets no grepInvert`);
	}
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
	assert.match(block(DESKTOP), /use:\s*project\('desktop'\)\.use/, "desktop project: the main desktop project's use");
	assert.match(block(PHONE), /use:\s*project\('mobile'\)\.use/, "phone project: the main mobile project's use");
}

/** The titles the case-detail projects select: their grep is caseDetailReadSpecs alone. */
export function selected(titles) {
	assertProjectsGrepTheList();
	return pick(patterns(PAGES_CONFIG, 'caseDetailReadSpecs'), titles);
}

export { runsIn, PAGES_CONFIG };
