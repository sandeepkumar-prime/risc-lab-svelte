// RISC-55 AC1, the part a file check can prove: the old app's e2e/dashboard.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465), and auth, resilience and the phone spec still are; the pages run's dashboard
// projects select exactly the 11 "Dashboard" specs, auth's two tests that land on the dashboard, the /dashboard
// smoke row and the /dashboard phone row, each on the reference's device, and no other title of those files; no
// other list selects them; the main run leaves dashboard.spec.ts out and keeps the other four deferred, as RISC-11's
// and RISC-15's tests pin. That the 15 pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, MAIN_CONFIG, ONBOARDING_CONFIG, PAGES_CONFIG, PHONE, assertAnchored, literalTitles, otherLists, patterns, pick, runsIn, selected } from './risc55-dashboard.mjs';

const SPEC = 'e2e/dashboard.spec.ts';
const SPEC_BLOB = 'd7dd8c4e3d55058f86761d1ee20d1b3a7908f0ee'; // risc-lab cba2465 e2e/dashboard.spec.ts
const AUTH = 'e2e/auth.spec.ts';
const AUTH_BLOB = '6be7e164a547c0285e8b2cf57653e7537c7b21a5'; // risc-lab cba2465 e2e/auth.spec.ts
const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const DASHBOARD = [
	'greets the signed-in user by first name',
	'shows the headline KPIs from the seeded dataset',
	'renders every analytics panel',
	'customer risk distribution matches the seed',
	'case pipeline counts each workflow stage',
	'the open-alerts KPI drills into the filtered alert queue',
	'the high-risk KPI drills into customers filtered to high and critical',
	'"My queue" opens my open alerts',
	'SLA panel links to the alert queue sorted by due date',
	'refresh reloads without losing data',
	'analysts see rule codes as plain text, officers as links to the rule editor'
].map((t) => `Dashboard ${t}`);
const LANDING = ['Authentication signs in with e-mail and password and lands on the dashboard', 'Authentication a persona button signs in with one click'];
const SMOKE_ROW = 'Smoke: every route renders without errors /dashboard';
const PHONE_ROW = 'Mobile layout /dashboard has no horizontal page scroll';
const AC1 = [...DASHBOARD, ...LANDING, SMOKE_ROW, PHONE_ROW];

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];

test('AC1 the old dashboard, auth, resilience and phone-layout specs are in e2e/ byte for byte', () => {
	for (const [file, hash] of [[SPEC, SPEC_BLOB], [AUTH, AUTH_BLOB], [RESILIENCE, RESILIENCE_BLOB], [MOBILE, MOBILE_BLOB]]) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
	assert.match(text(RESILIENCE), /\['\/dashboard', \/\^Good \(morning\|afternoon\|evening\), Arjun\$\/, 'Dashboard · RiskGuard'\]/, 'resilience.spec.ts smoke-tests /dashboard');
	assert.match(text(MOBILE), /for \(const path of \['\/dashboard', /, 'ref-mobile.spec.ts checks /dashboard');
});

test('AC1 dashboard.spec.ts holds exactly the 11 "Dashboard" titles this check names', () => {
	assert.deepEqual([...literalTitles(SPEC)].sort(), [...DASHBOARD].sort());
});

test('AC1 the pages config declares dashboardSpecs, every line anchored with $', () => {
	assertAnchored();
});

test('AC1 the dashboard projects select the 15 titles, and no other title of the four files', () => {
	assert.deepEqual(selected(AC1), AC1);
	const all = [
		...literalTitles(SPEC),
		...literalTitles(AUTH),
		...literalTitles(RESILIENCE),
		...literalTitles(MOBILE),
		...ROUTES.map((r) => `Smoke: every route renders without errors ${r}`),
		...MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`)
	];
	assert.ok(all.length > 60, `${all.length} titles read`);
	assert.deepEqual(selected(all), AC1);
});

test('AC1 dashboard, auth and resilience run in the desktop project and the phone spec in the phone project', () => {
	for (const file of [SPEC, AUTH, RESILIENCE]) {
		assert.equal(runsIn(PAGES_CONFIG, DESKTOP, file), true, `${DESKTOP}: ${file}`);
		assert.equal(runsIn(PAGES_CONFIG, PHONE, file), false, `${PHONE}: not ${file}`);
	}
	assert.equal(runsIn(PAGES_CONFIG, PHONE, MOBILE), true, `${PHONE}: ${MOBILE}`);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, MOBILE), false, `${DESKTOP}: not ${MOBILE}`);
});

test('AC1 no other run selects the 15: the other lists leave them out, the main run leaves dashboard.spec.ts out and defers the rest', () => {
	for (const [name, list] of Object.entries(otherLists())) assert.deepEqual(pick(list, AC1), [], name);
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn(MAIN_CONFIG, project, SPEC), false, `main run, ${project}: not dashboard.spec.ts`);
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', SPEC), false, 'onboarding run: not dashboard.spec.ts');
	for (const project of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', 'transactions-desktop', 'transactions-phone']) {
		assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}: not dashboard.spec.ts`);
	}
	assert.deepEqual(pick(patterns(MAIN_CONFIG, 'deferredSpecs'), [...LANDING, PHONE_ROW]), [...LANDING, PHONE_ROW], 'the main run defers the two landing tests and the /dashboard phone row');
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn(MAIN_CONFIG, project, RESILIENCE), false, `main run, ${project}: not resilience.spec.ts`);
});

test('AC1 the other cards\' pinned lines stay: the top-level grep, the projects, the test:e2e runs', () => {
	assert.match(text(PAGES_CONFIG), /grep:\s*\[\s*\.\.\.pageSpecs,\s*\.\.\.alertQueueSpecs\s*\]/, 'the pages run greps pageSpecs and alertQueueSpecs (RISC-16)');
	const names = [...text(PAGES_CONFIG).matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
	for (const name of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', 'transactions-desktop', 'transactions-phone', DESKTOP, PHONE]) {
		assert.equal(names.filter((n) => n === name).length, 1, `project ${name} once`);
	}
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /^playwright test && playwright test -c playwright\.pages\.config\.ts( &&|$)/, 'test:e2e runs the main config, then the pages config');
	assert.doesNotMatch(script, /\|\||;/, 'every run is required to pass');
});
