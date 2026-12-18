// RISC-51 AC2, the part a file check can prove: the old auth, resilience and phone-layout specs (e2e/auth.spec.ts,
// e2e/resilience.spec.ts, and e2e/ref-mobile.spec.ts, the reference's mobile.spec.ts) are still byte for byte the
// reference's (risc-lab cba2465), and the case-list projects select exactly "Authentication the session survives a
// full page reload", the /cases smoke row and the /cases phone row, each in the project with the reference's device,
// and no other row of those files; no other run selects the three (the main run keeps them in its deferred list,
// which RISC-11's and RISC-15's tests pin). That the three pass is the pipeline's "E2E tests" step on the card's
// last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, MAIN_CONFIG, ONBOARDING_CONFIG, PAGES_CONFIG, PHONE, otherLists, pick, runsIn, selected } from './risc51-case-list.mjs';

const AUTH = 'e2e/auth.spec.ts';
const AUTH_BLOB = '6be7e164a547c0285e8b2cf57653e7537c7b21a5'; // risc-lab cba2465 e2e/auth.spec.ts
const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const SESSION = 'Authentication the session survives a full page reload';
const SMOKE_ROW = 'Smoke: every route renders without errors /cases';
const PHONE_ROW = 'Mobile layout /cases has no horizontal page scroll';
const AC2 = [SESSION, SMOKE_ROW, PHONE_ROW];

/** "<describe> <test>" for every literal test title of a spec file (template titles are listed above). */
function literalTitles(file) {
	const body = text(file);
	const describes = [...body.matchAll(/test\.describe\('([^']+)'/g)].map((m) => ({ at: m.index, name: m[1] }));
	return [...body.matchAll(/^\s*test\('([^']+)'/gm)].map((m) => `${describes.filter((d) => d.at < m.index).at(-1).name} ${m[1]}`);
}

test('AC2 the old auth, resilience and phone-layout specs are in e2e/ byte for byte', () => {
	for (const [file, hash] of [[AUTH, AUTH_BLOB], [RESILIENCE, RESILIENCE_BLOB], [MOBILE, MOBILE_BLOB]]) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
	assert.match(text(AUTH), /test\('the session survives a full page reload'/);
	assert.match(text(RESILIENCE), /\['\/cases', \/\^Cases\$\/, 'Cases · RiskGuard'\]/, 'resilience.spec.ts smoke-tests /cases');
	assert.match(text(MOBILE), /for \(const path of \['\/dashboard', '\/alerts', '\/alerts\/AL-00051', '\/transactions', '\/screening', '\/cases', /, 'ref-mobile.spec.ts checks /cases');
});

test('AC2 the case-list projects select the session test, the /cases smoke row and the /cases phone row, and no other title of those files', () => {
	assert.deepEqual(selected(AC2), AC2);
	const all = [
		...literalTitles(AUTH),
		...literalTitles(RESILIENCE),
		...literalTitles(MOBILE),
		...ROUTES.map((r) => `Smoke: every route renders without errors ${r}`),
		...MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`)
	];
	assert.ok(all.length > 50, `${all.length} titles read`);
	assert.deepEqual(selected(all), AC2);
});

test('AC2 auth and resilience run in the desktop project and the phone spec in the phone project, each on the reference device', () => {
	for (const file of [AUTH, RESILIENCE]) {
		assert.equal(runsIn(PAGES_CONFIG, DESKTOP, file), true, `${DESKTOP}: ${file}`);
		assert.equal(runsIn(PAGES_CONFIG, PHONE, file), false, `${PHONE}: not ${file}`);
	}
	assert.equal(runsIn(PAGES_CONFIG, PHONE, MOBILE), true, `${PHONE}: ${MOBILE}`);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, MOBILE), false, `${DESKTOP}: not ${MOBILE}`);
});

test('AC2 no other run selects the three: the other lists leave them out and the main run keeps them deferred', () => {
	const lists = otherLists();
	for (const name of ['pageSpecs', 'alertQueueSpecs', 'caseDetailReadSpecs', 'onboardingSpecs']) assert.deepEqual(pick(lists[name], AC2), [], name);
	assert.deepEqual(pick(lists.deferredSpecs, [SESSION, PHONE_ROW]), [SESSION, PHONE_ROW], 'the main run defers the session test and the /cases phone row');
	assert.equal(runsIn(MAIN_CONFIG, 'desktop', RESILIENCE), false, 'main run, desktop: not resilience.spec.ts');
	assert.equal(runsIn(MAIN_CONFIG, 'mobile', RESILIENCE), false, 'main run, mobile: not resilience.spec.ts');
	assert.equal(runsIn(MAIN_CONFIG, 'mobile', AUTH), false, 'main run, mobile: not auth.spec.ts');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', AUTH), false, 'onboarding run: not auth.spec.ts');
});
