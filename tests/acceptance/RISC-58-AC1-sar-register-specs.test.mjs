// RISC-58 AC1, the part a file check can prove: the old app's e2e/sar.spec.ts is in the app byte for byte (git blob
// hash at risc-lab cba2465); the pages run's `sar-list-desktop` project, whose grep is `sarListSpecs`, selects its
// four "SAR register" specs; the eleven "SAR drafting" and "SAR four-eyes review and filing" specs and the
// /sar/SAR-00501 smoke and phone rows stay deferred for RISC-59 (neither of this card's projects selects them, and
// the main run leaves sar.spec.ts out); within this card's own list and projects each of the four runs once. Other
// cards' lists and projects are theirs to check (RISC-Q135: RISC-59 runs the editor specs in projects of its own).
// That the four pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { DESKTOP, LIST, PAGES_CONFIG, PHONE, block, patterns, runsIn, selected } from './risc58-sar-list.mjs';

const SPEC = 'e2e/sar.spec.ts';
const REFERENCE_BLOB = '75e4422dfd862869641c79a6d9729c8d26e91e12'; // risc-lab cba2465 e2e/sar.spec.ts

const REGISTER = [
	'status strip counts every SAR by workflow state',
	'clicking a status filters; clicking again clears',
	'filters by jurisdiction and search',
	'links to cases awaiting a SAR decision'
].map((t) => `SAR register ${t}`);

const DEFERRED = [
	...[
		'a draft shows the editor, stepper, checklist and narrative counter',
		'submitting an incomplete SAR is refused with guidance',
		'validates the activity date range and narrative length',
		'saves a draft and keeps it after reload',
		'subjects can be added and removed',
		'leaving with unsaved edits asks for confirmation'
	].map((t) => `SAR drafting ${t}`),
	...[
		'full lifecycle: investigator submits, officer approves and files',
		'an officer cannot approve a SAR they prepared',
		'returning a SAR requires a reason and re-opens it for the preparer',
		'an approved SAR can be filed straight away and links to its case',
		'an unknown SAR shows an error state'
	].map((t) => `SAR four-eyes review and filing ${t}`),
	'Smoke: every route renders without errors /sar/SAR-00501',
	'Mobile layout /sar/SAR-00501 has no horizontal page scroll'
];

test('AC1 the old SAR e2e spec is in e2e/ byte for byte, with the four register and eleven editor specs', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const body = text(SPEC);
	for (const t of [...REGISTER, ...DEFERRED.slice(0, 11)]) {
		const title = t.replace(/^SAR (register|drafting|four-eyes review and filing) /, '');
		assert.ok(body.includes(`test('${title}'`), `${SPEC}: ${t}`);
	}
});

test('AC1 sar-list-desktop greps sarListSpecs alone, on desktop, in sar.spec.ts', () => {
	const b = block(DESKTOP);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${DESKTOP} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${DESKTOP} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, SPEC);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not ${SPEC}`);
});

test('AC1 sarListSpecs selects the four register specs, every pattern anchored', () => {
	assert.deepEqual(selected(REGISTER), REGISTER);
	const list = patterns(PAGES_CONFIG, LIST);
	assert.equal(list.length, 6, `${LIST}: the four register specs and the /sar smoke and phone rows`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
});

test('AC1 the editor specs and the /sar/SAR-00501 rows stay deferred for RISC-59: neither of this card\'s projects selects them', () => {
	assert.deepEqual(selected(DEFERRED), [], LIST);
	for (const project of [DESKTOP, PHONE]) {
		assert.match(block(project), new RegExp(`grep:\\s*${LIST}\\s*,`), `${project} selects by ${LIST} alone`);
		assert.doesNotMatch(block(project), /grepInvert/, `${project} sets no grepInvert`);
	}
});

test('AC1 within this card\'s own list and projects, each of the four runs once', () => {
	const list = patterns(PAGES_CONFIG, LIST);
	for (const t of REGISTER) assert.equal(list.filter((p) => p.test(t)).length, 1, `${LIST}: one pattern for ${t}`);
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, `${DESKTOP}: ${SPEC}`);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not ${SPEC}`);
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
