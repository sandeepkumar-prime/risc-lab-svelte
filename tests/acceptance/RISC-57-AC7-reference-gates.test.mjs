// RISC-57 AC7, the part a file check can prove: the two reference gates this card carries are in place and reach the
// pages' files. Strict TypeScript (tsconfig.json, as the old app's) through `npm run check` (svelte-check over
// tsconfig.json, which covers src/routes and src/lib), and the component style budget (RISC-11's test, as
// angular.json's anyComponentStyle), which measures every .svelte file under src/; both are steps of the pipeline.
// That they pass is the pipeline's "Check" and "Build output" steps on the card's last commit. Lint and a coverage
// threshold are not carried over: the old app has neither (docs/cards/RISC-57.md, Plan).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

const STYLE_TEST = 'tests/build/RISC-11-AC7-component-styles.test.mjs';
const CI = '.github/workflows/ci.yml';

test('AC7 strict TypeScript over the routes and the services runs as npm run check, a pipeline step', () => {
	const tsconfig = text('tsconfig.json');
	assert.match(tsconfig, /"strict":\s*true/, 'tsconfig.json is strict');
	assert.doesNotMatch(tsconfig, /"exclude"[^\]]*routes/, 'tsconfig.json does not leave the routes out');
	const check = packageJson().scripts?.check ?? '';
	assert.match(check, /svelte-check --tsconfig \.\/tsconfig\.json/, 'npm run check runs svelte-check over tsconfig.json');
	// The service is under src/lib/core, which the root leaves to its own tsconfig (RISC-8): strict by extension.
	assert.match(check, /tsc -p src\/lib\/core\/tsconfig\.json --noEmit/, 'npm run check type-checks src/lib/core');
	const core = text('src/lib/core/tsconfig.json');
	assert.match(core, /"extends": "\.\.\/\.\.\/\.\.\/tsconfig\.json"/, "src/lib/core keeps the root's strict flags");
	assert.match(core, /"include": \[\s*"\."/, 'it includes src/lib/core, services among it');
	assert.match(text(CI), /- name: Check\s+run: npm run check/, 'the pipeline runs npm run check');
});

test('AC7 the component style budget measures every .svelte file under src/, a pipeline step', () => {
	assert.ok(exists(STYLE_TEST), `${STYLE_TEST} is missing`);
	const body = text(STYLE_TEST);
	assert.match(body, /const BUDGET_BYTES = 4 \* 1024;/, 'the 4 kB budget');
	assert.match(body, /walk\(path\('src'\)\)/, 'it walks src/');
	assert.match(body, /name\.endsWith\('\.svelte'\)/, 'it measures .svelte files');
	assert.match(text(CI), /- name: Build output\s+run: node --test tests\/build\/\*\.test\.mjs/, 'the pipeline runs the build-output tests');
});

// No "history.ts exists" check here: it would stop the pipeline at its first step, before the unit step that shows
// AC3 to AC6 failing for the missing pages (as RISC-53's AC4 explains).
test('AC7 the two pages are under src/routes, where both gates reach them', () => {
	for (const page of ['history', 'watchlists']) assert.ok(exists(`src/routes/(app)/screening/${page}/+page.svelte`), page);
});
