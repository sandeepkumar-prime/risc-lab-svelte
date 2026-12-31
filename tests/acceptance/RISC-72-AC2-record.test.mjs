// RISC-72 AC2, the parts a file check can prove: the record of the old app's visible text was taken from risc-lab
// cba2465, and every commit that changes the record changes nothing else (a capture in a commit of its own; a fix to
// the new app changes src/, never the record). That each state matches the record is AC1's spec.
// The commits are read from the whole history, not compared with main, so the check says the same before and after a
// merge (RISC-73).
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

test('AC2 the record was taken from risc-lab cba2465', () => {
	const record = JSON.parse(text(RECORD));
	assert.match(record.meta.source, /^risc-lab cba2465 \(Angular 15\)/);
	assert.ok(Object.keys(record.desktop).length > 0 && Object.keys(record.mobile).length > 0, 'both projects recorded');
});

test('AC2 each commit that changes the record changes nothing else', () => {
	// --full-history: git otherwise leaves out commits of merged side branches.
	const commits = fromFullHistory(() => git('log', '--full-history', '--no-merges', '--format=%H', 'HEAD', '--', RECORD))
		.split('\n')
		.filter(Boolean);
	assert.ok(commits.length > 0, 'the record is committed in this history');
	for (const commit of commits) {
		const files = git('show', '--name-only', '--format=', commit).split('\n').filter(Boolean);
		assert.deepEqual(files, [RECORD], `${commit.slice(0, 7)} changes ${files.join(', ')}`);
	}
});
