import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, jsonc, packageJson } from './files.mjs';

const referenceFlags = [
	'strict',
	'noImplicitOverride',
	'noPropertyAccessFromIndexSignature',
	'noImplicitReturns',
	'noFallthroughCasesInSwitch'
];

test('AC3 tsconfig.json turns on strict and the reference flags', () => {
	assert.ok(exists('tsconfig.json'), 'tsconfig.json exists');
	const options = jsonc('tsconfig.json').compilerOptions ?? {};
	for (const flag of referenceFlags) {
		assert.equal(options[flag], true, `${flag} is true`);
	}
});

test('AC3 e2e/tsconfig.json turns on strict', () => {
	assert.ok(exists('e2e/tsconfig.json'), 'e2e/tsconfig.json exists');
	assert.equal(jsonc('e2e/tsconfig.json').compilerOptions?.strict, true);
});

test('AC3 npm run check runs svelte-check and npm run typecheck:e2e checks e2e/', () => {
	const scripts = packageJson().scripts ?? {};
	assert.match(scripts.check ?? '', /svelte-check/, `check is "${scripts.check}"`);
	assert.match(scripts['typecheck:e2e'] ?? '', /tsc\b.*(-p|--project)\s+e2e/, `typecheck:e2e is "${scripts['typecheck:e2e']}"`);
	assert.match(scripts['typecheck:e2e'] ?? '', /--noEmit/, 'typecheck:e2e emits nothing');
});
