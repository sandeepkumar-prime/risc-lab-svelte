// RISC-71 AC5: the recorded side-by-side run of the old and the new app (docs/cards/RISC-71-sbs/run.mjs) covers the
// inputs the card names and has no difference. This checks the record; the proof is the run itself, repeated on the
// card's last commit (docs/cards/RISC-71.md), because the old app's build is not in this repository.
import { expect, it } from 'vitest';
import rows from '../../../docs/cards/RISC-71-sbs/result.json';

const label = (r: (typeof rows)[number]) => `${r.start} | ${r.name}`;

it('AC5 every input ran in both apps and gave the same result', () => {
	expect(rows.filter((r) => 'failed' in r.old || 'failed' in r.new).map(label), 'could not run').toEqual([]);
	expect(rows.filter((r) => JSON.stringify(r.old) !== JSON.stringify(r.new)).map(label), 'differ').toEqual([]);
});

it('AC5 the run covers the details of Screening history, an apostrophe and links with other filters', () => {
	expect(rows.length).toBeGreaterThanOrEqual(68);
	for (const name of [/Re-screen/, /search "o'b" with Enter twice/, /My open alerts/, /Cases awaiting SAR decision/])
		expect(rows.some((r) => name.test(r.name)), `an input matching ${name}`).toBe(true);
});
