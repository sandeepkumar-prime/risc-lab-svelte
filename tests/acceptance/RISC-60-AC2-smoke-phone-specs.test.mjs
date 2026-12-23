// RISC-60 AC2, the part a file check can prove: the old resilience and phone-layout specs are still byte for byte the
// reference's (risc-lab cba2465); ruleSpecs selects exactly the /rules and /rules/R001 smoke rows and phone rows (each
// anchored, so /rules does not also take /rules/R001's row, and no other route's row); the smoke rows run in
// rules-desktop and the phone rows in rules-phone, each on the reference's device; no other list of the pages run
// selects them. That the four pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, pagePatterns } from './risc29-pages.mjs';
import { DESKTOP, OTHER_LISTS, PAGES_CONFIG, PHONE, PHONE_ROWS, SMOKE, patterns, pick, runsIn, selected } from './risc60-rules.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts
const RULES = 'e2e/rules.spec.ts';

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];

const OTHER = [
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading',
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Fault tolerance a failed detail request can be retried once the backend recovers',
	'Mobile layout sidebar is hidden behind a menu button',
	'Mobile layout alert triage is possible on a phone'
];

test('AC2 the old resilience and phone-layout specs are in e2e/ byte for byte and hold the four rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.ok(text(RESILIENCE).includes("['/rules', /^Detection rules$/, 'Detection rules · RiskGuard'],"), 'smoke row /rules');
	assert.ok(text(RESILIENCE).includes("['/rules/R001', /^TM-CASH-01/, ''],"), 'smoke row /rules/R001');
	assert.match(text(MOBILE), /'\/rules', '\/rules\/R001'/, 'phone rows /rules and /rules/R001');
});

test('AC2 ruleSpecs selects the /rules and /rules/R001 smoke and phone rows, and no other row', () => {
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(selected(smoke), SMOKE);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(selected(phone), PHONE_ROWS);
	assert.deepEqual(selected(OTHER), []);
});

test('AC2 the smoke rows run in rules-desktop and the phone rows in rules-phone, on the reference devices', () => {
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, RESILIENCE), true, `${DESKTOP}: resilience.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, MOBILE), false, `${DESKTOP}: not ref-mobile.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, MOBILE), true, `${PHONE}: ref-mobile.spec.ts`);
	for (const other of [RESILIENCE, RULES]) assert.equal(runsIn(PAGES_CONFIG, PHONE, other), false, `${PHONE}: not ${other}`);
});

test('AC2 no other list of the pages run selects the four rows, so each runs once', () => {
	const mine = [...SMOKE, ...PHONE_ROWS];
	assert.deepEqual(pick(pagePatterns(), mine), [], 'pageSpecs');
	for (const other of OTHER_LISTS) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), mine), [], other);
});
