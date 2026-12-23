// RISC-58 AC2, the part a file check can prove: the old resilience and phone-layout specs are still byte for byte
// the reference's (risc-lab cba2465); sarListSpecs selects exactly the /sar smoke row (not /sar/SAR-00501, RISC-59's)
// and the /sar phone row; the smoke row runs in the desktop project and the phone row in the phone project, on the
// reference's devices. The role guard: the old shell-navigation spec is unchanged and its role tests that name the
// SAR area (each persona's sidebar links, the analyst sent away from /sar) run in the main desktop project and are
// not deferred; /sar's layout still asks for AREA_ROLES.sar, which is investigator, compliance officer and admin.
// That these rows pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, LIST, PAGES_CONFIG, PHONE, block, patterns, pick, runsIn, selected } from './risc58-sar-list.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts
const SHELL = 'e2e/shell-navigation.spec.ts';
const SHELL_BLOB = 'e46366f750c0a1b8f0e40a465d6602ebca51d719'; // risc-lab cba2465 e2e/shell-navigation.spec.ts
const SAR = 'e2e/sar.spec.ts';
const MAIN = 'playwright.config.ts';

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const SMOKE_ROW = 'Smoke: every route renders without errors /sar';
const PHONE_ROW = 'Mobile layout /sar has no horizontal page scroll';

const ROLE_TESTS = [
	...['analyst', 'investigator', 'officer', 'admin'].map((p) => `Role-based navigation ${p} sees exactly the permitted sidebar links`),
	'Role-based navigation analyst deep-linking to /sar is redirected with an explanation'
];

const OTHER = [
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading',
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape',
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Mobile layout alert triage is possible on a phone'
];

test('AC2 the old resilience, phone-layout and shell-navigation specs are in e2e/ byte for byte and hold the rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.equal(blob(SHELL), SHELL_BLOB, `${SHELL} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/sar', \/\^SAR filings\$\/, 'SAR filings · RiskGuard'\]/);
	assert.match(text(MOBILE), /'\/sar'/);
	assert.match(text(SHELL), /\['analyst', '\/sar'\]/);
});

test('AC2 sarListSpecs selects the /sar smoke and phone rows, and no other row', () => {
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(selected(smoke), [SMOKE_ROW]);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(selected(phone), [PHONE_ROW]);
	assert.deepEqual(selected(OTHER), []);
	assert.deepEqual(selected(ROLE_TESTS), [], 'the role tests run in the main run, not here');
});

test('AC2 the smoke row runs in sar-list-desktop and the phone row in sar-list-phone, on the reference devices', () => {
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, RESILIENCE), true, 'desktop: resilience.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, MOBILE), false, 'desktop: not ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, PHONE, MOBILE), true, 'phone: ref-mobile.spec.ts');
	for (const other of [RESILIENCE, SAR]) assert.equal(runsIn(PAGES_CONFIG, PHONE, other), false, `phone: not ${other}`);
	assert.match(block(PHONE), new RegExp(`grep:\\s*${LIST}\\s*,`), `${PHONE} greps ${LIST}`);
	assert.doesNotMatch(block(PHONE), /grepInvert/);
	assert.match(block(PHONE), /use:\s*project\('mobile'\)\.use/, "the main mobile project's use");
	assert.match(block(DESKTOP), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
});

test('AC2 the role tests naming the SAR area run in the main desktop project and are not deferred', () => {
	assert.equal(runsIn(MAIN, 'desktop', SHELL), true, `main desktop: ${SHELL}`);
	assert.deepEqual(pick(patterns(MAIN, 'deferredSpecs'), ROLE_TESTS), [], 'deferredSpecs');
	assert.doesNotMatch(text(MAIN), /^\s*grep:/m, 'the main run has no grep that could leave them out');
});

test('AC2 /sar still asks for the SAR area roles: investigator, compliance officer and admin', () => {
	assert.match(text('src/routes/(app)/sar/+layout.ts'), /requireRole\(AREA_ROLES\.sar\)/);
	const nav = text('src/lib/layout/nav.ts');
	assert.match(nav, /sar: \['investigator', 'compliance_officer', 'admin'\]/, 'AREA_ROLES.sar');
	assert.match(nav, /label: 'SAR filings'[^}]*roles: \['investigator', 'compliance_officer', 'admin'\]/, 'the sidebar link');
});
