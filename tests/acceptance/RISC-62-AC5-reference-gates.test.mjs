// RISC-62 AC5, the part a file check can prove: the reference gates this card carries are in place, reach the page's
// files and run in the pipeline: strict TypeScript (`npm run check`, `npm run typecheck:e2e`), the 4 kB component
// style budget (RISC-11's test) and the 1.5 MB first-load budget (RISC-15's e2e spec). That they pass is the
// pipeline's own steps on the card's last commit. Lint and a coverage threshold are not carried over: the old app has
// neither (docs/cards/RISC-62.md, Plan). No "the new files exist" check here: it would stop the pipeline at its first
// step, before the unit step that shows AC3 and AC4 failing for the missing pages. As RISC-61's AC5.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

const STYLE_TEST = 'tests/build/RISC-11-AC7-component-styles.test.mjs';
const LOAD_SPEC = 'e2e/risc-15-budget.spec.ts';
const CI = '.github/workflows/ci.yml';

test('AC5 strict TypeScript over the routes, the services and the e2e specs is a pipeline step', () => {
	const tsconfig = text('tsconfig.json');
	assert.match(tsconfig, /"strict":\s*true/, 'tsconfig.json is strict');
	assert.doesNotMatch(tsconfig, /"exclude"[^\]]*routes/, 'tsconfig.json does not leave the routes out');
	const check = packageJson().scripts?.check ?? '';
	assert.match(check, /svelte-check --tsconfig \.\/tsconfig\.json/, 'npm run check runs svelte-check over tsconfig.json');
	assert.match(check, /tsc -p src\/lib\/core\/tsconfig\.json --noEmit/, 'npm run check type-checks src/lib/core');
	assert.match(text('e2e/tsconfig.json'), /"strict":\s*true/, 'e2e/tsconfig.json is strict');
	assert.match(text(CI), /run: npm run check\b/, 'the pipeline runs npm run check');
	assert.match(text(CI), /run: npm run typecheck:e2e\b/, 'the pipeline runs npm run typecheck:e2e');
});

test('AC5 the 4 kB component style budget measures every .svelte file under src/, a pipeline step', () => {
	assert.ok(exists(STYLE_TEST), `${STYLE_TEST} is missing`);
	const body = text(STYLE_TEST);
	assert.match(body, /const BUDGET_BYTES = 4 \* 1024;/, 'the 4 kB budget');
	assert.match(body, /walk\(path\('src'\)\)/, 'it walks src/');
	assert.match(text(CI), /run: node --test tests\/build\/\*\.test\.mjs/, 'the pipeline runs the build-output tests');
});

test('AC5 the 1.5 MB first-load budget runs with the e2e tests, a pipeline step', () => {
	assert.ok(exists(LOAD_SPEC), `${LOAD_SPEC} is missing`);
	assert.match(text(LOAD_SPEC), /const BUDGET_BYTES = 1\.5 \* 1024 \* 1024;/, 'the 1.5 MB budget');
	assert.match(text(CI), /run: npm run test:e2e\b/, 'the pipeline runs the e2e tests');
});
