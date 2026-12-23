// RISC-62 AC2, the part a file check can prove: the old resilience, phone-layout and shell-navigation specs are still
// byte for byte the reference's (risc-lab cba2465); auditSystemSpecs selects exactly the /admin/audit and /admin/system
// smoke and phone rows and the outage test, and no other list takes them; each runs on the reference's device; and the
// analyst's redirect from /admin/audit runs in the main config, which does not defer it. That they pass is the
// pipeline's "E2E tests" step on the card's last commit. As RISC-61's AC2.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts
const SHELL = 'e2e/shell-navigation.spec.ts';
const SHELL_BLOB = 'e46366f750c0a1b8f0e40a465d6602ebca51d719'; // risc-lab cba2465 e2e/shell-navigation.spec.ts

const PATHS = ['/dashboard', '/alerts', '/screening', '/cases', '/customers', '/sar', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const OUTAGE = 'Fault tolerance API outages show a recoverable error state, and the admin can restore service';
const MINE = [
	OUTAGE,
	'Smoke: every route renders without errors /admin/audit',
	'Smoke: every route renders without errors /admin/system',
	'Mobile layout /admin/audit has no horizontal page scroll',
	'Mobile layout /admin/system has no horizontal page scroll'
];
const REDIRECT = 'Role-based navigation analyst deep-linking to /admin/audit is redirected with an explanation';
const OTHER_LISTS = [
	'alertQueueSpecs',
	'caseDetailReadSpecs',
	'caseDetailActionSpecs',
	'caseListSpecs',
	'caseCreateSpecs',
	'transactionListSpecs',
	'transactionDetailSpecs',
	'screeningSearchSpecs',
	'userManagementSpecs',
	'screeningListSpecs'
];

function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC2 the old resilience, phone-layout and shell specs are in e2e/ byte for byte and hold the rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.equal(blob(SHELL), SHELL_BLOB, `${SHELL} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/admin\/audit', \/\^Administration\$\/, 'Audit trail · RiskGuard'\]/);
	assert.match(text(RESILIENCE), /\['\/admin\/system', \/\^Administration\$\/, 'System · RiskGuard'\]/);
	assert.match(text(RESILIENCE), /test\('API outages show a recoverable error state, and the admin can restore service'/);
	assert.match(text(MOBILE), /'\/admin', '\/admin\/audit', '\/admin\/system'/);
	assert.match(text(SHELL), /\['analyst', '\/admin\/audit'\]/);
});

test('AC2 auditSystemSpecs selects the two smoke rows, the two phone rows and the outage test, no other address', () => {
	const list = patterns(PAGES_CONFIG, 'auditSystemSpecs');
	const smoke = PATHS.map((p) => `Smoke: every route renders without errors ${p}`);
	assert.deepEqual(pick(list, smoke), ['Smoke: every route renders without errors /admin/audit', 'Smoke: every route renders without errors /admin/system']);
	const phone = PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(pick(list, phone), ['Mobile layout /admin/audit has no horizontal page scroll', 'Mobile layout /admin/system has no horizontal page scroll']);
	assert.deepEqual(pick(list, [OUTAGE]), [OUTAGE]);
});

test('AC2 no other list of the pages run selects them, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), MINE), [], 'pageSpecs');
	for (const other of OTHER_LISTS) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), MINE), [], other);
	assert.equal(runsIn('playwright.config.ts', 'desktop', RESILIENCE), false, `main run: not ${RESILIENCE}`);
});

test('AC2 the smoke rows and outage test run in admin-system-desktop and the phone rows in admin-system-phone', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'admin-system-desktop', RESILIENCE), true, 'desktop: resilience.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-system-desktop', MOBILE), false, 'desktop: not ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-system-phone', MOBILE), true, 'phone: ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-system-phone', RESILIENCE), false, 'phone: not resilience.spec.ts');
	for (const name of ['admin-system-desktop', 'admin-system-phone']) {
		assert.match(block(name), /grep:\s*auditSystemSpecs\s*,/, `${name} greps auditSystemSpecs`);
		assert.doesNotMatch(block(name), /grepInvert/);
	}
	assert.match(block('admin-system-desktop'), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.match(block('admin-system-phone'), /use:\s*project\('mobile'\)\.use/, "the main mobile project's use");
});

test('AC2 the analyst redirect from /admin/audit runs in the main config and is not deferred', () => {
	assert.equal(runsIn('playwright.config.ts', 'desktop', SHELL), true, `main run: ${SHELL}`);
	assert.deepEqual(pick(patterns('playwright.config.ts', 'deferredSpecs'), [REDIRECT]), []);
});
