import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

test('AC4 npm run test:unit runs Vitest once, not in watch mode', () => {
	const script = packageJson().scripts?.['test:unit'] ?? '';
	assert.match(script, /^vitest\s+(run\b|--run\b)/, `test:unit is "${script}"`);
});

test('AC4 vite.config.ts has a Node project and a Chromium browser project', () => {
	assert.ok(exists('vite.config.ts'), 'vite.config.ts exists');
	const config = text('vite.config.ts');
	assert.match(config, /environment\s*:\s*['"]node['"]/, 'a Node project');
	assert.match(config, /browser\s*:\s*\{[\s\S]*enabled\s*:\s*true/, 'a browser project');
	assert.match(config, /browser\s*:\s*['"]chromium['"]/, 'in Chromium');
});
