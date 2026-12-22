// RISC-57 AC2, the part a file check can prove: the old resilience and transactions specs are still byte for byte the
// reference's (risc-lab cba2465), and screeningListSpecs selects exactly the /screening/history and
// /screening/watchlists smoke rows and "details link to screening the counterparty", which no other list selects,
// in the desktop project. That the three pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { profilePatterns } from './risc30-profile.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const TRANSACTIONS = 'e2e/transactions.spec.ts';
const TRANSACTIONS_BLOB = '04db350e03fdac87a1c2b86eaea1e5685448c2b8'; // risc-lab cba2465 e2e/transactions.spec.ts
const PROJECT = 'screening-lists-desktop';

const SMOKE = 'Smoke: every route renders without errors ';
const THREE = [`${SMOKE}/screening/history`, `${SMOKE}/screening/watchlists`, 'Transaction explorer details link to screening the counterparty'];

/** Every title of the two files, as Playwright's grep sees it; the smoke rows are built from the file's ROUTES. */
function titles() {
	const out = [...text(RESILIENCE).matchAll(/^\s*\['(\/[^']*)'/gm)].map((m) => `${SMOKE}${m[1]}`);
	assert.ok(out.length >= 15, 'the smoke rows are found');
	for (const file of [RESILIENCE, TRANSACTIONS]) {
		let describe = '';
		for (const m of text(file).matchAll(/^\s*test(\.describe)?\('([^']+)'/gm)) {
			if (m[1]) describe = m[2];
			else out.push(`${describe} ${m[2]}`);
		}
	}
	return out;
}

test('AC2 the old resilience and transactions specs are in e2e/ byte for byte', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(TRANSACTIONS), TRANSACTIONS_BLOB, `${TRANSACTIONS} differs from risc-lab cba2465`);
});

test('AC2 screeningListSpecs selects the two smoke rows and the screening link row, and no other row of those files', () => {
	assert.deepEqual(pick(patterns(PAGES_CONFIG, 'screeningListSpecs'), titles()), THREE);
	for (const file of [RESILIENCE, TRANSACTIONS]) assert.equal(runsIn(PAGES_CONFIG, PROJECT, file), true, file);
	for (const file of ['e2e/ref-mobile.spec.ts', 'e2e/customers.spec.ts', 'e2e/cases.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, file), false, `not ${file}`);
	}
});

test('AC2 no other list or run selects the three, so each runs once', () => {
	const lists = [...text(PAGES_CONFIG).matchAll(/^export const (\w+): RegExp\[\]/gm)].map((m) => m[1]).filter((n) => n !== 'screeningListSpecs');
	for (const other of lists) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), THREE), [], other);
	assert.deepEqual(pick(pagePatterns(), THREE), [], 'pageSpecs');
	assert.deepEqual(pick(onboardingPatterns(), THREE), [], 'onboardingSpecs');
	assert.deepEqual(pick(profilePatterns(), THREE), [], 'profile specs');
	for (const file of [RESILIENCE, TRANSACTIONS]) assert.equal(runsIn('playwright.config.ts', 'desktop', file), false, `main run: not ${file}`);
});
