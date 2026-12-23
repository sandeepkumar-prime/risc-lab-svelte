// RISC-60 AC6, the parts a file check can prove: no existing test is changed or removed (every test file on main's
// tip is compared with this commit, so a change main made for an earlier card does not count against this one),
// and the card's own tests are present with names that start with their criterion. The rest of AC6 (every test
// passing, the new ones among them) is the pipeline itself on the card's last commit. As RISC-53's AC5.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const root = path('.');

const TEST_PATHS = ['e2e', 'tests', 'src/acceptance', 'src/testing', 'src/test-helpers', ':(glob)src/**/*.spec.ts', ':(glob)src/**/*.test.ts'];

const CARD_TESTS = [
	'tests/acceptance/RISC-60-AC1-rules-specs.test.mjs',
	'tests/acceptance/RISC-60-AC2-smoke-phone-specs.test.mjs',
	'src/acceptance/risc-60/AC3-rule-list-rules.spec.ts',
	'src/acceptance/risc-60/AC3-rule-list-page.svelte.spec.ts',
	'src/acceptance/risc-60/AC4-rule-editor-rules.spec.ts',
	'src/acceptance/risc-60/AC4-rule-editor-page.svelte.spec.ts',
	'tests/acceptance/RISC-60-AC5-reference-gates.test.mjs',
	'tests/acceptance/RISC-60-AC6-tests-unchanged.test.mjs'
];

test('AC6 no existing test is changed or removed', () => {
	// Main's tip, read without a lock; wait for a parallel check's fetch before fetching (as RISC-47's AC5 does).
	const main = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/main'], { cwd: root }).toString().split(/\s/)[0];
	assert.match(main, /^[0-9a-f]{40}$/, "main's tip is known");
	const present = () => {
		try {
			execFileSync('git', ['cat-file', '-e', `${main}^{commit}`], { cwd: root, stdio: 'pipe' });
			return true;
		} catch {
			return false;
		}
	};
	const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
	for (let i = 0; i < 60 && !present(); i++) pause(500);
	for (let attempt = 1; !present(); attempt++) {
		try {
			execFileSync('git', ['fetch', '--depth=1', 'origin', main], { cwd: root, stdio: 'pipe' });
		} catch (err) {
			if (attempt >= 10 || !/\.lock/.test(String(err.stderr ?? ''))) throw err;
			pause(500);
		}
	}
	const changed = execFileSync('git', ['diff', '--name-only', '--diff-filter=MDRT', main, 'HEAD', '--', ...TEST_PATHS], { cwd: root })
		.toString()
		.trim();
	assert.equal(changed, '', `changed or removed:\n${changed}`);
});

test('AC6 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`"]([^'`"]+)['`"]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-6] /, `${file}: "${name}"`);
	}
});
