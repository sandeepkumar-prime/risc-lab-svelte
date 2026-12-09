// RISC-14 AC1: src/app.css holds the old app's global stylesheet (risc-lab src/styles.scss at cba2465) unchanged:
// the same rules, selectors, at-rules and declarations in the same order, nothing added or removed
// (comments and whitespace aside).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const FIXTURE = 'tests/acceptance/fixtures/risc-lab-styles.scss';
// git rev-parse cba2465:src/styles.scss in risc-lab
const OLD_BLOB = '10681b61c5d2c105ca5b589d08a9987f0c594069';

function gitBlobHash(bytes) {
	return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

/** The stylesheet as a list of rules: comments removed, whitespace collapsed, split after each closing brace. */
function rules(css) {
	const flat = css
		.replace(/\/\*[\s\S]*?\*\//g, ' ')
		.replace(/\s+/g, ' ')
		.replace(/\s*([{};:,>])\s*/g, '$1')
		.trim();
	return flat
		.split('}')
		.map((r) => r.trim())
		.filter(Boolean);
}

test('AC1 the fixture is the old stylesheet, byte for byte', () => {
	assert.equal(gitBlobHash(readFileSync(path(FIXTURE))), OLD_BLOB, `${FIXTURE} differs from risc-lab cba2465:src/styles.scss`);
});

test('AC1 src/app.css holds the old global stylesheet unchanged, rule by rule', () => {
	assert.ok(exists('src/app.css'), 'src/app.css exists');
	const want = rules(text(FIXTURE));
	const got = rules(text('src/app.css'));
	const n = Math.min(want.length, got.length);
	for (let i = 0; i < n; i++) {
		assert.equal(got[i], want[i], `rule ${i + 1} differs`);
	}
	assert.equal(got.length, want.length, `src/app.css has ${got.length} rules, the old stylesheet ${want.length}`);
});
