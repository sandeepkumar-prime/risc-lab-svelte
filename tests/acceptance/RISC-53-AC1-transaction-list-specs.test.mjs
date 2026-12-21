// RISC-53 AC1, the part a file check can prove: the old app's e2e/transactions.spec.ts is in the app byte for byte
// (git blob hash at risc-lab cba2465); the pages run's `transactions-desktop` project, whose grep is
// `transactionListSpecs`, selects its nine list specs and not the other three (two wait for RISC-54, one for a
// Screening page); the main run leaves the file out, and no other list selects the nine, so each runs once.
// That the nine pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const SPEC = 'e2e/transactions.spec.ts';
const REFERENCE_BLOB = '04db350e03fdac87a1c2b86eaea1e5685448c2b8'; // risc-lab cba2465 e2e/transactions.spec.ts
const PROJECT = 'transactions-desktop';
const LIST = 'transactionListSpecs';

const LIST_SPECS = [
	'shows totals for the full ledger and 25 rows per page',
	'channel chips filter and combine',
	'direction and monitoring-flag selects filter the ledger',
	'the flagged KPI card toggles a flagged-only view',
	'quick date ranges narrow the period',
	'sorting by amount puts the largest transaction first',
	'customer deep link scopes the ledger and can be cleared',
	'searching for nonsense shows an empty state with a reset',
	'exports the current view as CSV'
].map((t) => `Transaction explorer ${t}`);

const DEFERRED = [
	'advanced filters: amount range and counterparty country',
	'clicking a row opens the transaction details',
	'details link to screening the counterparty'
].map((t) => `Transaction explorer ${t}`);

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC1 the old transactions e2e spec is in e2e/ byte for byte', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const body = text(SPEC);
	for (const t of [...LIST_SPECS, ...DEFERRED]) assert.ok(body.includes(`test('${t.replace('Transaction explorer ', '')}'`), `${SPEC}: ${t}`);
});

test('AC1 the transactions-desktop project greps transactionListSpecs alone, on desktop, in transactions.spec.ts', () => {
	const b = block(PROJECT);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, SPEC), true, SPEC);
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/cases.spec.ts', 'e2e/customers.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, other), false, `not ${other}`);
	}
});

test('AC1 transactionListSpecs selects the nine list specs and none of the three deferred', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.deepEqual(pick(list, LIST_SPECS), LIST_SPECS);
	assert.deepEqual(pick(list, DEFERRED), []);
});

test('AC1 no other list or run selects the nine, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), LIST_SPECS), [], 'pageSpecs');
	for (const other of ['alertQueueSpecs', 'caseDetailReadSpecs', 'caseDetailActionSpecs', 'caseListSpecs']) {
		assert.deepEqual(pick(patterns(PAGES_CONFIG, other), LIST_SPECS), [], other);
	}
	assert.deepEqual(pick(onboardingPatterns(), LIST_SPECS), [], 'onboardingSpecs');
	for (const project of ['desktop', 'mobile']) {
		assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not ${SPEC}`);
	}
	for (const project of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone']) {
		assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}: not ${SPEC}`);
	}
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
