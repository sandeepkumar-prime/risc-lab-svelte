import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

test('AC2 vite.config.ts uses adapter-static with a single-page fallback', () => {
	assert.ok(exists('vite.config.ts'), 'vite.config.ts exists');
	assert.ok(!exists('svelte.config.js'), 'no svelte.config.js');
	const config = text('vite.config.ts');
	assert.match(config, /from\s+['"]@sveltejs\/adapter-static['"]/, 'imports adapter-static');
	assert.match(config, /fallback\s*:\s*['"]index\.html['"]/, "fallback: 'index.html'");
});

test('AC2 npm run build exists and adapter-static is a dependency', () => {
	const pkg = packageJson();
	assert.ok(pkg.scripts?.build, 'a build script');
	assert.ok(pkg.devDependencies?.['@sveltejs/adapter-static'], '@sveltejs/adapter-static in devDependencies');
	assert.ok(exists('package-lock.json'), 'package-lock.json for npm ci');
});
