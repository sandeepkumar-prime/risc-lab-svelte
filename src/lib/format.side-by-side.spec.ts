// RISC-19 AC1: the six formatting functions give the old pipes' output for every input RISC-14's side-by-side
// harness recorded (docs/cards/RISC-14-sbs/golden-ref.json, written by characterise.mjs from the old pipes at
// risc-lab cba2465). The clock is fixed at the harness's instant, as characterise.mjs fixes it.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import golden from '../../docs/cards/RISC-14-sbs/golden-ref.json';
import * as format from './format';

const NOW = Date.parse('2026-12-09T12:00:00Z'); // characterise.mjs's NOW
const COUNTS = { relativeTime: 61, money: 139, initials: 11, fileSize: 14, flag: 8, isPast: 8 } as const;
type Name = keyof typeof COUNTS;
type Recorded = { args: unknown[]; out: unknown };

// characterise.mjs writes what JSON cannot hold as tokens: 'NaN', 'undefined', '-0' and { date: <ISO> }.
function decode(arg: unknown): unknown {
	if (arg === 'NaN') return NaN;
	if (arg === 'undefined') return undefined;
	if (arg === '-0') return -0;
	if (arg && typeof arg === 'object' && 'date' in arg) return new Date(String((arg as { date: string }).date));
	return arg;
}

const recorded = golden as unknown as Record<string, Recorded[]>;

beforeAll(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(NOW);
});
afterAll(() => {
	vi.useRealTimers();
});

describe('format, side by side with the old pipes', () => {
	it('AC1 the recording holds 241 inputs for the six functions, -0 among them', () => {
		const counts = Object.fromEntries(Object.keys(COUNTS).map((n) => [n, recorded[n]?.length]));
		expect(counts).toEqual(COUNTS);
		expect(recorded['money']?.some((r) => r.args[0] === '-0' && r.out === '-$0')).toBe(true);
	});

	for (const name of Object.keys(COUNTS) as Name[]) {
		it(`AC1 ${name} gives the old pipe's output for each of its ${COUNTS[name]} recorded inputs`, () => {
			const fn = (format as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
			expect(typeof fn, `src/lib/format.ts exports ${name}`).toBe('function');
			const differences: string[] = [];
			for (const r of recorded[name] ?? []) {
				let out: unknown;
				try {
					out = fn?.(...r.args.map(decode));
				} catch (e) {
					out = `THROWS ${(e as Error)?.constructor?.name}`;
				}
				if (!Object.is(out, r.out)) {
					differences.push(`${name}(${JSON.stringify(r.args)}): old ${JSON.stringify(r.out)}, new ${JSON.stringify(out)}`);
				}
			}
			expect(differences).toEqual([]);
		});
	}
});
