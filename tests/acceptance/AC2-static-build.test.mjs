import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

test('AC2 svelte.config.js uses adapter-static with a single-page fallback', () => {
	assert.ok(exists('svelte.config.js'), 'svelte.config.js exists');
	const config = text('svelte.config.js');
	assert.match(config, /from\s+['"]@sveltejs\/adapter-static['"]/, 'imports adapter-static');
	assert.match(config, /fallback\s*:\s*['"]index\.html['"]/, "fallback: 'index.html'");
});

test('AC2 npm run build exists and adapter-static is a dependency', () => {
	const pkg = packageJson();
	assert.ok(pkg.scripts?.build, 'a build script');
	assert.ok(pkg.devDependencies?.['@sveltejs/adapter-static'], '@sveltejs/adapter-static in devDependencies');
	assert.ok(exists('package-lock.json'), 'package-lock.json for npm ci');
});
