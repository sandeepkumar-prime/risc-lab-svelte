// RISC-58 helpers for AC1 and AC2: the pages run's two SAR list projects, each with `sarListSpecs` as its own grep
// (as RISC-51's, RISC-53's and RISC-56's), and every other title list of every Playwright config, so a test can show
// that no other run selects this card's titles. That the selected tests pass is the pipeline's "E2E tests" step on
// the card's last commit (docs/cards/RISC-58.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, patterns, pick, runsIn } from './risc47-case-detail.mjs';

export const DESKTOP = 'sar-list-desktop';
export const PHONE = 'sar-list-phone';
export const LIST = 'sarListSpecs';
export const CONFIGS = ['playwright.config.ts', PAGES_CONFIG, 'playwright.onboarding.config.ts', 'playwright.alert-detail.config.ts', 'playwright.profile.config.ts'];

/** The project's block in a config, from its name to the next project; declared exactly once. */
export function block(name, file = PAGES_CONFIG) {
	const config = text(file);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${file}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${file}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** The project names of a config, in order. */
export function projectNames(file) {
	return [...text(file).matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
}

/** Every `const <name>: RegExp[] = [...]` list of every config but this card's and the main run's deferred list. */
export function otherSelectingLists() {
	const out = [];
	for (const file of CONFIGS) {
		for (const m of text(file).matchAll(/const (\w+): RegExp\[\]/g)) {
			if (m[1] === LIST || m[1] === 'deferredSpecs') continue;
			out.push([`${file} ${m[1]}`, patterns(file, m[1])]);
		}
	}
	assert.ok(out.length >= 8, 'the other lists are found');
	return out;
}

/** The titles the SAR list projects select. */
export const selected = (titles) => pick(patterns(PAGES_CONFIG, LIST), titles);

export { PAGES_CONFIG, patterns, pick, runsIn };
