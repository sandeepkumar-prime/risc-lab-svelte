// RISC-51 AC1, the part a file check can prove: the old app's e2e/cases.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465); the pages run's case-list projects select exactly its five "Case list" specs and
// none of "Opening a case" (RISC-52) or the case-detail ones (RISC-47, RISC-48); no other run selects them; and
// the other cards' pinned lines stay (the top-level grep, the test:e2e script, playwright.config.ts's deferred list).
// That the five pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, MAIN_CONFIG, ONBOARDING_CONFIG, PAGES_CONFIG, PHONE, assertAnchored, otherLists, pick, projectNames, runsIn, selected } from './risc51-case-list.mjs';

const SPEC = 'e2e/cases.spec.ts';
const REFERENCE_BLOB = '88a9528312208157bb4adf6bfe45b37b49e576d7'; // risc-lab cba2465 e2e/cases.spec.ts

const LIST = ['defaults to active cases in a table', 'status filter covers every workflow state', 'search by case ID finds a single case', 'board view groups cases into workflow columns', 'analysts cannot open new cases from the list'];
const OPENING = ['validates required fields before creating', 'creates a case for a customer with linked open alerts', 'warns before discarding a half-filled form'];
const WORKFLOW = 'Case investigation workflow';
const DETAIL = [
	'shows the case header, stepper, tabs and subject',
	'QA decisions are locked for investigators (four-eyes)',
	'a case with a SAR links to the filing',
	'analysts see the SAR ID but cannot open it',
	'an unknown case shows an error state',
	'investigator submits for QA review; officer escalates; status and timeline update',
	'closing requires a comment',
	'cancelling a transition changes nothing',
	'officer returns a case to the investigator with a mandatory comment',
	'notes are added to the case',
	'evidence can be uploaded and removed',
	'rejects evidence over 10 MB',
	'reassigns the investigator and changes priority',
	'drafting a SAR from a case opens the new draft'
];

const AC1 = LIST.map((t) => `Case list ${t}`);
const NOT_RUN = [
	...OPENING.map((t) => `Opening a case ${t}`),
	...DETAIL.map((t) => `${WORKFLOW} ${t}`),
	'Mobile layout /cases/CS-02051 has no horizontal page scroll',
	'Mobile layout /cases/new has no horizontal page scroll',
	'Smoke: every route renders without errors /cases/CS-02051',
	'Smoke: every route renders without errors /cases/new'
];

test('AC1 the old cases e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the spec holds exactly the 22 titles this check names, in its three describe blocks', () => {
	const body = text(SPEC);
	const titles = [...body.matchAll(/^\s*test\('([^']+)'/gm)].map((m) => m[1]);
	assert.deepEqual([...titles].sort(), [...LIST, ...OPENING, ...DETAIL].sort());
	for (const d of ['Case list', 'Opening a case', WORKFLOW]) assert.match(body, new RegExp(`test\\.describe\\('${d}'`), d);
});

test('AC1 the pages config declares caseListSpecs, every line anchored with $', () => {
	assertAnchored();
});

test('AC1 the case-list projects select the five "Case list" specs', () => {
	assert.deepEqual(selected(AC1), AC1);
});

test('AC1 the case-list projects select no "Opening a case" spec, no case-detail spec and no /cases/new or /cases/CS-02051 row', () => {
	assert.deepEqual(selected(NOT_RUN), []);
});

test('AC1 no other run selects the five: the other lists, the onboarding run, and the main run leaves cases.spec.ts out', () => {
	for (const [name, list] of Object.entries(otherLists())) assert.deepEqual(pick(list, AC1), [], name);
	for (const project of ['desktop', 'mobile', 'case-detail-phone']) assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}: not cases.spec.ts`);
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', SPEC), false, 'onboarding run: not cases.spec.ts');
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn(MAIN_CONFIG, project, SPEC), false, `main run, ${project}: not cases.spec.ts`);
});

test('AC1 cases.spec.ts runs on desktop in the case-list desktop project, not in the phone one', () => {
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, `${DESKTOP}: cases.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not cases.spec.ts`);
});

test('AC1 the other cards\' pinned lines stay: the top-level grep, the projects, the test:e2e runs', () => {
	const pages = text(PAGES_CONFIG);
	assert.match(pages, /grep:\s*\[\s*\.\.\.pageSpecs,\s*\.\.\.alertQueueSpecs\s*\]/, 'the pages run greps pageSpecs and alertQueueSpecs (RISC-16)');
	const names = projectNames();
	for (const name of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', DESKTOP, PHONE]) assert.equal(names.filter((n) => n === name).length, 1, `project ${name} once`);
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /^playwright test && playwright test -c playwright\.pages\.config\.ts( &&|$)/, 'test:e2e runs the main config, then the pages config');
	assert.doesNotMatch(script, /\|\||;/, 'every run is required to pass');
});
