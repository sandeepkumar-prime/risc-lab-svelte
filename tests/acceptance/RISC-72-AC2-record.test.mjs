// RISC-72 AC2, the parts a file check can prove: the record of the old app's visible text was taken from risc-lab
// cba2465, and every commit of this card that changes the record changes nothing else (a capture in a commit of its
// own; a fix to the new app changes src/, never the record). That each state matches the record is AC1's spec.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { path, text } from './files.mjs';

const root = path('.');
const RECORD = 'e2e/fixtures/risc-72-visible-text.json';
const git = (...args) => execFileSync('git', args, { cwd: root }).toString().trim();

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

test('AC2 the record was taken from risc-lab cba2465', () => {
	const record = JSON.parse(text(RECORD));
	assert.match(record.meta.source, /^risc-lab cba2465 \(Angular 15\)/);
	assert.ok(Object.keys(record.desktop).length > 0 && Object.keys(record.mobile).length > 0, 'both projects recorded');
});

test('AC2 each commit that changes the record changes nothing else', () => {
	const main = mainTip();
	// The card's commits are needed, not only the checked-out one.
	const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
	for (let attempt = 1; git('rev-parse', '--is-shallow-repository') === 'true'; attempt++) {
		try {
			execFileSync('git', ['fetch', '--unshallow', '--no-tags', 'origin'], { cwd: root, stdio: 'pipe' });
		} catch (err) {
			// Another check's fetch holds the lock: wait and try again.
			if (attempt >= 20 || !/\.lock|shallow/.test(String(err.stderr ?? ''))) throw err;
			pause(500);
		}
	}
	const commits = git('log', '--no-merges', '--format=%H', `${main}..HEAD`, '--', RECORD).split('\n').filter(Boolean);
	assert.ok(commits.length > 0, 'the record is committed on this branch');
	for (const commit of commits) {
		const files = git('show', '--name-only', '--format=', commit).split('\n').filter(Boolean);
		assert.deepEqual(files, [RECORD], `${commit.slice(0, 7)} changes ${files.join(', ')}`);
	}
});
