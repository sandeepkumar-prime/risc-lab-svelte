// RISC-48 AC1, the part a file check can prove: the reference's spec files the ten action specs live in are the
// old ones byte for byte; the pages run has a project of its own, `case-actions-desktop`, whose grep is
// `caseDetailActionSpecs` and which selects exactly the ten (nine "Case investigation workflow" specs of
// e2e/cases.spec.ts and resilience's "confirmation dialogs focus their comment box"), on desktop, in cases.spec.ts
// and resilience.spec.ts; no other list or run selects them, so each runs once. RISC-47's own AC1 test keeps the
// read projects to their eight. That the ten pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const PROJECT = 'case-actions-desktop';
const LIST = 'caseDetailActionSpecs';
// Git blob hashes of the two files at risc-lab cba2465 (`git rev-parse cba2465:<file>` in the reference).
const BLOBS = {
	'e2e/cases.spec.ts': '88a9528312208157bb4adf6bfe45b37b49e576d7',
	'e2e/resilience.spec.ts': '8936da6c6af46a3ea748a35cf518fe0bb9227784'
};

const WORKFLOW = 'Case investigation workflow';
const ACTIONS = [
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
const DIALOG = 'Keyboard and accessibility basics confirmation dialogs focus their comment box';
const AC1 = [...ACTIONS.map((t) => `${WORKFLOW} ${t}`), DIALOG];

// Titles near the ten that must stay out of this project: RISC-47's read specs, the case list and "Opening a case"
// (their pages are not built), and the other resilience specs.
const OTHERS = [
	`${WORKFLOW} shows the case header, stepper, tabs and subject`,
	`${WORKFLOW} QA decisions are locked for investigators (four-eyes)`,
	`${WORKFLOW} a case with a SAR links to the filing`,
	`${WORKFLOW} analysts see the SAR ID but cannot open it`,
	`${WORKFLOW} an unknown case shows an error state`,
	'Case list defaults to active cases in a table',
	'Case list board view groups cases into workflow columns',
	'Opening a case validates required fields before creating',
	'Opening a case warns before discarding a half-filled form',
	'Fault tolerance a failed detail request can be retried once the backend recovers',
	'Keyboard and accessibility basics skip link moves focus to the main content'
];

/** The project's block in the pages config, from its name to the next project. */
function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC1 the spec files of the ten are the old ones, unchanged', () => {
	for (const [file, hash] of Object.entries(BLOBS)) assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	const body = text('e2e/cases.spec.ts');
	for (const t of ACTIONS) assert.ok(body.includes(`test('${t}'`), `cases.spec.ts: ${t}`);
	assert.match(text('e2e/resilience.spec.ts'), /test\.describe\('Keyboard and accessibility basics'[\s\S]*test\('confirmation dialogs focus their comment box'/);
});

test('AC1 the action project greps caseDetailActionSpecs alone, on desktop, in cases.spec.ts and resilience.spec.ts', () => {
	const b = block(PROJECT);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, 'e2e/cases.spec.ts'), true, 'cases.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, 'e2e/resilience.spec.ts'), true, 'resilience.spec.ts');
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/auth.spec.ts', 'e2e/customers.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, PROJECT, other), false, `not ${other}`);
	}
});

test('AC1 caseDetailActionSpecs selects exactly the ten action specs', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	assert.deepEqual(pick(list, AC1), AC1);
	assert.deepEqual(pick(list, OTHERS), []);
	assert.equal(list.length, AC1.length, 'one pattern per spec');
});

test('AC1 no other list selects the ten, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), AC1), [], 'pageSpecs');
	assert.deepEqual(pick(patterns(PAGES_CONFIG, 'alertQueueSpecs'), AC1), [], 'alertQueueSpecs');
	assert.deepEqual(pick(patterns(PAGES_CONFIG, 'caseDetailReadSpecs'), AC1), [], 'caseDetailReadSpecs');
	assert.deepEqual(pick(onboardingPatterns(), AC1), [], 'onboardingSpecs');
	for (const project of ['desktop', 'mobile']) {
		for (const file of Object.keys(BLOBS)) assert.equal(runsIn('playwright.config.ts', project, file), false, `main run, ${project}: not ${file}`);
	}
	for (const project of ['case-detail-desktop', 'case-detail-phone']) assert.doesNotMatch(block(project), new RegExp(LIST), `${project} does not use ${LIST}`);
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
