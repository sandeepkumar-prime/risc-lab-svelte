// RISC-70 AC4: old and new agree on the side by side for every scenario but the scroll after Back and Forward
// (RISC-69's, the person's answer to RISC-Q147). Every recorded field is compared; the next Tab's description is
// compared with whitespace removed (RISC-Q150: same control, only the markup's spacing differs).
// Runs outside the pipeline, after the probe has written out/old.jsonl and out/new.jsonl:
//   rm -rf docs/cards/RISC-70-sbs/out && npx playwright test -c docs/cards/RISC-70-sbs/playwright.config.ts
//   node --test docs/cards/RISC-70-sbs/ac4.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const dir = join(import.meta.dirname, 'out');
const load = (p) =>
	new Map(
		readFileSync(join(dir, `${p}.jsonl`), 'utf8')
			.trim()
			.split('\n')
			.map((l) => JSON.parse(l))
			.map((o) => [o.name, o])
	);

// The one known difference left by this card: where the window is after Back (RISC-69).
const KNOWN = new Set(['then Back to alerts|scrollY']);

// Whitespace out of the next Tab's description only.
const norm = (k, v) => (k === 'nextTab' ? JSON.stringify(v)?.replace(/\\[nrt]|\s+/g, '') : JSON.stringify(v));

test('AC4 old and new agree on focus, address, scroll and next Tab in every scenario but the scroll after Back', () => {
	const oldR = load('old');
	const newR = load('new');
	assert.deepEqual([...newR.keys()].sort(), [...oldR.keys()].sort(), 'both apps ran the same scenarios');
	assert.ok(oldR.size >= 76, `all scenarios ran (${oldR.size})`);
	for (const s of ['AC3 notification', 'AC3 escalate', 'AC3 draft SAR', 'AC3 SAR row', 'AC3 open case', 'phone menu Cases', 'same page /alerts, click', 'same page, notification']) {
		assert.ok(oldR.has(s), `scenario "${s}" is in the side by side`);
	}
	const diffs = [];
	for (const [name, a] of oldR) {
		const b = newR.get(name);
		for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
			if (KNOWN.has(`${name}|${k}`)) continue;
			if (norm(k, a[k]) !== norm(k, b[k])) diffs.push(`${name} | ${k} | old ${JSON.stringify(a[k])} | new ${JSON.stringify(b[k])}`);
		}
	}
	assert.deepEqual(diffs, []);
});
