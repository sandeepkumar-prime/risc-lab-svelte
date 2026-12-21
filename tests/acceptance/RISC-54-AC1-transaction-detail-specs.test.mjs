// RISC-54 AC1, the part a file check can prove: the old app's e2e/transactions.spec.ts and e2e/resilience.spec.ts
// are in the app byte for byte (git blob hashes at risc-lab cba2465), and the pages run's
// `transactions-details-desktop` project, whose grep is `transactionDetailSpecs`, selects the three specs this card
// makes pass ("advanced filters…", "clicking a row opens…", "table rows open with Enter…") and nothing else; no other
// list or run selects them, so each runs once. That the three pass is the pipeline's "E2E tests" step on the card's
// last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const TRANSACTIONS = 'e2e/transactions.spec.ts';
const RESILIENCE = 'e2e/resilience.spec.ts';
const TRANSACTIONS_BLOB = '04db350e03fdac87a1c2b86eaea1e5685448c2b8'; // risc-lab cba2465 e2e/transactions.spec.ts
const PROJECT = 'transactions-details-desktop';
const LIST = 'transactionDetailSpecs';

const SPECS = [
	'Transaction explorer advanced filters: amount range and counterparty country',
	'Transaction explorer clicking a row opens the transaction details',
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape'
];

// Neighbours in the same two files the list must not pick up.
const NOT_THIS_CARD = [
	'Transaction explorer details link to screening the counterparty',
	'Transaction explorer shows totals for the full ledger and 25 rows per page',
	'Transaction explorer exports the current view as CSV',
	'Keyboard and accessibility basics sign-in works with the keyboard alone',
	'Keyboard and accessibility basics confirmation dialogs focus their comment box'
];

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC1 the old transactions spec is in e2e/ byte for byte, and both spec files hold the three tests', () => {
	assert.equal(blob(TRANSACTIONS), TRANSACTIONS_BLOB, `${TRANSACTIONS} differs from risc-lab cba2465`);
	const tx = text(TRANSACTIONS);
	assert.ok(tx.includes("test('advanced filters: amount range and counterparty country'"), TRANSACTIONS);
	assert.ok(tx.includes("test('clicking a row opens the transaction details'"), TRANSACTIONS);
	const res = text(RESILIENCE);
	assert.ok(res.includes("test.describe('Keyboard and accessibility basics'"), RESILIENCE);
	assert.ok(res.includes("test('table rows open with Enter and dialogs close with Escape'"), RESILIENCE);
});

test('AC1 the transactions-details-desktop project greps transactionDetailSpecs alone, on desktop, in the two spec files', () => {
	const b = block(PROJECT);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, TRANSACTIONS), true, TRANSACTIONS);
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, RESILIENCE), true, RESILIENCE);
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/cases.spec.ts', 'e2e/customers.spec.ts', 'e2e/auth.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, other), false, `not ${other}`);
	}
});

test('AC1 transactionDetailSpecs selects the three specs and none of their neighbours', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.deepEqual(pick(list, SPECS), SPECS);
	assert.deepEqual(pick(list, NOT_THIS_CARD), []);
});

test('AC1 no other list or run selects the three, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), SPECS), [], 'pageSpecs');
	for (const other of ['alertQueueSpecs', 'caseDetailReadSpecs', 'caseDetailActionSpecs', 'caseListSpecs', 'transactionListSpecs']) {
		assert.deepEqual(pick(patterns(PAGES_CONFIG, other), SPECS), [], other);
	}
	assert.deepEqual(pick(onboardingPatterns(), SPECS), [], 'onboardingSpecs');
	for (const project of ['desktop', 'mobile']) {
		assert.equal(runsIn('playwright.config.ts', project, TRANSACTIONS), false, `main run, ${project}: not ${TRANSACTIONS}`);
		assert.equal(runsIn('playwright.config.ts', project, RESILIENCE), false, `main run, ${project}: not ${RESILIENCE}`);
	}
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
