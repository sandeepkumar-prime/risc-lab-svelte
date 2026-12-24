// RISC-71 AC5: the recorded side-by-side run of the old and the new app (docs/cards/RISC-71-sbs/run.mjs) covers the
// inputs the card names and has no difference. This checks the record; the proof is the run itself, repeated on the
// card's last commit (docs/cards/RISC-71.md), because the old app's build is not in this repository.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';

const rows = JSON.parse(text('docs/cards/RISC-71-sbs/result.json'));
const label = (r) => `${r.start} | ${r.name}`;

test('AC5 every input ran in both apps and gave the same result', () => {
	assert.deepEqual(rows.filter((r) => r.old.failed || r.new.failed).map(label), [], 'could not run');
	assert.deepEqual(rows.filter((r) => JSON.stringify(r.old) !== JSON.stringify(r.new)).map(label), [], 'differ');
});

test('AC5 the run covers the details of Screening history, an apostrophe and links with other filters', () => {
	assert.ok(rows.length >= 68, `${rows.length} inputs`);
	for (const name of [/Re-screen/, /search "o'b" with Enter twice/, /My open alerts/, /Cases awaiting SAR decision/])
		assert.ok(rows.some((r) => name.test(r.name)), `no input matches ${name}`);
});
