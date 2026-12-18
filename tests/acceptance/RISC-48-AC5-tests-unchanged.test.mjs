// RISC-48 AC5, the parts a file check can prove: no existing test is changed or removed (every test file on main's
// tip is compared with this commit, so a change main made for an earlier card does not count against this one),
// and the card's own tests are present with names that start with their criterion. The rest of AC5 (check, type
// check, build, every test passing, the build budgets among them) is the pipeline itself on the card's last commit.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const root = path('.');

const TEST_PATHS = ['e2e', 'tests', 'src/acceptance', 'src/testing', 'src/test-helpers', ':(glob)src/**/*.spec.ts', ':(glob)src/**/*.test.ts'];

const CARD_TESTS = [
	'tests/acceptance/RISC-48-AC1-case-detail-action-specs.test.mjs',
	'src/acceptance/risc-48/AC2-case-sar-writes.svelte.spec.ts',
	'src/acceptance/risc-48/AC3-confirm-upload.spec.ts',
	'src/acceptance/risc-48/AC4-write-controls.svelte.spec.ts',
	'tests/acceptance/RISC-48-AC5-tests-unchanged.test.mjs'
];

test('AC5 no existing test is changed or removed', () => {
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

test('AC5 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`"]([^'`"]+)['`"]/gm)].map((m) => m[1]);
		const dynamic = [...text(file).matchAll(/^\s*(?:it|test)\(\s*`([^`]+)`/gm)].map((m) => m[1]);
		assert.ok(names.length + dynamic.length > 0, `${file} has tests`);
		for (const name of [...names, ...dynamic]) assert.match(name, /^AC[1-5] /, `${file}: "${name}"`);
	}
});
