// RISC-54 AC2, the part a file check can prove: the card's own spec e2e/risc-54-screening-link.spec.ts holds the old
// "details link to screening the counterparty" steps verbatim up to the URL line, it runs once, in the main
// config's desktop project, and no deferred pattern leaves it out. That it passes is the pipeline's "E2E tests"
// step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { runsIn } from './risc29-pages.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const SPEC = 'e2e/risc-54-screening-link.spec.ts';
const TITLE = 'RISC-54 transaction details AC2 details link to screening the counterparty, up to the URL /screening?name=';

// The old test's lines (risc-lab cba2465 e2e/transactions.spec.ts), up to and including the URL check.
const OLD_STEPS = [
	"await page.goto('/transactions?flagged=true');",
	'await app.rows().first().click();',
	'const modal = app.dialog(/^Transaction T\\d+/);',
	"await expect(modal).toContainText('Flagged by monitoring');",
	"await modal.getByRole('link', { name: 'Screen counterparty' }).click();",
	'await expect(page).toHaveURL(/\\/screening\\?name=/);'
];

test('AC2 the spec holds the old steps in order, up to the URL line', () => {
	const body = text(SPEC);
	const old = text('e2e/transactions.spec.ts');
	let at = 0;
	for (const step of OLD_STEPS) {
		assert.ok(old.includes(step), `the old spec has: ${step}`);
		const found = body.indexOf(step, at);
		assert.ok(found >= 0, `${SPEC} has, in order: ${step}`);
		at = found + step.length;
	}
	assert.doesNotMatch(body, /getByRole\('heading'/,'the Screening heading is outside the agreed inputs');
});

test('AC2 the spec runs in the main desktop project only, and no deferred pattern leaves it out', () => {
	assert.equal(runsIn('playwright.config.ts', 'desktop', SPEC), true, 'main run, desktop');
	assert.equal(runsIn('playwright.config.ts', 'mobile', SPEC), false, 'main run, mobile');
	assert.deepEqual(pick(patterns('playwright.config.ts', 'deferredSpecs'), [TITLE]), [], 'deferredSpecs');
	for (const project of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', 'transactions-desktop', 'transactions-phone', 'transactions-details-desktop']) {
		assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}`);
	}
});
