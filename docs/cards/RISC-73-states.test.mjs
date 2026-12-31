// RISC-73's acceptance tests. They run outside the pipeline, because they need states the pipeline cannot show before
// the merge: a pull request, main after merging it, and a later branch. Each state is a clone of depth 1, as the
// pipeline's checkout is, of a scratch origin whose main is moved by hand. Nothing here touches the real origin.
// Only committed work is tested. Run from the repository root, with a folder for the scratch clones:
//   node docs/cards/RISC-73-states.test.mjs <folder> [<base>]
// <base> is the main to merge into (default origin/main; once this card is merged, give the main before it).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { before, test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const [SCRATCH, BASE = 'origin/main'] = process.argv.slice(2);
const RECORD_CHECK = 'tests/acceptance/RISC-72-AC2-record.test.mjs';
const CONFIG_CHECK = 'tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs';
const RECORD = 'e2e/fixtures/risc-72-visible-text.json';
const CONFIG = 'playwright.config.ts';
const SPEC = "'**/risc-72-visible-text.spec.ts'";
const RECORD_TEST = 'AC2 each commit that changes the record changes nothing else';
const SOURCE_TEST = 'AC2 the record was taken from risc-lab cba2465';
const CONFIG_TEST = 'AC4 the one change to playwright.config.ts adds the spec to the mobile project';
const UNCHANGED_TEST = 'AC4 no existing test is changed or removed';

assert.ok(SCRATCH, 'the first argument is the folder for the scratch clones');
const dir = mkdtempSync(join(resolve(SCRATCH), 'states-'));
const origin = join(dir, 'origin.git');
const work = join(dir, 'work');

const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'pipe' }).toString().trim();
const commit = (cwd, message) => git(cwd, 'commit', '-qam', message);
const setMain = (ref) => git(work, 'push', '-q', '--force', 'origin', `${ref}:refs/heads/main`);

function identify(at) {
	git(at, 'config', 'user.name', 'scratch');
	git(at, 'config', 'user.email', 'scratch@example.invalid');
	return at;
}

/** A clone of depth 1 of one of the scratch origin's branches. */
function checkout(branch, name) {
	const at = join(dir, `co-${name}`);
	git(dir, 'clone', '-q', '--depth=1', '--branch', branch, `file://${origin}`, at);
	assert.equal(git(at, 'rev-parse', '--is-shallow-repository'), 'true');
	return identify(at);
}

/** Runs the checks there: the names of the tests that failed, and how many passed. */
function run(at, ...files) {
	const env = { ...process.env };
	delete env.NODE_TEST_CONTEXT; // or the inner run reports to this one and prints nothing
	const out = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { cwd: at, env, timeout: 280_000, maxBuffer: 1 << 28 });
	assert.equal(out.error, undefined, String(out.error));
	const tap = out.stdout.toString();
	const passed = Number(/^# pass (\d+)$/m.exec(tap)?.[1]);
	assert.ok(passed > 0, `the run counted no passing test:\n${tap}\n${out.stderr}`);
	return { passed, failed: [...tap.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((m) => m[1]) };
}

const checks = (at) => run(at, RECORD_CHECK, CONFIG_CHECK);

function replace(at, file, from, to) {
	const old = readFileSync(join(at, file), 'utf8');
	assert.ok(old.includes(from), `${file} holds ${from}`);
	writeFileSync(join(at, file), old.replace(from, () => to));
}

function changeRecordAndReadme(at) {
	appendFileSync(join(at, RECORD), '\n');
	appendFileSync(join(at, 'README.md'), '\n');
}

before(() => {
	const main = git(root, 'rev-parse', BASE);
	const card = git(root, 'rev-parse', 'HEAD');
	git(dir, 'clone', '-q', '--bare', root, origin);
	git(origin, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
	git(dir, 'clone', '-q', '--no-checkout', `file://${origin}`, work);
	identify(work);
	const merge = (branch, from, topic) => {
		git(work, 'checkout', '-q', '-B', branch, from);
		git(work, 'merge', '-q', '--no-ff', '-m', `Merge into ${branch}`, topic);
		git(work, 'push', '-q', '--force', 'origin', branch);
	};
	merge('pull-request', main, card);
	git(work, 'checkout', '-q', '-B', 'later-topic', 'pull-request');
	writeFileSync(join(work, 'later-card.md'), 'a later card\n');
	git(work, 'add', 'later-card.md');
	commit(work, 'a later card');
	merge('later-pull-request', 'pull-request', 'later-topic');
	setMain(main);
});

test('AC1 on the pull request both repaired checks pass; only the edit of the two files is reported', () => {
	// The person agreed that the "unchanged" checks fail until the merge (RISC-Q163, item 2).
	assert.deepEqual(checks(checkout('pull-request', 'pr')).failed, [UNCHANGED_TEST]);
});

test('AC2 on the pull request, a commit that changes the record with another file fails the record check', () => {
	const at = checkout('pull-request', 'pr-mixed');
	changeRecordAndReadme(at);
	commit(at, 'the record with another file');
	assert.ok(checks(at).failed.includes(RECORD_TEST));
});

test('AC3 only the two checks change, beside the card documents', () => {
	const changed = git(root, 'diff', '--name-only', `${BASE}...HEAD`).split('\n');
	assert.deepEqual(changed.filter((f) => !f.startsWith('docs/cards/RISC-73')), [RECORD_CHECK, CONFIG_CHECK]);
});

test('AC1 every check in the two files passes on main after the merge', () => {
	setMain('pull-request');
	assert.deepEqual(checks(checkout('main', 'merged')).failed, []);
});

test('AC3 the whole acceptance step passes on main after the merge', (t) => {
	setMain('pull-request');
	const at = checkout('main', 'merged-all');
	const files = git(at, 'ls-files', 'tests/acceptance/*.test.mjs').split('\n');
	const { passed, failed } = run(at, ...files);
	t.diagnostic(`main after the merge: ${passed} passed, ${failed.length} failed`);
	assert.deepEqual(failed, []);
});

test('AC1 every check in the two files passes on a later branch, and on main after that one', () => {
	setMain('pull-request');
	assert.deepEqual(checks(checkout('later-pull-request', 'later')).failed, []);
	setMain('later-pull-request');
	assert.deepEqual(checks(checkout('main', 'merged-later')).failed, []);
});

// Each fault is planted on main after the merge and pushed there, where a comparison with main sees nothing.
const FAULTS = [
	['a commit changes the record with another file', RECORD_TEST, changeRecordAndReadme],
	['the record names another source', SOURCE_TEST, (at) => replace(at, RECORD, 'risc-lab cba2465', 'risc-lab 0000000')],
	['the spec leaves the mobile project', CONFIG_TEST, (at) => replace(at, CONFIG, `, ${SPEC}`, '')],
	['the spec is only in a comment', CONFIG_TEST, (at) => replace(at, CONFIG, `, ${SPEC}],`, `], // ${SPEC}`)],
	[
		'the spec moves to the desktop project',
		CONFIG_TEST,
		(at) => {
			replace(at, CONFIG, `, ${SPEC}`, '');
			replace(at, CONFIG, "name: 'desktop',", `name: 'desktop',\n\t\t\ttestMatch: [${SPEC}],`);
		}
	]
];

for (const [i, [fault, expected, plant]] of FAULTS.entries()) {
	test(`AC2 after the merge, ${fault}: its check fails and no other`, () => {
		setMain('pull-request');
		const at = checkout('main', `fault-${i}`);
		plant(at);
		commit(at, fault);
		git(at, 'push', '-q', '--force', 'origin', 'HEAD:refs/heads/main');
		assert.deepEqual(checks(at).failed, [expected]);
	});
}

test('AC2 a second config line changed between the two end points fails the config check', () => {
	setMain('pull-request');
	const at = checkout('main', 'range');
	const end = /e2bed08[0-9a-f]{33}/.exec(readFileSync(join(at, CONFIG_CHECK), 'utf8'))?.[0];
	assert.ok(end, "the check names RISC-72's last commit in full");
	git(at, 'fetch', '-q', '--unshallow', 'origin');
	git(at, 'checkout', '-q', '-b', 'other-end', end);
	replace(at, CONFIG, "locale: 'en-US'", "locale: 'en-GB'");
	commit(at, 'a second config line');
	const other = git(at, 'rev-parse', 'HEAD');
	git(at, 'checkout', '-q', 'main');
	replace(at, CONFIG_CHECK, end, other);
	commit(at, 'the check reads the other end point');
	git(at, 'push', '-q', '--force', 'origin', 'HEAD:refs/heads/main');
	assert.deepEqual(checks(at).failed, [CONFIG_TEST]);
});
