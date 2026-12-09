// RISC-8 AC1: src/lib/core/{models,utils,mock} hold the reference's files from risc-lab
// cba2465, except fake-backend.interceptor.ts; only the listed framework edits differ;
// no @angular or rxjs import remains under src/lib/core or src/testing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';
import { filesUnder, sha256, sources, specs } from './risc8-core.mjs';

const coreFolders = ['src/lib/core/models', 'src/lib/core/utils', 'src/lib/core/mock'];

test('AC1 the core folders hold exactly the reference files, no more and no fewer', () => {
	const expected = [...Object.keys(sources), ...Object.keys(specs)]
		.filter((file) => file.startsWith('src/lib/core/'))
		.sort();
	const actual = coreFolders.flatMap(filesUnder).sort();
	assert.deepEqual(actual, expected);
});

test('AC1 each ported source file is the reference with only the listed edits', () => {
	for (const [file, hash] of Object.entries(sources)) {
		assert.ok(exists(file), `${file} exists`);
		assert.equal(sha256(file), hash, `${file} matches the reference plus the listed edits`);
	}
});

test('AC1 the fake back-end interceptor is left to the Auth card', () => {
	assert.equal(exists('src/lib/core/mock/fake-backend.interceptor.ts'), false);
});

test('AC1 no @angular or rxjs import remains under src/lib/core or src/testing', () => {
	const files = [...filesUnder('src/lib/core'), ...filesUnder('src/testing')].filter((f) =>
		/\.(ts|js|mjs|svelte)$/.test(f)
	);
	assert.ok(files.length > 0, 'there are files to scan');
	const framework = /(from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)['"](@angular\/|rxjs)/;
	for (const file of files) {
		assert.doesNotMatch(text(file), framework, `${file} imports no @angular or rxjs`);
	}
});
