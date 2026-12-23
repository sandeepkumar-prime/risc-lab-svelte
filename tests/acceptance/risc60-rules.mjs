// RISC-60 helpers for AC1 and AC2: which reference titles the pages run's two rules projects select, and that no
// other list or run selects them. Each project has `ruleSpecs` as its own grep (playwright.pages.config.ts), as the
// case, transaction and screening projects have theirs, because earlier cards' acceptance tests pin the run's
// top-level grep, the other lists and the test:e2e script. That the selected tests pass is the pipeline's "E2E tests"
// step on the card's last commit (docs/cards/RISC-60.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, runsIn } from './risc29-pages.mjs';
import { patterns, pick } from './risc47-case-detail.mjs';
import { projectNames } from './risc51-case-list.mjs';

export const DESKTOP = 'rules-desktop';
export const PHONE = 'rules-phone';
export const LIST = 'ruleSpecs';

export const LIBRARY = [
	'lists all ten rules with summary KPIs',
	'enabling a rule versions it',
	'disabling a rule needs explicit confirmation; cancelling keeps it on'
].map((t) => `Detection rule library ${t}`);

export const EDITOR = [
	'shows thresholds, definition and an empty backtest',
	'out-of-range thresholds are rejected and block publishing',
	'backtesting compares current and proposed thresholds without changing the rule',
	'publishing creates a new version',
	'discard reverts unsaved threshold changes',
	'navigating away with unsaved changes asks first',
	'"View alerts" opens the queue filtered by rule code',
	'multi-parameter rules render every threshold'
].map((t) => `Rule editor ${t}`);

export const SMOKE = ['/rules', '/rules/R001'].map((r) => `Smoke: every route renders without errors ${r}`);
export const PHONE_ROWS = ['/rules', '/rules/R001'].map((p) => `Mobile layout ${p} has no horizontal page scroll`);

/** Every list of the pages run but this card's, and every project but this card's two. */
export const OTHER_LISTS = ['pageSpecs', 'alertQueueSpecs', 'caseDetailReadSpecs', 'caseDetailActionSpecs', 'caseListSpecs', 'caseCreateSpecs', 'transactionListSpecs', 'screeningSearchSpecs', 'transactionDetailSpecs'];
export const OTHER_PROJECTS = ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', 'case-create-desktop', 'transactions-desktop', 'transactions-phone', 'transactions-details-desktop', 'screening-desktop', 'screening-phone'];

/** The project's block in the pages config, from its name to the next project. */
export function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${PAGES_CONFIG}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** Both rules projects grep `ruleSpecs` and nothing else, each on the main config's device. */
export function assertProjectsGrepTheList() {
	for (const name of [DESKTOP, PHONE]) {
		assert.match(block(name), new RegExp(`grep:\\s*${LIST}\\s*,`), `${name} greps ${LIST}`);
		assert.doesNotMatch(block(name), /grepInvert/, `${name} sets no grepInvert`);
	}
	assert.match(block(DESKTOP), /use:\s*project\('desktop'\)\.use/, "rules-desktop: the main desktop project's use");
	assert.match(block(PHONE), /use:\s*project\('mobile'\)\.use/, "rules-phone: the main mobile project's use");
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
}

/** The titles the rules projects select. */
export function selected(titles) {
	assertProjectsGrepTheList();
	return pick(patterns(PAGES_CONFIG, LIST), titles);
}

/** Every pattern of ruleSpecs ends with `$`. */
export function assertAnchored() {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.ok(list.length > 0, `${LIST} is not empty`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
}

export { PAGES_CONFIG, patterns, pick, projectNames, runsIn };
