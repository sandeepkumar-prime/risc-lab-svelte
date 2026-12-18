// RISC-30 AC7, the parts a file check can prove: no existing test is changed or removed (every test file on
// main's tip is compared with this commit, so a change main made for an earlier card does not count against
// this one), and the card's own tests are present with names that start with their criterion. The rest of
// AC7 (every test passing) is the pipeline itself on the card's last commit. The main-tip handling is RISC-29's.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const root = path('.');

// Where tests live: e2e specs and their helpers, the node acceptance and build checks, and every unit spec.
const TEST_PATHS = ['e2e', 'tests', 'src/acceptance', 'src/testing', 'src/test-helpers', ':(glob)src/**/*.spec.ts', ':(glob)src/**/*.test.ts'];

const CARD_TESTS = [
	'tests/acceptance/RISC-30-AC1-customer-360-specs.test.mjs',
	'tests/acceptance/RISC-30-AC2-other-profile-specs.test.mjs',
	'src/acceptance/risc-30/AC3-profile-links-and-actions.svelte.spec.ts',
	'src/acceptance/risc-30/AC4-profile-load.svelte.spec.ts',
	'e2e/risc-30-profile-text.spec.ts',
	'tests/acceptance/RISC-30-AC7-tests-unchanged.test.mjs'
];

test('AC7 no existing test is changed or removed', () => {
	// Main's tip, read without a lock. A shallow checkout may not hold that commit yet: other cards' checks fetch
	// it at the same moment (node --test runs files in parallel), and a second fetch would race them for the
	// shallow lock. So wait for the commit to arrive, and fetch only if it never does.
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

test('AC7 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`]([^'`]+)['`]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-7] /, `${file}: "${name}"`);
	}
});
