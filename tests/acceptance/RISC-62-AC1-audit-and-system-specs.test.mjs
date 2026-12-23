// RISC-62 AC1, the part a file check can prove: the old app's e2e/admin.spec.ts is in the app byte for byte (git blob
// hash at risc-lab cba2465); the pages run's `admin-system-desktop` project, whose grep is `auditSystemSpecs`, selects
// its eleven "Audit trail" and "System & mock API" specs and none of the five "Users & roles" specs (RISC-61's); the
// main run leaves the file out and no other list or project takes the eleven, so each runs once. That the eleven pass
// is the pipeline's "E2E tests" step on the card's last commit. As RISC-61's AC1.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { profilePatterns } from './risc30-profile.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const SPEC = 'e2e/admin.spec.ts';
const REFERENCE_BLOB = 'e78383a23552f66218679f117124abd5acdecf84'; // risc-lab cba2465 e2e/admin.spec.ts
const PROJECT = 'admin-system-desktop';
const LIST = 'auditSystemSpecs';

const AUDIT_TITLES = [
	'records sign-ins and business actions, newest first',
	'filters by user, record type and free text',
	'exports the current page as CSV',
	'audit records link back to the affected entity'
];
const SYSTEM_TITLES = [
	'shows dataset counts from the deterministic seed',
	'public data sources report live data when the APIs respond',
	'presets fill the latency and failure fields',
	'rejects max latency below min latency',
	'applied settings are saved for the next session',
	'reset discards all changes and reseeds'
];
const OFFLINE_TITLE = 'falls back to bundled countries and FX rates';
const SPECS = [
	...AUDIT_TITLES.map((t) => `Audit trail ${t}`),
	...SYSTEM_TITLES.map((t) => `System & mock API ${t}`),
	`System & mock API when public APIs are unreachable ${OFFLINE_TITLE}`
];
const USER_SPECS = [
	'admins see every user with editable roles, except their own',
	'compliance officers get a read-only view',
	'promoting a user changes what they can access',
	'deactivating a user needs confirmation and blocks their sign-in',
	'reactivating a user restores access'
].map((t) => `Users & roles ${t}`);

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

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC1 the old admin e2e spec is in e2e/ byte for byte and holds the eleven', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const titles = [...text(SPEC).matchAll(/^ {2}test\('([^']+)'/gm)].map((m) => m[1]);
	assert.equal(titles.length, 16, 'the file holds sixteen tests');
	for (const t of [...AUDIT_TITLES, ...SYSTEM_TITLES, OFFLINE_TITLE]) assert.ok(titles.includes(t), `${SPEC}: ${t}`);
});

test('AC1 the admin-system-desktop project greps auditSystemSpecs alone, on desktop, in admin.spec.ts', () => {
	const b = block(PROJECT);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, SPEC), true, SPEC);
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/cases.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, other), false, `not ${other}`);
	}
});

test('AC1 auditSystemSpecs selects the eleven and none of the five Users & roles specs', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.equal(SPECS.length, 11);
	assert.deepEqual(pick(list, SPECS), SPECS);
	assert.deepEqual(pick(list, USER_SPECS), []);
});

test('AC1 no other list or run selects the eleven, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), SPECS), [], 'pageSpecs');
	for (const other of OTHER_LISTS) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), SPECS), [], other);
	assert.deepEqual(pick(onboardingPatterns(), SPECS), [], 'onboardingSpecs');
	assert.deepEqual(pick(profilePatterns(), SPECS), [], 'profile specs');
	for (const project of ['desktop', 'mobile']) {
		assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not ${SPEC}`);
	}
	assert.equal(runsIn(PAGES_CONFIG, 'admin-system-phone', SPEC), false, `admin-system-phone: not ${SPEC}`);
	assert.equal(runsIn(PAGES_CONFIG, 'admin-users-phone', SPEC), false, `admin-users-phone: not ${SPEC}`);
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
