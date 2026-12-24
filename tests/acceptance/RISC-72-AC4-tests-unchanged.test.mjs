// RISC-72 AC4, the parts a file check can prove: no existing test is changed or removed (every test file on main's
// tip is compared with this commit), the one change to playwright.config.ts is the spec added to the mobile project's
// testMatch, and the card's own tests are present with names that start with their criterion. The rest of AC4 (every
// test passing) is the pipeline itself on the card's last commit. As RISC-69's AC4.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const root = path('.');

const TEST_PATHS = ['e2e', 'tests', 'src/acceptance', 'src/testing', 'src/test-helpers', ':(glob)src/**/*.spec.ts', ':(glob)src/**/*.test.ts'];

const CARD_TESTS = [
	'e2e/risc-72-visible-text.spec.ts',
	'tests/acceptance/RISC-72-AC2-record.test.mjs',
	'tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs'
];

function mainTip() {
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
	return main;
}

test('AC4 no existing test is changed or removed', () => {
	const main = mainTip();
	const changed = execFileSync('git', ['diff', '--no-renames', '--name-only', '--diff-filter=MDT', main, 'HEAD', '--', ...TEST_PATHS], { cwd: root })
		.toString()
		.trim();
	assert.equal(changed, '', `changed or removed:\n${changed}`);
});

test('AC4 the one change to playwright.config.ts adds the spec to the mobile project', () => {
	const main = mainTip();
	const diff = execFileSync('git', ['diff', '-U0', main, 'HEAD', '--', 'playwright.config.ts'], { cwd: root }).toString();
	const removed = diff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---'));
	const added = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
	assert.equal(removed.length, 1, diff);
	assert.equal(added.length, 1, diff);
	assert.match(removed[0], /^-\s*testMatch: \[/);
	assert.equal(added[0].slice(1), removed[0].slice(1).replace(/\]/, ", '**/risc-72-visible-text.spec.ts']"));
});

test('AC4 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`"]([^'`"]+)['`"]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-4] /, `${file}: "${name}"`);
	}
});
