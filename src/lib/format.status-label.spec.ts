// RISC-27 AC4: statusLabel gives the old statusLabel pipe's output (risc-lab cba2465, pipes.ts) for every input
// RISC-14's side-by-side harness recorded (docs/cards/RISC-14-sbs/golden-ref.json, written by characterise.mjs
// from the old pipe), all six kinds included.
import { describe, expect, it } from 'vitest';
import golden from '../../docs/cards/RISC-14-sbs/golden-ref.json';
import * as format from './format';

type Recorded = { args: unknown[]; out: unknown };
const recorded = (golden as unknown as Record<string, Recorded[]>)['statusLabel'] ?? [];

// characterise.mjs writes what JSON cannot hold as tokens: 'NaN', 'undefined', '-0' and { date: <ISO> }.
function decode(arg: unknown): unknown {
	if (arg === 'NaN') return NaN;
	if (arg === 'undefined') return undefined;
	if (arg === '-0') return -0;
	if (arg && typeof arg === 'object' && 'date' in arg) return new Date(String((arg as { date: string }).date));
	return arg;
}

describe('statusLabel, side by side with the old pipe', () => {
	it('AC4 the recording holds 184 inputs for statusLabel, over the six kinds and the default', () => {
		expect(recorded).toHaveLength(184);
		const kinds = new Set(recorded.map((r) => (r.args.length > 1 ? r.args[1] : 'default')));
		expect([...kinds].sort()).toEqual(['alert', 'case', 'default', 'plain', 'role', 'sar', 'scenario']);
	});

	it("AC4 statusLabel gives the old pipe's output for each of its 184 recorded inputs", () => {
		const fn = (format as unknown as Record<string, (...a: unknown[]) => unknown>)['statusLabel'];
		expect(typeof fn, 'src/lib/format.ts exports statusLabel').toBe('function');
		const differences: string[] = [];
		for (const r of recorded) {
			let out: unknown;
			try {
				out = fn?.(...r.args.map(decode));
			} catch (e) {
				out = `THROWS ${(e as Error)?.constructor?.name}`;
			}
			if (!Object.is(out, r.out)) {
				differences.push(`statusLabel(${JSON.stringify(r.args)}): old ${JSON.stringify(r.out)}, new ${JSON.stringify(out)}`);
			}
		}
		expect(differences).toEqual([]);
	});
});
