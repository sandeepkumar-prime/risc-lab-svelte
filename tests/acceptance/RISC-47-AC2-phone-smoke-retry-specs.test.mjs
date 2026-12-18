// RISC-47 AC2, the part a file check can prove: the old phone-layout spec (e2e/ref-mobile.spec.ts, the reference's
// mobile.spec.ts) and e2e/resilience.spec.ts are still byte for byte the reference's (risc-lab cba2465), and the
// case-detail projects select exactly the /cases/CS-02051 phone row, the /cases/CS-02051 smoke row and "a failed
// detail request can be retried once the backend recovers", each in the project with the reference's device. The
// other rows of those describe blocks are not selected. That the three pass is the pipeline's "E2E tests" step on
// the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, PAGES_CONFIG, PHONE, runsIn, selected } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const PHONE_ROW = 'Mobile layout /cases/CS-02051 has no horizontal page scroll';
const SMOKE_ROW = 'Smoke: every route renders without errors /cases/CS-02051';
const RETRY = 'Fault tolerance a failed detail request can be retried once the backend recovers';

const OTHER = [
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Fault tolerance a slow backend shows loading placeholders before data arrives',
	'Fault tolerance stored data from an older seed version is replaced',
	'Fault tolerance corrupt stored data is ignored and the seed is rebuilt',
	'Persistence work survives a reload and a new sign-in in the same browser',
	'Persistence turning persistence off keeps changes in memory only',
	'Persistence every browser context starts from the same pristine dataset',
	'Keyboard and accessibility basics sign-in works with the keyboard alone',
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape',
	'Keyboard and accessibility basics confirmation dialogs focus their comment box',
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading',
	'Mobile layout alert triage is possible on a phone'
];

test('AC2 the old resilience and phone-layout specs are in e2e/ byte for byte', () => {
	assert.ok(exists(RESILIENCE), `${RESILIENCE} is missing`);
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.ok(exists(MOBILE), `${MOBILE} is missing`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/cases\/CS-02051',/, 'resilience.spec.ts smoke-tests /cases/CS-02051');
	assert.match(text(RESILIENCE), /test\('a failed detail request can be retried once the backend recovers'/);
	assert.match(text(MOBILE), /'\/cases\/CS-02051'/, 'ref-mobile.spec.ts checks /cases/CS-02051');
});

test('AC2 the case-detail projects select the /cases/CS-02051 phone and smoke rows and the retry test, and no other row', () => {
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(selected(smoke), [SMOKE_ROW]);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(selected(phone), [PHONE_ROW]);
	assert.deepEqual(selected([RETRY]), [RETRY]);
	assert.deepEqual(selected(OTHER), []);
});

test('AC2 resilience runs in the desktop project and the phone spec in the phone project, each on the reference device', () => {
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, RESILIENCE), true, `${DESKTOP}: resilience.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, RESILIENCE), false, `${PHONE}: not resilience.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, MOBILE), true, `${PHONE}: ref-mobile.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, MOBILE), false, `${DESKTOP}: not ref-mobile.spec.ts`);
});
