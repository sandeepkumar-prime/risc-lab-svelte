// RISC-12 AC1: the toast service gives the reference's result on every toast input of the
// side-by-side record (ids from 1, the newest five kept, 4.5 s by default, 7 s for errors,
// a given timeout used as given, dismiss by id).
import { describe, expect, it } from 'vitest';
import { BLOBS, gitBlobHash, newRecords, oldRecords } from './golden';
import { load, TOAST_PATH, type ToastModule } from './adapter-new';

const old = oldRecords('toast');
const got = await newRecords('toast');

describe('RISC-12 toast service', () => {
	it('AC1 the golden record and fixtures are the Assess copies, byte for byte, with 347 toast inputs', () => {
		for (const [name, { raw, blob }] of Object.entries(BLOBS)) expect(gitBlobHash(raw), name).toBe(blob);
		expect(old).toHaveLength(347);
	});

	it('AC1 exports the ToastService class and one shared toast service', async () => {
		const m = await load<ToastModule>(TOAST_PATH);
		expect(typeof m.ToastService).toBe('function');
		expect(m.toast).toBeInstanceOf(m.ToastService);
	});

	it('AC1 the new side ran the same toast inputs', () => {
		if (got instanceof Error) throw got;
		expect([...got.keys()]).toEqual(old.map((r) => r.id));
	});

	it.each(old.map((r) => [r.id, r] as const))('AC1 %s gives the reference result', (id, rec) => {
		if (got instanceof Error) throw got;
		expect(got.get(id)).toEqual(rec);
	});
});
