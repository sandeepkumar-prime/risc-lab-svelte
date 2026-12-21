// RISC-53 AC4, the part a file check can prove: the two reference gates this card carries are in place and reach the
// page's files. Strict TypeScript (tsconfig.json, as the old app's) through `npm run check` (svelte-check over
// tsconfig.json, which covers src/routes), and the component style budget (RISC-11's test, as angular.json's
// anyComponentStyle), which measures every .svelte file under src/; both are steps of the pipeline. That they pass
// is the pipeline's "Check" and "Build output" steps on the card's last commit. Lint and a coverage threshold are
// not carried over: the old app has neither (docs/cards/RISC-53.md, Plan).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

const STYLE_TEST = 'tests/build/RISC-11-AC7-component-styles.test.mjs';
const CI = '.github/workflows/ci.yml';

test('AC4 strict TypeScript over the routes runs as npm run check, a pipeline step', () => {
	const tsconfig = text('tsconfig.json');
	assert.match(tsconfig, /"strict":\s*true/, 'tsconfig.json is strict');
	assert.doesNotMatch(tsconfig, /"exclude"[^\]]*routes/, 'tsconfig.json does not leave the routes out');
	const check = packageJson().scripts?.check ?? '';
	assert.match(check, /svelte-check --tsconfig \.\/tsconfig\.json/, 'npm run check runs svelte-check over tsconfig.json');
	assert.match(text(CI), /- name: Check\s+run: npm run check/, 'the pipeline runs npm run check');
});

test('AC4 the component style budget measures every .svelte file under src/, a pipeline step', () => {
	assert.ok(exists(STYLE_TEST), `${STYLE_TEST} is missing`);
	const body = text(STYLE_TEST);
	assert.match(body, /const BUDGET_BYTES = 4 \* 1024;/, 'the 4 kB budget');
	assert.match(body, /walk\(path\('src'\)\)/, 'it walks src/');
	assert.match(body, /name\.endsWith\('\.svelte'\)/, 'it measures .svelte files');
	assert.match(text(CI), /- name: Build output\s+run: node --test tests\/build\/\*\.test\.mjs/, 'the pipeline runs the build-output tests');
});

test('AC4 the page and its rules are where both gates reach them', () => {
	assert.ok(exists('src/routes/(app)/transactions/+page.svelte'), 'the page is under src/routes');
	assert.ok(exists('src/routes/(app)/transactions/transaction-list.ts'), 'the rules module is beside it (built in task 2)');
});
