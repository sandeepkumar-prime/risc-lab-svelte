// RISC-56 AC1, the part a file check can prove: the old app's e2e/screening.spec.ts is in the app byte for byte
// (git blob hash at risc-lab cba2465); the pages run's `screening-desktop` project, whose grep is
// `screeningSearchSpecs`, selects its fourteen "Name screening" specs and none of the seven "Screening history" and
// "Watchlists" specs (RISC-57's); the main run leaves the file out, and no other list selects the fourteen, so each
// runs once. That the fourteen pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { profilePatterns } from './risc30-profile.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const SPEC = 'e2e/screening.spec.ts';
const REFERENCE_BLOB = 'd5d55df9d368ca6cbe04612e377c96c5e35fc2ec'; // risc-lab cba2465 e2e/screening.spec.ts
const PROJECT = 'screening-desktop';
const LIST = 'screeningSearchSpecs';

const SEARCH_SPECS = [
	'starts with an explanatory empty state and section tabs',
	'requires at least two characters',
	'an exact listed name is a strong match ranked first',
	'word order does not matter',
	'expanding a hit shows the list record',
	'an unlisted name is cleared automatically',
	'restricting to OFAC excludes PEP matches',
	'deselecting every list is flagged',
	'confirming a true match requires a rationale and records the decision',
	'escalating does not require a rationale',
	'example chips run a screening',
	'deep link with ?name= screens immediately',
	'reset clears the form and results',
	'country list comes from the public countries API'
].map((t) => `Name screening ${t}`);

const DEFERRED = [
	...[
		'lists seeded runs and filters by decision',
		'a new screening appears at the top of history',
		'opening a pending run lets you record a decision',
		'search finds runs by screened name'
	].map((t) => `Screening history ${t}`),
	...['browses all 180 list entries and filters by source', 'filters by party type and searches aliases', '"Test" screens a listed name'].map(
		(t) => `Watchlists ${t}`
	)
];

const OTHER_LISTS = ['alertQueueSpecs', 'caseDetailReadSpecs', 'caseDetailActionSpecs', 'caseListSpecs', 'transactionListSpecs', 'transactionDetailSpecs'];
const OTHER_PROJECTS = ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', 'transactions-desktop', 'transactions-phone', 'transactions-details-desktop', 'screening-phone'];

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC1 the old screening e2e spec is in e2e/ byte for byte', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const body = text(SPEC);
	for (const t of SEARCH_SPECS) assert.ok(body.includes(`test('${t.replace('Name screening ', '')}'`), `${SPEC}: ${t}`);
});

test('AC1 the screening-desktop project greps screeningSearchSpecs alone, on desktop, in screening.spec.ts', () => {
	const b = block(PROJECT);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, SPEC), true, SPEC);
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/cases.spec.ts', 'e2e/transactions.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, other), false, `not ${other}`);
	}
});

test('AC1 screeningSearchSpecs selects the fourteen search specs and none of the seven deferred', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.deepEqual(pick(list, SEARCH_SPECS), SEARCH_SPECS);
	assert.deepEqual(pick(list, DEFERRED), []);
});

test('AC1 no other list or run selects the fourteen, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), SEARCH_SPECS), [], 'pageSpecs');
	for (const other of OTHER_LISTS) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), SEARCH_SPECS), [], other);
	assert.deepEqual(pick(onboardingPatterns(), SEARCH_SPECS), [], 'onboardingSpecs');
	assert.deepEqual(pick(profilePatterns(), SEARCH_SPECS), [], 'profile specs');
	for (const project of ['desktop', 'mobile']) {
		assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not ${SPEC}`);
	}
	for (const project of OTHER_PROJECTS) assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}: not ${SPEC}`);
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
