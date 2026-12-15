// RISC-27 AC4, added after the blind review: statusLabel gives the old statusLabel pipe's output (risc-lab cba2465,
// pipes.ts) for every entry of every label table of the old app, under each kind and the default. RISC-14's 184
// recorded inputs never used a table entry whose label differs from the fallback (closed_fp, sar_filed,
// high_risk_geo...), so a statusLabel that dropped a table still passed. Expected values:
// docs/cards/RISC-27-review/golden-review.json, written by characterise-review.mjs from the old pipe.
import { describe, expect, it } from 'vitest';
import review from '../../docs/cards/RISC-27-review/golden-review.json';
import { statusLabel } from './format';

type Kind = 'alert' | 'case' | 'sar' | 'role' | 'scenario' | 'plain';
const recorded = review.statusLabel as { args: [string, Kind?]; out: string }[];

describe('statusLabel, every label table of the old app', () => {
	it('AC4 the review record holds every table entry under the five table kinds, plain and the default', () => {
		expect(recorded).toHaveLength(168);
		const kinds = new Set(recorded.map((r) => r.args[1] ?? 'default'));
		expect([...kinds].sort()).toEqual(['alert', 'case', 'default', 'plain', 'role', 'sar', 'scenario']);
	});

	it('AC4 each of the five tables gives at least one label that differs from the fallback', () => {
		const fallback = new Map(recorded.filter((r) => r.args.length === 1).map((r) => [r.args[0], r.out]));
		for (const kind of ['alert', 'case', 'sar', 'role', 'scenario'] as const) {
			const own = recorded.filter((r) => r.args[1] === kind && r.out !== fallback.get(r.args[0]));
			expect(own.length, `table ${kind}`).toBeGreaterThan(0);
		}
	});

	it("AC4 statusLabel gives the old pipe's output for every table entry under every kind", () => {
		const differences = recorded
			.map((r) => ({ r, out: statusLabel(...r.args) }))
			.filter(({ r, out }) => out !== r.out)
			.map(({ r, out }) => `statusLabel(${JSON.stringify(r.args)}): old ${JSON.stringify(r.out)}, new ${JSON.stringify(out)}`);
		expect(differences).toEqual([]);
	});
});
