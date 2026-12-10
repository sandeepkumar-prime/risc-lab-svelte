// RISC-12 AC2: confirm.ask(options) returns a promise of { confirmed, comment } and exposes the open
// question's options to the dialog; on every confirm input of the side-by-side record it gives the
// reference's result, except the two known differences the person agreed (RISC-Q23), both from an
// rxjs Subject becoming a Promise.
import { describe, expect, it } from 'vitest';
import { newRecords, oldRecords } from './golden';
import { CONFIRM_PATH, load, type ConfirmModule } from './adapter-new';
import type { Rec } from './scenarios';

/** The agreed known differences: the old value at that output key, and the new one. */
const KNOWN: Record<string, { key: string; old: unknown; new: unknown }> = {
	// The superseded question is settled (a promise completes); the old stream never completed.
	'confirm.second-ask-replaces-first': { key: 'aDone', old: false, new: true },
	// A promise keeps its answer for a late listener; the old Subject lost it.
	'confirm.resolve-before-subscribe': { key: 'a', old: [], new: [{ confirmed: true, comment: '' }] }
};

const old = oldRecords('confirm');
const got = await newRecords('confirm');

function expected(rec: Rec): Rec {
	const k = KNOWN[rec.id];
	if (!k) return rec;
	return { ...rec, output: { ...(rec.output as Record<string, unknown>), [k.key]: k.new } };
}

describe('RISC-12 confirm service', () => {
	it('AC2 the golden record has 28 confirm inputs, and the two known differences are as recorded', () => {
		expect(old).toHaveLength(28);
		for (const [id, k] of Object.entries(KNOWN)) {
			const rec = old.find((r) => r.id === id);
			expect((rec?.output as Record<string, unknown> | undefined)?.[k.key], id).toEqual(k.old);
		}
	});

	it('AC2 exports the ConfirmService class and one shared confirm service; ask returns a promise', async () => {
		const m = await load<ConfirmModule>(CONFIRM_PATH);
		expect(typeof m.ConfirmService).toBe('function');
		expect(m.confirm).toBeInstanceOf(m.ConfirmService);
		const s = new m.ConfirmService();
		const p = s.ask({ title: 'T', message: 'M' });
		expect(p).toBeInstanceOf(Promise);
		expect(s.pending?.options).toEqual({ title: 'T', message: 'M' });
		s.resolve(true, 'c');
		await expect(p).resolves.toEqual({ confirmed: true, comment: 'c' });
		expect(s.pending).toBeNull();
	});

	it('AC2 the new side ran the same confirm inputs', () => {
		if (got instanceof Error) throw got;
		expect([...got.keys()]).toEqual(old.map((r) => r.id));
	});

	it.each(old.map((r) => [r.id, r] as const))('AC2 %s gives the reference result', (id, rec) => {
		if (got instanceof Error) throw got;
		expect(got.get(id)).toEqual(expected(rec));
	});
});
