// RISC-29 AC2, the part a file check can prove: the old app's phone-layout test for /customers
// (e2e/ref-mobile.spec.ts, the reference's mobile.spec.ts, already in the app from RISC-15) and the old
// e2e/resilience.spec.ts (byte for byte, git blob hash at risc-lab cba2465) are selected for exactly the
// /customers rows: the phone check, the /customers smoke row and "stored data from an older seed version is
// replaced". The rest of resilience.spec.ts waits for its pages. That the three pass is the pipeline's
// "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, e2eRunsBothConfigs, PAGES_CONFIG, runsIn, selected } from './risc29-pages.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];

const OTHER_RESILIENCE = [
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Fault tolerance a failed detail request can be retried once the backend recovers',
	'Fault tolerance a slow backend shows loading placeholders before data arrives',
	'Fault tolerance corrupt stored data is ignored and the seed is rebuilt',
	'Persistence work survives a reload and a new sign-in in the same browser',
	'Persistence turning persistence off keeps changes in memory only',
	'Persistence every browser context starts from the same pristine dataset',
	'Keyboard and accessibility basics sign-in works with the keyboard alone',
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape',
	'Keyboard and accessibility basics confirmation dialogs focus their comment box',
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading'
];

test('AC2 the old resilience and phone-layout specs are in e2e/ byte for byte', () => {
	assert.ok(exists(RESILIENCE), `${RESILIENCE} is missing`);
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.ok(exists(MOBILE), `${MOBILE} is missing`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
});

test('AC2 the e2e run selects the /customers phone check and smoke row and the older-seed test, and no other row', () => {
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(selected(smoke), ['Smoke: every route renders without errors /customers']);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(selected(phone), ['Mobile layout /customers has no horizontal page scroll']);
	assert.deepEqual(selected(['Fault tolerance stored data from an older seed version is replaced']), ['Fault tolerance stored data from an older seed version is replaced']);
	assert.deepEqual(selected(OTHER_RESILIENCE), []);
});

test('AC2 resilience runs on desktop and the phone spec on mobile in the pages run; the main run leaves resilience out', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', RESILIENCE), true, 'resilience: pages run, desktop');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', RESILIENCE), false, 'resilience: pages run, not mobile');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', MOBILE), true, 'phone spec: pages run, mobile');
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', MOBILE), false, 'phone spec: pages run, not desktop');
	assert.equal(runsIn('playwright.config.ts', 'desktop', RESILIENCE), false, 'resilience: main run, not desktop');
	assert.equal(runsIn('playwright.config.ts', 'mobile', RESILIENCE), false, 'resilience: main run, not mobile');
	assert.ok(e2eRunsBothConfigs(), 'npm run test:e2e runs the main config, then the pages config');
});
