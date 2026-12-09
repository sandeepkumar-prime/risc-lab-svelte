// Runs after `npm run build` (the pipeline's "Build output" step).
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path } from '../acceptance/files.mjs';

test('AC2 the build is static: build/index.html and the client bundle, no server', () => {
	assert.ok(exists('build/index.html'), 'build/index.html (the single-page fallback)');
	assert.ok(exists('build/_app/immutable'), 'build/_app/immutable (the client bundle)');
	const top = readdirSync(path('build'));
	assert.ok(!top.includes('server'), 'no server output in build/');
	assert.ok(!top.includes('handler.js'), 'no Node handler in build/');
});
