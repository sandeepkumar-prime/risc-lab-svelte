// RISC-8 AC2: the reference's 10 spec files for core models, utils and mock are in the
// app byte-identical, npm run test:unit runs them in file order and they pass, and the
// existing tests are unchanged and pass. That they pass is read from the pipeline's
// "Unit tests" step (docs/cards/RISC-8.md); these checks hold the files and the wiring.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';
import { sha256, specs } from './risc8-core.mjs';

test('AC2 the ten reference spec files are present and byte-identical', () => {
	assert.equal(Object.keys(specs).length, 10);
	for (const [file, hash] of Object.entries(specs)) {
		assert.ok(exists(file), `${file} exists`);
		assert.equal(sha256(file), hash, `${file} is the reference's, byte for byte`);
	}
});

test('AC2 npm run test:unit runs every project, the reference specs included', () => {
	const script = packageJson().scripts?.['test:unit'] ?? '';
	assert.match(script, /^vitest\s+(run\b|--run\b)/, `test:unit is "${script}"`);
	assert.doesNotMatch(script, /--project\b/, 'no project filter');
});

test('AC2 vite.config.ts has a reference project: Chromium, Jasmine-style globals, the core specs', () => {
	const config = text('vite.config.ts');
	assert.match(config, /name\s*:\s*['"]reference['"]/, 'a project named reference');
	assert.match(config, /globals\s*:\s*true/, 'globals: true (the specs import nothing)');
	assert.match(config, /['"]src\/lib\/core\/\*\*\/\*\.spec\.ts['"]/, 'includes src/lib/core/**/*.spec.ts');
});

test('AC2 the specs run in file order, not shuffled', () => {
	assert.doesNotMatch(text('vite.config.ts'), /shuffle\s*:\s*(true|\{)/);
});

test('AC2 the Node project leaves the core specs to the reference project', () => {
	const config = text('vite.config.ts');
	const server = /name\s*:\s*['"]server['"][\s\S]*?exclude\s*:\s*\[([^\]]*)\]/.exec(config);
	assert.ok(server, 'the server project has an exclude list');
	assert.match(server[1], /['"]src\/lib\/core\/\*\*['"]/, 'server excludes src/lib/core/**');
});
