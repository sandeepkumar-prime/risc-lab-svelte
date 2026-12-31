// RISC-72 AC4, the parts a file check can prove: no existing test is changed or removed (every test file on main's
// tip is compared with this commit), the one change to playwright.config.ts is the spec added to the mobile project's
// testMatch, and the card's own tests are present with names that start with their criterion. The rest of AC4 (every
// test passing) is the pipeline itself on the card's last commit. As RISC-69's AC4.
// The config change is read between RISC-72's two fixed end points, not from main's tip, so the check says the same
// before and after a merge; what the config holds now is checked beside it (RISC-73).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const root = path('.');
const git = (...args) => execFileSync('git', args, { cwd: root }).toString().trim();

// Main before RISC-72, and RISC-72's last commit.
const CARD_START = '64143d8d0bf9909494f36a6daea96f9980ce0d04';
const CARD_END = 'e2bed08156a1a578ac346d008db5048caa337c1b';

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

/** Reads from the full history: the pipeline's checkout holds one commit, so the rest is fetched first. */
function fromFullHistory(read) {
	mainTip(); // wait for a parallel check's fetch of main's tip, so that ours does not disturb it
	const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
	const shallow = () => git('rev-parse', '--is-shallow-repository') === 'true';
	for (let attempt = 1; ; attempt++) {
		if (shallow()) {
			try {
				// FETCH_HEAD is left alone: RISC-27's check reads it.
				execFileSync('git', ['fetch', '--unshallow', '--no-tags', '--no-write-fetch-head', 'origin'], { cwd: root, stdio: 'pipe' });
			} catch (err) {
				// Another check's fetch holds the lock, or has just completed the history: wait and try again.
				if (attempt >= 20 || !/\.lock|shallow/.test(String(err.stderr ?? ''))) throw err;
				pause(500);
				continue;
			}
		}
		const result = read();
		// A parallel check's fetch of depth 1 can cut the history again while it is read: then read again.
		if (!shallow()) return result;
		assert.ok(attempt < 20, 'the full history stays available while it is read');
	}
}

test('AC4 no existing test is changed or removed', () => {
	const main = mainTip();
	const changed = execFileSync('git', ['diff', '--no-renames', '--name-only', '--diff-filter=MDT', main, 'HEAD', '--', ...TEST_PATHS], { cwd: root })
		.toString()
		.trim();
	assert.equal(changed, '', `changed or removed:\n${changed}`);
});

test('AC4 the one change to playwright.config.ts adds the spec to the mobile project', () => {
	const diff = fromFullHistory(() => git('diff', '-U0', CARD_START, CARD_END, '--', 'playwright.config.ts'));
	const removed = diff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---'));
	const added = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
	assert.equal(removed.length, 1, diff);
	assert.equal(added.length, 1, diff);
	assert.match(removed[0], /^-\s*testMatch: \[/);
	assert.equal(added[0].slice(1), removed[0].slice(1).replace(/\]/, ", '**/risc-72-visible-text.spec.ts']"));
	// Those two commits never change, so also: the mobile project still runs the spec in this checkout.
	const mobile = /name: 'mobile',\s*testMatch: \[([^\]]*)\]/.exec(text('playwright.config.ts'));
	assert.ok(mobile, 'the mobile project lists its specs');
	assert.ok(mobile[1].includes("'**/risc-72-visible-text.spec.ts'"), `the mobile project runs: ${mobile[1]}`);
});

test('AC4 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`"]([^'`"]+)['`"]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-4] /, `${file}: "${name}"`);
	}
});
