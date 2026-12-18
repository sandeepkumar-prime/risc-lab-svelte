// RISC-47 AC1, the part a file check can prove: the old app's e2e/cases.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465); the pages run's case-detail projects select exactly its five read specs, and
// none of Known differences 2 (the nine action specs that wait for RISC-48, "Case list", "Opening a case",
// resilience "confirmation dialogs focus their comment box" and auth "the session survives a full page reload");
// no other run selects them. That the five pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { blob, pagePatterns } from './risc29-pages.mjs';
import { ONBOARDING_CONFIG, onboardingPatterns } from './risc13-onboarding.mjs';
import { DESKTOP, PAGES_CONFIG, PHONE, patterns, pick, runsIn, selected } from './risc47-case-detail.mjs';

const SPEC = 'e2e/cases.spec.ts';
const REFERENCE_BLOB = '88a9528312208157bb4adf6bfe45b37b49e576d7'; // risc-lab cba2465 e2e/cases.spec.ts

const WORKFLOW = 'Case investigation workflow';
const READ = [
	'shows the case header, stepper, tabs and subject',
	'QA decisions are locked for investigators (four-eyes)',
	'a case with a SAR links to the filing',
	'analysts see the SAR ID but cannot open it',
	'an unknown case shows an error state'
];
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
const LIST = ['defaults to active cases in a table', 'status filter covers every workflow state', 'search by case ID finds a single case', 'board view groups cases into workflow columns', 'analysts cannot open new cases from the list'];
const OPENING = ['validates required fields before creating', 'creates a case for a customer with linked open alerts', 'warns before discarding a half-filled form'];

const AC1 = READ.map((t) => `${WORKFLOW} ${t}`);
const NOT_RUN = [
	...ACTIONS.map((t) => `${WORKFLOW} ${t}`),
	...LIST.map((t) => `Case list ${t}`),
	...OPENING.map((t) => `Opening a case ${t}`),
	'Keyboard and accessibility basics confirmation dialogs focus their comment box',
	'Authentication the session survives a full page reload'
];

test('AC1 the old cases e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the spec holds exactly the 22 titles this check names, in its three describe blocks', () => {
	const body = text(SPEC);
	const titles = [...body.matchAll(/^\s*test\('([^']+)'/gm)].map((m) => m[1]);
	assert.deepEqual([...titles].sort(), [...LIST, ...OPENING, ...READ, ...ACTIONS].sort());
	for (const d of ['Case list', 'Opening a case', WORKFLOW]) assert.match(body, new RegExp(`test\\.describe\\('${d}'`), d);
	assert.match(text('e2e/resilience.spec.ts'), /test\('confirmation dialogs focus their comment box'/);
	assert.match(text('e2e/auth.spec.ts'), /test\('the session survives a full page reload'/);
});

test('AC1 the case-detail projects select the five read specs', () => {
	assert.deepEqual(selected(AC1), AC1);
});

test('AC1 the case-detail projects select none of Known differences 2', () => {
	assert.deepEqual(selected(NOT_RUN), []);
});

test('AC1 no other run selects the five: the pages run lists, the onboarding run, and the main run leaves cases.spec.ts out', () => {
	assert.deepEqual(pick(pagePatterns(), AC1), [], 'pageSpecs');
	assert.deepEqual(pick(patterns(PAGES_CONFIG, 'alertQueueSpecs'), AC1), [], 'alertQueueSpecs');
	assert.deepEqual(pick(onboardingPatterns(), AC1), [], 'onboardingSpecs');
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', SPEC), false, 'pages run, desktop project: not cases.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', SPEC), false, 'pages run, mobile project: not cases.spec.ts');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', SPEC), false, 'onboarding run: not cases.spec.ts');
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not cases.spec.ts`);
});

test('AC1 cases.spec.ts runs on desktop in the case-detail desktop project only, and the pages run is part of npm run test:e2e', () => {
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, `${DESKTOP}: cases.spec.ts`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not cases.spec.ts`);
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/, 'test:e2e runs the pages config');
	assert.doesNotMatch(script, /\|\||;/, 'every run is required to pass');
});
