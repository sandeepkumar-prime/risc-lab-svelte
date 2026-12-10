// RISC-12 AC3: referenceData.countries(), fx(), users() and countryName() give the reference's result on
// every reference-data input of the side-by-side record: sorted live lists, bundled fallbacks after an
// error, a wrong shape or 5 s, one shared request per list, users requested again after an error; the
// request function is a parameter.
import { describe, expect, it } from 'vitest';
import { newRecords, oldRecords } from './golden';
import { load, REFERENCE_DATA_PATH, type ReferenceDataModule } from './adapter-new';

const old = oldRecords('ref');
const got = await newRecords('ref');

describe('RISC-12 reference data', () => {
	it('AC3 the golden record has 17 reference-data inputs', () => {
		expect(old).toHaveLength(17);
	});

	it('AC3 exports createReferenceData, which takes the request function, and one shared referenceData', async () => {
		const m = await load<ReferenceDataModule>(REFERENCE_DATA_PATH);
		expect(typeof m.createReferenceData).toBe('function');
		const seen: string[] = [];
		const r = m.createReferenceData((url) => {
			seen.push(url);
			return Promise.resolve([{ id: 'U1', name: 'A', role: 'analyst', active: true }]);
		});
		await expect(r.users()).resolves.toEqual([{ id: 'U1', name: 'A', role: 'analyst', active: true }]);
		expect(seen).toEqual(['/api/users']);
		const shared = m.referenceData as Record<string, unknown>;
		for (const name of ['countries', 'fx', 'users', 'countryName']) expect(typeof shared[name], name).toBe('function');
	});

	it('AC3 the new side ran the same reference-data inputs', () => {
		if (got instanceof Error) throw got;
		expect([...got.keys()]).toEqual(old.map((r) => r.id));
	});

	it.each(old.map((r) => [r.id, r] as const))('AC3 %s gives the reference result', (id, rec) => {
		if (got instanceof Error) throw got;
		expect(got.get(id)).toEqual(rec);
	});
});
