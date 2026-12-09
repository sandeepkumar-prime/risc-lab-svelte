import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, major, packageJson, text } from './files.mjs';

test('AC1 the app is a SvelteKit project at the repository root', () => {
	assert.ok(exists('package.json'), 'package.json at the repository root');
	assert.ok(exists('vite.config.ts'), 'vite.config.ts at the repository root');
	assert.ok(!exists('svelte.config.js'), 'no svelte.config.js: SvelteKit 3 takes its config in vite.config.ts');
	assert.ok(exists('src/routes'), 'src/routes at the repository root');
});

test('AC1 SvelteKit 3 and Svelte 5', () => {
	const pkg = packageJson();
	const deps = { ...pkg.dependencies, ...pkg.devDependencies };
	assert.equal(major(deps['@sveltejs/kit']), 3, `@sveltejs/kit is ${deps['@sveltejs/kit']}`);
	assert.equal(major(deps.svelte), 5, `svelte is ${deps.svelte}`);
});

test('AC1 .nvmrc names Node 24', () => {
	assert.ok(exists('.nvmrc'), '.nvmrc exists');
	assert.match(text('.nvmrc').trim(), /^v?24(\.\d+){0,2}$/);
});

test('AC1 package.json engines requires Node 22.17 or later', () => {
	const engines = packageJson().engines ?? {};
	assert.match(engines.node ?? '', /^>=\s*22\.17(\.0)?$/, `engines.node is ${engines.node}`);
});
