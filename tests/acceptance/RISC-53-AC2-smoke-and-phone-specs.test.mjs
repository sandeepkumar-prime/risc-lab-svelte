// RISC-53 AC2, the part a file check can prove: the old resilience and phone-layout specs are still byte for byte
// the reference's (risc-lab cba2465); transactionListSpecs selects exactly the /transactions smoke row and the
// /transactions phone row of them (not the keyboard spec's "table rows open with Enter…", which waits for RISC-54),
// the smoke row in the desktop project and the phone row in the phone project, each on the reference's device.
// That the two pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, runsIn } from './risc29-pages.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const SMOKE_ROW = 'Smoke: every route renders without errors /transactions';
const PHONE_ROW = 'Mobile layout /transactions has no horizontal page scroll';

const OTHER = [
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape',
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading',
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Fault tolerance a slow backend shows loading placeholders before data arrives',
	'Mobile layout alert triage is possible on a phone'
];

function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC2 the old resilience and phone-layout specs are in e2e/ byte for byte and hold the /transactions rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/transactions', \/\^Transactions\$\/, 'Transactions · RiskGuard'\]/);
	assert.match(text(MOBILE), /'\/transactions'/);
});

test('AC2 transactionListSpecs selects the /transactions smoke and phone rows, and no other row', () => {
	const list = patterns(PAGES_CONFIG, 'transactionListSpecs');
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(pick(list, smoke), [SMOKE_ROW]);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(pick(list, phone), [PHONE_ROW]);
	assert.deepEqual(pick(list, OTHER), []);
});

test('AC2 the smoke row runs in transactions-desktop and the phone row in transactions-phone, on the reference devices', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'transactions-desktop', RESILIENCE), true, 'desktop: resilience.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'transactions-desktop', MOBILE), false, 'desktop: not ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'transactions-phone', MOBILE), true, 'phone: ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'transactions-phone', RESILIENCE), false, 'phone: not resilience.spec.ts');
	assert.match(block('transactions-phone'), /grep:\s*transactionListSpecs\s*,/, 'phone project greps transactionListSpecs');
	assert.doesNotMatch(block('transactions-phone'), /grepInvert/);
	assert.match(block('transactions-phone'), /use:\s*project\('mobile'\)\.use/, "the main mobile project's use");
	assert.match(block('transactions-desktop'), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
});
