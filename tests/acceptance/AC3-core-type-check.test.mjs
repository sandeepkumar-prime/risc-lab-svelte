// RISC-8 AC3: npm run check passes with the strict flags in tsconfig.json, covering the
// ported code and specs. That it passes is read from the pipeline's "Check" step
// (docs/cards/RISC-8.md); these checks hold that the check covers the new files.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, jsonc, packageJson, text } from './files.mjs';

test('AC3 tsconfig.json keeps the strict flags and includes src, so the ported code is checked', () => {
	const config = jsonc('tsconfig.json');
	const options = config.compilerOptions ?? {};
	for (const flag of [
		'strict',
		'noImplicitOverride',
		'noPropertyAccessFromIndexSignature',
		'noImplicitReturns',
		'noFallthroughCasesInSwitch'
	]) {
		assert.equal(options[flag], true, `${flag} is true`);
	}
	assert.ok((config.include ?? []).includes('src'), 'include has src');
	assert.equal(options.types, undefined, 'no types list, which would drop @types/node');
	assert.match(packageJson().scripts?.check ?? '', /svelte-check\s+--tsconfig\s+\.\/tsconfig\.json/);
});

test('AC3 the specs\' globals are known to the type checker', () => {
	const file = 'src/testing/vitest-globals.d.ts';
	assert.ok(exists(file), `${file} exists`);
	assert.match(text(file), /\/\/\/\s*<reference\s+types=["']vitest\/globals["']\s*\/>/);
});
