// RISC-60 AC1, the part a file check can prove: the old app's e2e/rules.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465); the pages run's `rules-desktop` project, whose grep is `ruleSpecs`, selects its
// eleven specs (three "Detection rule library", eight "Rule editor"); the main run leaves the file out, and no other
// list or project selects the eleven, so each runs once. That the eleven pass is the pipeline's "E2E tests" step on
// the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { profilePatterns } from './risc30-profile.mjs';
import { DESKTOP, EDITOR, LIBRARY, OTHER_LISTS, OTHER_PROJECTS, PAGES_CONFIG, PHONE, assertAnchored, patterns, pick, projectNames, runsIn, selected } from './risc60-rules.mjs';

const SPEC = 'e2e/rules.spec.ts';
const REFERENCE_BLOB = 'a92504e33d2611b9e646c3021b776761cbbf9594'; // risc-lab cba2465 e2e/rules.spec.ts
const ELEVEN = [...LIBRARY, ...EDITOR];

test('AC1 the old rules e2e spec is in e2e/ byte for byte and holds the eleven tests', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const body = text(SPEC);
	assert.match(body, /test\.describe\('Detection rule library'/);
	assert.match(body, /test\.describe\('Rule editor'/);
	for (const t of LIBRARY) assert.ok(body.includes(`test('${t.replace('Detection rule library ', '')}'`), `${SPEC}: ${t}`);
	for (const t of EDITOR) assert.ok(body.includes(`test('${t.replace('Rule editor ', '')}'`), `${SPEC}: ${t}`);
});

test('AC1 the pages config declares ruleSpecs, every line anchored with $', () => {
	assertAnchored();
});

test('AC1 the rules-desktop project greps ruleSpecs alone, on desktop, and runs rules.spec.ts', () => {
	assert.deepEqual(selected(ELEVEN), ELEVEN);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, `${DESKTOP}: ${SPEC}`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not ${SPEC}`);
	for (const other of ['e2e/ref-mobile.spec.ts', 'e2e/alerts.spec.ts', 'e2e/cases.spec.ts', 'e2e/screening.spec.ts']) {
		assert.equal(runsIn(PAGES_CONFIG, DESKTOP, other), false, `${DESKTOP}: not ${other}`);
	}
});

test('AC1 no other list or run selects the eleven, so each runs once', () => {
	assert.deepEqual(pick(pagePatterns(), ELEVEN), [], 'pageSpecs');
	for (const other of OTHER_LISTS) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), ELEVEN), [], other);
	assert.deepEqual(pick(onboardingPatterns(), ELEVEN), [], 'onboardingSpecs');
	assert.deepEqual(pick(profilePatterns(), ELEVEN), [], 'profile specs');
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}: not ${SPEC}`);
	for (const project of OTHER_PROJECTS) assert.equal(runsIn(PAGES_CONFIG, project, SPEC), false, `pages run, ${project}: not ${SPEC}`);
});

test("AC1 the other cards' pinned lines stay: the top-level grep, the deferred list, the projects, the test:e2e runs", () => {
	const pages = text(PAGES_CONFIG);
	assert.match(pages, /grep:\s*\[\s*\.\.\.pageSpecs,\s*\.\.\.alertQueueSpecs\s*\]/, 'the pages run greps pageSpecs and alertQueueSpecs (RISC-16)');
	const names = projectNames();
	for (const name of [...OTHER_PROJECTS, DESKTOP, PHONE]) assert.equal(names.filter((n) => n === name).length, 1, `project ${name} once`);
	const main = text('playwright.config.ts');
	for (const row of ['/Mobile layout \\/rules has no horizontal page scroll$/', '/Mobile layout \\/rules\\/R001 has no horizontal page scroll$/']) {
		assert.ok(main.includes(row), `playwright.config.ts deferredSpecs keeps ${row} (RISC-15)`);
	}
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/, 'test:e2e runs the pages config');
	assert.doesNotMatch(script, /\|\||;/, 'every run is required to pass');
});
