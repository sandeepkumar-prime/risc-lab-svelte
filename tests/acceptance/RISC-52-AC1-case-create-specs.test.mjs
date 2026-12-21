// RISC-52 AC1, the part a file check can prove: the old app's e2e/cases.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465); the pages run's case-create project selects exactly its three "Opening a case"
// specs; no other list selects them; and the other cards' pinned lines stay. That the three pass is the pipeline's
// "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { OPENING, PAGES_CONFIG, PROFILE, PROJECT, SMOKE, assertAnchored, otherLists, pick, projectNames, runsIn, selected } from './risc52-case-create.mjs';

const SPEC = 'e2e/cases.spec.ts';
const REFERENCE_BLOB = '88a9528312208157bb4adf6bfe45b37b49e576d7'; // risc-lab cba2465 e2e/cases.spec.ts

const OTHER_CASES = [
	'Case list defaults to active cases in a table',
	'Case list analysts cannot open new cases from the list',
	'Case investigation workflow shows the case header, stepper, tabs and subject',
	'Case investigation workflow closing requires a comment',
	'Smoke: every route renders without errors /cases',
	'Smoke: every route renders without errors /cases/CS-02051',
	'Mobile layout /cases/new has no horizontal page scroll'
];

test('AC1 the old cases e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the spec holds the three "Opening a case" tests', () => {
	const body = text(SPEC);
	assert.match(body, /test\.describe\('Opening a case'/);
	for (const t of OPENING) assert.ok(body.includes(`test('${t.replace('Opening a case ', '')}'`), t);
});

test('AC1 the pages config declares caseCreateSpecs, every line anchored with $', () => {
	assertAnchored();
});

test('AC1 the case-create project selects the three "Opening a case" specs', () => {
	assert.deepEqual(selected(OPENING), OPENING);
});

test('AC1 the case-create project selects nothing else of the cases spec', () => {
	assert.deepEqual(selected(OTHER_CASES), []);
});

test('AC1 no other list selects the five titles this card runs, and the main run leaves cases.spec.ts out', () => {
	const mine = [...OPENING, SMOKE, PROFILE];
	for (const [name, list] of Object.entries(otherLists())) assert.deepEqual(pick(list, mine), [], name);
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not cases.spec.ts`);
});

test('AC1 cases.spec.ts runs in the case-create project', () => {
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, SPEC), true, `${PROJECT}: cases.spec.ts`);
});

test("AC1 the other cards' pinned lines stay: the top-level grep, the projects, the test:e2e runs", () => {
	const pages = text(PAGES_CONFIG);
	assert.match(pages, /grep:\s*\[\s*\.\.\.pageSpecs,\s*\.\.\.alertQueueSpecs\s*\]/, 'the pages run greps pageSpecs and alertQueueSpecs (RISC-16)');
	const names = projectNames();
	for (const name of ['desktop', 'mobile', 'case-detail-desktop', 'case-detail-phone', 'case-actions-desktop', 'case-list-desktop', 'case-list-phone', PROJECT])
		assert.equal(names.filter((n) => n === name).length, 1, `project ${name} once`);
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /^playwright test && playwright test -c playwright\.pages\.config\.ts( &&|$)/, 'test:e2e runs the main config, then the pages config');
	assert.doesNotMatch(script, /\|\||;/, 'every run is required to pass');
});
