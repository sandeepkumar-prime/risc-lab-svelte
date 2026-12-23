// RISC-60 AC5, the part a file check can prove: the two reference gates this card carries are in place and reach the
// pages' and the service's files. Strict TypeScript (tsconfig.json, as the old app's) through `npm run check` (svelte-check over
// tsconfig.json, which covers src/routes and src/lib), and the component style budget (RISC-11's test, as
// angular.json's anyComponentStyle), which measures every .svelte file under src/; both are steps of the pipeline.
// That they pass is the pipeline's "Check" and "Build output" steps on the card's last commit. Lint and a coverage
// threshold are not carried over: the old app has neither (docs/cards/RISC-60.md, Plan).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

const STYLE_TEST = 'tests/build/RISC-11-AC7-component-styles.test.mjs';
const CI = '.github/workflows/ci.yml';

test('AC5 strict TypeScript over the routes and the services runs as npm run check, a pipeline step', () => {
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

test('AC5 the component style budget measures every .svelte file under src/, a pipeline step', () => {
	assert.ok(exists(STYLE_TEST), `${STYLE_TEST} is missing`);
	const body = text(STYLE_TEST);
	assert.match(body, /const BUDGET_BYTES = 4 \* 1024;/, 'the 4 kB budget');
	assert.match(body, /walk\(path\('src'\)\)/, 'it walks src/');
	assert.match(body, /name\.endsWith\('\.svelte'\)/, 'it measures .svelte files');
	assert.match(text(CI), /- name: Build output\s+run: node --test tests\/build\/\*\.test\.mjs/, 'the pipeline runs the build-output tests');
});

// No "the new files exist" check here: it would stop the pipeline at its first step, before the unit and e2e steps
// that show AC1 to AC4 failing for the missing port (as RISC-53's AC4 explains). The pages are under src/routes
// (placeholders today) and the service will be under src/lib/core, which both gates reach (the test above); AC3's and
// AC4's unit tests fail while the port is missing.
test('AC5 the two rules pages are under src/routes, where both gates reach them', () => {
	for (const page of ['src/routes/(app)/rules/+page.svelte', 'src/routes/(app)/rules/[id]/+page.svelte']) assert.ok(exists(page), `${page} is under src/routes`);
});
