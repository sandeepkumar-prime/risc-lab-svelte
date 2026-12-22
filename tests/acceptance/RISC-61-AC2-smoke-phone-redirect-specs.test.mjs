// RISC-61 AC2, the part a file check can prove: the old resilience, phone-layout and shell-navigation specs are still
// byte for byte the reference's (risc-lab cba2465); userManagementSpecs selects exactly the /admin smoke row and the
// /admin phone row, not those of /admin/audit and /admin/system (RISC-62's); each runs on the reference's device; and
// the two redirects run in the main config, which does not defer them. That the four pass is the pipeline's "E2E
// tests" step on the card's last commit. As RISC-56's AC2.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, runsIn } from './risc29-pages.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts
const SHELL = 'e2e/shell-navigation.spec.ts';
const SHELL_BLOB = 'e46366f750c0a1b8f0e40a465d6602ebca51d719'; // risc-lab cba2465 e2e/shell-navigation.spec.ts

const PATHS = ['/dashboard', '/alerts', '/screening', '/cases', '/customers', '/sar', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const REDIRECTS = [
	'Role-based navigation investigator deep-linking to /admin is redirected with an explanation',
	'Role-based navigation analyst deep-linking to /admin/audit is redirected with an explanation'
];

function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC2 the old resilience, phone-layout and shell specs are in e2e/ byte for byte and hold the four rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.equal(blob(SHELL), SHELL_BLOB, `${SHELL} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/admin', \/\^Administration\$\/, 'Administration · RiskGuard'\]/);
	assert.match(text(MOBILE), /'\/admin', '\/admin\/audit'/);
	assert.match(text(SHELL), /\['analyst', '\/admin\/audit'\]/);
	assert.match(text(SHELL), /\['investigator', '\/admin'\]/);
});

test('AC2 userManagementSpecs selects the /admin smoke and phone rows and no other address', () => {
	const list = patterns(PAGES_CONFIG, 'userManagementSpecs');
	const smoke = PATHS.map((p) => `Smoke: every route renders without errors ${p}`);
	assert.deepEqual(pick(list, smoke), ['Smoke: every route renders without errors /admin']);
	const phone = PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(pick(list, phone), ['Mobile layout /admin has no horizontal page scroll']);
});

test('AC2 the smoke row runs in admin-users-desktop and the phone row in admin-users-phone, on the reference devices', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'admin-users-desktop', RESILIENCE), true, 'desktop: resilience.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-users-desktop', MOBILE), false, 'desktop: not ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-users-phone', MOBILE), true, 'phone: ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'admin-users-phone', RESILIENCE), false, 'phone: not resilience.spec.ts');
	for (const name of ['admin-users-desktop', 'admin-users-phone']) {
		assert.match(block(name), /grep:\s*userManagementSpecs\s*,/, `${name} greps userManagementSpecs`);
		assert.doesNotMatch(block(name), /grepInvert/);
	}
	assert.match(block('admin-users-desktop'), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.match(block('admin-users-phone'), /use:\s*project\('mobile'\)\.use/, "the main mobile project's use");
});

test('AC2 the two redirects run in the main config and are not deferred', () => {
	assert.equal(runsIn('playwright.config.ts', 'desktop', SHELL), true, `main run: ${SHELL}`);
	assert.deepEqual(pick(patterns('playwright.config.ts', 'deferredSpecs'), REDIRECTS), []);
});
