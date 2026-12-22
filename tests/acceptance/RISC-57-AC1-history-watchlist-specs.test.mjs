// RISC-57 AC1, the part a file check can prove: the old app's e2e/screening.spec.ts is in the app byte for byte (git
// blob hash at risc-lab cba2465); the pages run's `screening-lists-desktop` project, whose grep is
// `screeningListSpecs`, selects its four "Screening history" and three "Watchlists" specs and none of the fourteen
// "Name screening" ones (RISC-56's), and no other list selects the seven, so each runs once. That the seven pass is
// the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob, pagePatterns, runsIn } from './risc29-pages.mjs';
import { onboardingPatterns } from './risc13-onboarding.mjs';
import { profilePatterns } from './risc30-profile.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const SPEC = 'e2e/screening.spec.ts';
const REFERENCE_BLOB = 'd5d55df9d368ca6cbe04612e377c96c5e35fc2ec'; // risc-lab cba2465 e2e/screening.spec.ts
const PROJECT = 'screening-lists-desktop';
const LIST = 'screeningListSpecs';

const SEVEN = [
	'Screening history lists seeded runs and filters by decision',
	'Screening history a new screening appears at the top of history',
	'Screening history opening a pending run lets you record a decision',
	'Screening history search finds runs by screened name',
	'Watchlists browses all 180 list entries and filters by source',
	'Watchlists filters by party type and searches aliases',
	'Watchlists "Test" screens a listed name'
];

/** Every title in the spec file, as Playwright's grep sees it (describe, then test). */
function titles() {
	const out = [];
	let describe = '';
	for (const m of text(SPEC).matchAll(/^\s*test(\.describe)?\('([^']+)'/gm)) {
		if (m[1]) describe = m[2];
		else out.push(`${describe} ${m[2]}`);
	}
	return out;
}

test('AC1 the old screening e2e spec is in e2e/ byte for byte and holds the seven specs', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	assert.deepEqual(titles().filter((t) => /^(Screening history|Watchlists) /.test(t)), SEVEN);
});

test('AC1 the project greps screeningListSpecs alone, on desktop, and selects the seven and no other screening spec', () => {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${PROJECT}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${PROJECT} is declared`);
	const next = config.indexOf('name: ', start + 1);
	const block = config.slice(start, next < 0 ? undefined : next);
	assert.match(block, new RegExp(`grep:\\s*${LIST}\\s*,`), `${PROJECT} greps ${LIST}`);
	assert.doesNotMatch(block, /grepInvert/, `${PROJECT} sets no grepInvert`);
	assert.match(block, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.equal(runsIn(PAGES_CONFIG, PROJECT, SPEC), true, SPEC);
	assert.deepEqual(pick(patterns(PAGES_CONFIG, LIST), titles()), SEVEN);
});

test('AC1 no other list or run selects the seven, so each runs once', () => {
	const lists = [...text(PAGES_CONFIG).matchAll(/^export const (\w+): RegExp\[\]/gm)].map((m) => m[1]).filter((n) => n !== LIST);
	assert.ok(lists.length >= 8, 'the earlier lists are found');
	for (const other of lists) assert.deepEqual(pick(patterns(PAGES_CONFIG, other), SEVEN), [], other);
	assert.deepEqual(pick(pagePatterns(), SEVEN), [], 'pageSpecs');
	assert.deepEqual(pick(onboardingPatterns(), SEVEN), [], 'onboardingSpecs');
	assert.deepEqual(pick(profilePatterns(), SEVEN), [], 'profile specs');
	for (const project of ['desktop', 'mobile']) assert.equal(runsIn('playwright.config.ts', project, SPEC), false, `main run, ${project}`);
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
