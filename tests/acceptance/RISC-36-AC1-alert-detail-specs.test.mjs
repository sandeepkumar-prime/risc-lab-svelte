// RISC-36 AC1, the part a file check can prove: the alert-detail run (playwright.alert-detail.config.ts) selects
// exactly the 19 reference specs AC1 names and none of Known differences 1 and 2; the pages and onboarding runs
// select none of them; the main run leaves them out; each spec file runs in the project the design gives it;
// `npm run test:e2e` runs the main, pages, onboarding and alert-detail configs in that order, each required to
// pass; e2e/alerts.spec.ts is still the reference's byte for byte. That the 19 pass is the pipeline's "E2E tests"
// step on the card's last commit (docs/cards/RISC-36.md, Test design).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { ONBOARDING_CONFIG, onboardingPatterns } from './risc13-onboarding.mjs';
import { blob, PAGES_CONFIG, pagePatterns, runsIn } from './risc29-pages.mjs';

const CONFIG = 'playwright.alert-detail.config.ts';
const MAIN_CONFIG = 'playwright.config.ts';
const ALERTS_SPEC = 'e2e/alerts.spec.ts';
const REFERENCE_BLOB = '21358375933702247466cf376cec313cfbd43f61'; // risc-lab cba2465 e2e/alerts.spec.ts

// The titles as Playwright's grep sees them: describe title, a space, test title.
const INVESTIGATION = [
	'shows why the alert fired, the customer and the triggering activity',
	'breadcrumb returns to the queue',
	'"Assign to me" takes ownership',
	'reassigns through the assignment panel',
	'closing as false positive requires a reason and locks the alert',
	'closing as true positive uses its own reason list',
	'cancelling the close dialog leaves the alert open',
	'the escalate button is disabled until a case title is entered',
	'analyst notes are saved and listed',
	'an escalated alert links to its case and offers no triage actions',
	'an unknown alert shows a recoverable error state'
].map((t) => `Alert investigation ${t}`);

const AC1 = [
	...INVESTIGATION,
	'Alert queue clicking an alert ID opens its detail page',
	'Authentication returns to the originally requested page after sign-in',
	'Mobile layout /alerts/AL-00051 has no horizontal page scroll',
	'Mobile layout alert triage is possible on a phone',
	'Smoke: every route renders without errors /alerts/AL-00051',
	'Persistence work survives a reload and a new sign-in in the same browser',
	'Persistence turning persistence off keeps changes in memory only',
	'Persistence every browser context starts from the same pristine dataset'
];

// Known differences 1 and 2: outside the agreed inputs (answer RISC-Q65).
const NOT_RUN = [
	'Alert investigation escalating to a new case creates it and navigates there',
	'Audit trail records sign-ins and business actions, newest first',
	'System & mock API reset discards all changes and reseeds'
];

// Neighbours a loose pattern could catch: the other rows of the same describe blocks.
const NEIGHBOURS = [
	'Mobile layout /alerts has no horizontal page scroll',
	'Smoke: every route renders without errors /alerts',
	'Smoke: every route renders without errors /cases/CS-02051',
	'Authentication a token the API rejects ends the session and explains why',
	'Alert queue defaults to open alerts, 20 per page, newest first',
	'Fault tolerance a failed detail request can be retried once the backend recovers'
];

/** The regular expressions of an exported RegExp[] array in a config file. */
function patterns(file, name) {
	const block = new RegExp(`${name}[^=]*=\\s*\\[([\\s\\S]*?)\\];`).exec(text(file));
	assert.ok(block, `${file} declares ${name}`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

const pick = (list, titles) => titles.filter((t) => list.some((p) => p.test(t)));

/** The titles the alert-detail run selects: its grep is alertDetailSpecs alone. */
function selected(titles) {
	assert.match(text(CONFIG), /grep:\s*alertDetailSpecs\s*,/, 'the alert-detail run greps alertDetailSpecs');
	assert.match(text(CONFIG), /grepInvert:\s*undefined/, 'the alert-detail run drops the main deferred list');
	return pick(patterns(CONFIG, 'alertDetailSpecs'), titles);
}

/** The main run's deferred list (its grepInvert). */
const deferred = () => patterns(MAIN_CONFIG, 'deferredSpecs');

test('AC1 the old alerts e2e spec is still in e2e/ byte for byte', () => {
	assert.ok(exists(ALERTS_SPEC), `${ALERTS_SPEC} is missing`);
	assert.equal(blob(ALERTS_SPEC), REFERENCE_BLOB, `${ALERTS_SPEC} differs from risc-lab cba2465`);
});

test('AC1 every title this check names is a test in the reference spec files', () => {
	const titles = (file) => [...text(file).matchAll(/^\s*test\(\s*'([^']+)'/gm)].map((m) => m[1]);
	const alerts = titles(ALERTS_SPEC);
	for (const t of [...INVESTIGATION, NOT_RUN[0]]) assert.ok(alerts.includes(t.replace(/^Alert investigation /, '')), `alerts.spec.ts: ${t}`);
	assert.ok(alerts.includes('clicking an alert ID opens its detail page'));
	assert.ok(titles('e2e/auth.spec.ts').includes('returns to the originally requested page after sign-in'));
	const mobile = text('e2e/ref-mobile.spec.ts');
	assert.ok(titles('e2e/ref-mobile.spec.ts').includes('alert triage is possible on a phone'));
	assert.match(mobile, /'\/alerts\/AL-00051'/, 'ref-mobile.spec.ts checks /alerts/AL-00051');
	assert.match(mobile, /test\(`\$\{path\} has no horizontal page scroll`/);
	const resilience = text('e2e/resilience.spec.ts');
	assert.match(resilience, /\['\/alerts\/AL-00051',/, 'resilience.spec.ts smoke-tests /alerts/AL-00051');
	assert.match(resilience, /test\.describe\('Smoke: every route renders without errors'/);
	assert.match(resilience, /test\.describe\('Persistence'/);
	for (const t of AC1.filter((x) => x.startsWith('Persistence '))) assert.ok(titles('e2e/resilience.spec.ts').includes(t.replace(/^Persistence /, '')), t);
});

test('AC1 the alert-detail run selects exactly the 19 specs AC1 names', () => {
	assert.equal(AC1.length, 19);
	assert.deepEqual(selected(AC1), AC1);
	assert.equal(patterns(CONFIG, 'alertDetailSpecs').length, 19, 'one pattern per title');
	assert.deepEqual(selected(NEIGHBOURS), []);
});

test('AC1 the alert-detail run selects none of Known differences 1 and 2', () => {
	assert.deepEqual(selected(NOT_RUN), []);
});

test('AC1 the pages and onboarding runs select none of the AC1 specs, and the main run leaves them out', () => {
	assert.deepEqual(pick(pagePatterns(), AC1), [], 'pageSpecs');
	assert.deepEqual(pick(patterns(PAGES_CONFIG, 'alertQueueSpecs'), AC1), [], 'alertQueueSpecs');
	assert.deepEqual(pick(onboardingPatterns(), AC1), [], 'onboardingSpecs');
	// The main run: alerts and resilience specs are not in its projects; auth's and the phone rows are deferred.
	for (const project of ['desktop', 'mobile']) {
		assert.equal(runsIn(MAIN_CONFIG, project, ALERTS_SPEC), false, `main run, ${project}: alerts.spec.ts`);
		assert.equal(runsIn(MAIN_CONFIG, project, 'e2e/resilience.spec.ts'), false, `main run, ${project}: resilience.spec.ts`);
	}
	const inMain = AC1.filter((t) => t.startsWith('Authentication ') || t.startsWith('Mobile layout '));
	assert.deepEqual(pick(deferred(), inMain), inMain, 'auth and phone rows are in the main run\'s deferred list');
});

test('AC1 the alert-detail run takes alerts, auth and resilience on desktop and the phone spec on mobile', () => {
	for (const file of [ALERTS_SPEC, 'e2e/auth.spec.ts', 'e2e/resilience.spec.ts']) {
		assert.equal(runsIn(CONFIG, 'desktop', file), true, `${file}: desktop`);
		assert.equal(runsIn(CONFIG, 'mobile', file), false, `${file}: not mobile`);
	}
	assert.equal(runsIn(CONFIG, 'mobile', 'e2e/ref-mobile.spec.ts'), true, 'ref-mobile.spec.ts: mobile');
	assert.equal(runsIn(CONFIG, 'desktop', 'e2e/ref-mobile.spec.ts'), false, 'ref-mobile.spec.ts: not desktop');
	for (const file of ['e2e/customers.spec.ts', 'e2e/onboarding.spec.ts', 'e2e/mobile.spec.ts', 'e2e/risc-36-investigation.spec.ts']) {
		assert.equal(runsIn(CONFIG, 'desktop', file) || runsIn(CONFIG, 'mobile', file), false, `${file}: not in the alert-detail run`);
	}
	const config = text(CONFIG);
	assert.match(config, /import base from '\.\/playwright\.config'/, 'built on the main config');
	assert.match(config, /\.\.\.base,/, 'spreads the main config');
	assert.match(config, /use:\s*project\('desktop'\)\.use/, "takes the main desktop project's use");
	assert.match(config, /use:\s*project\('mobile'\)\.use/, "takes the main mobile project's use");
	assert.match(config, /outputDir:\s*'test-results\/alert-detail'/);
	assert.match(config, /outputFolder:\s*'playwright-report\/alert-detail'/);
});

test('AC1 npm run test:e2e runs the main, pages, onboarding and alert-detail configs in that order, each required', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	// These four runs in this order, joined by &&; later runs may follow (RISC-Q96: loosened so that RISC-30's
	// profile run can follow), and no run may be optional (no || or ;).
	const fourRuns =
		'playwright test && playwright test -c playwright.pages.config.ts && playwright test -c playwright.onboarding.config.ts && playwright test -c playwright.alert-detail.config.ts';
	assert.ok(
		script === fourRuns || script.startsWith(`${fourRuns} && `),
		`test:e2e starts with the four runs in order, joined by &&: ${script}`
	);
	assert.doesNotMatch(script, /\|\||;/, 'every run is required');
	assert.ok(ONBOARDING_CONFIG && PAGES_CONFIG);
});
