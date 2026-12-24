// RISC-59 AC1, the part a file check can prove: the old app's e2e/sar.spec.ts is in the app byte for byte (git blob
// hash at risc-lab cba2465); the pages run's `sar-editor-desktop` project, whose grep is `sarEditorSpecs`, selects
// its eleven "SAR drafting" and "SAR four-eyes review and filing" specs; no other list or project selects them, so
// each runs once; no test of sar.spec.ts stays deferred (between RISC-58's list and this one, all fifteen run). That
// the eleven pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packageJson, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { CONFIGS, DESKTOP, DRAFTING, LIST, PAGES_CONFIG, PHONE, REGISTER, REVIEW, block, otherSelectingLists, patterns, pick, projectNames, runsIn, selected } from './risc59-sar-editor.mjs';

const SPEC = 'e2e/sar.spec.ts';
const REFERENCE_BLOB = '75e4422dfd862869641c79a6d9729c8d26e91e12'; // risc-lab cba2465 e2e/sar.spec.ts
const EDITOR = [...DRAFTING, ...REVIEW];
const SAR_DESKTOP_PROJECTS = [`${PAGES_CONFIG} ${DESKTOP}`, `${PAGES_CONFIG} sar-list-desktop`];

test('AC1 the old SAR e2e spec is in e2e/ byte for byte, with the eleven editor specs and no others but the register', () => {
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
	const body = text(SPEC);
	for (const t of EDITOR) {
		const title = t.replace(/^SAR (drafting|four-eyes review and filing) /, '');
		assert.ok(body.includes(`test('${title}'`), `${SPEC}: ${t}`);
	}
	assert.equal([...body.matchAll(/^\s*test\(/gm)].length, EDITOR.length + REGISTER.length, `${SPEC} holds fifteen tests`);
});

test('AC1 sar-editor-desktop greps sarEditorSpecs alone, on desktop, in sar.spec.ts', () => {
	const b = block(DESKTOP);
	assert.match(b, new RegExp(`grep:\\s*${LIST}\\s*,`), `${DESKTOP} greps ${LIST}`);
	assert.doesNotMatch(b, /grepInvert/, `${DESKTOP} sets no grepInvert`);
	assert.match(b, /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
	assert.match(text(PAGES_CONFIG), /grepInvert:\s*undefined/, 'the pages run drops the main deferred list');
	assert.equal(runsIn(PAGES_CONFIG, DESKTOP, SPEC), true, SPEC);
	assert.equal(runsIn(PAGES_CONFIG, PHONE, SPEC), false, `${PHONE}: not ${SPEC}`);
});

test('AC1 sarEditorSpecs selects the eleven editor specs and none of the four register specs, every pattern anchored', () => {
	assert.deepEqual(selected(EDITOR), EDITOR);
	assert.deepEqual(selected(REGISTER), [], `${LIST} leaves the register to RISC-58`);
	const list = patterns(PAGES_CONFIG, LIST);
	assert.equal(list.length, 13, `${LIST}: the eleven editor specs and the /sar/SAR-00501 smoke and phone rows`);
	for (const p of list) assert.match(p.source, /\$$/, `${p} is anchored with $`);
});

test('AC1 no other list selects the eleven, and only the two SAR desktop projects run sar.spec.ts', () => {
	for (const [name, list] of otherSelectingLists()) assert.deepEqual(pick(list, EDITOR), [], name);
	for (const file of CONFIGS) {
		for (const project of projectNames(file)) {
			if (SAR_DESKTOP_PROJECTS.includes(`${file} ${project}`)) continue;
			assert.equal(runsIn(file, project, SPEC), false, `${file}, ${project}: not ${SPEC}`);
		}
	}
});

test('AC1 no test of sar.spec.ts stays deferred: the main deferred list names none of the fifteen', () => {
	assert.deepEqual(pick(patterns('playwright.config.ts', 'deferredSpecs'), [...EDITOR, ...REGISTER]), [], 'deferredSpecs');
	const run = [...pick(patterns(PAGES_CONFIG, 'sarListSpecs'), REGISTER), ...selected(EDITOR)];
	assert.deepEqual(run, [...REGISTER, ...EDITOR], 'the register by RISC-58, the editor here: all fifteen run');
});

test('AC1 the pages run is part of npm run test:e2e, and every run must pass', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /(^|&& )playwright test -c playwright\.pages\.config\.ts( &&|$)/);
	assert.doesNotMatch(script, /\|\||;/);
});
