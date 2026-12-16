// RISC-28 AC1: countryName gives the old pipe's output for the 12 inputs recorded from it on RISC-14
// (docs/cards/RISC-14-sbs/golden-ref.json, key countryName), and the old spec's countryName test passes with only
// the pipe call swapped for the function (risc-lab cba2465, src/app/shared/pipes/pipes.spec.ts lines 77-83).
import { beforeAll, describe, expect, it } from 'vitest';
import risc14 from '../../../docs/cards/RISC-14-sbs/golden-ref.json';
import { FORMAT_PATH, load, need, type FormatModule } from './modules';

// The RISC-14 recorder wrote undefined as the string 'undefined' (as docs/cards/RISC-28-sbs/country-sbs.mjs reads it).
const RECORDED = (risc14 as unknown as { countryName: { args: [string | null]; out: string }[] }).countryName;
const arg = (a: string | null) => (a === 'undefined' ? undefined : a);

let countryName: FormatModule['countryName'];

beforeAll(async () => {
	countryName = need((await load<Partial<FormatModule>>(FORMAT_PATH)).countryName, 'countryName');
});

describe('AC1 countryName', () => {
	it('AC1 the record holds the 12 inputs', () => {
		expect(RECORDED).toHaveLength(12);
	});

	it.each(RECORDED.map((r) => [JSON.stringify(r.args[0]), r.args[0], r.out] as const))(
		'AC1 gives the old pipe\'s output for %s',
		(_name, input, out) => {
			expect(countryName(arg(input))).toBe(out);
		}
	);

	// The old test, with `name.transform(` swapped for `countryName(`.
	it('AC1 resolves ISO codes to names, falling back to the code', () => {
		expect(countryName('IN')).toBe('India');
		expect(countryName('US')).toBe('United States');
		expect(countryName('ZZ')).toBe('ZZ');
		expect(countryName(null)).toBe('—');
	});
});
