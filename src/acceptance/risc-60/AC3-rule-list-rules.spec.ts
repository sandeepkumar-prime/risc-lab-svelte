// RISC-60 AC3, the rules part: the rule library's summary figures, the average card's tone and the false-positive
// bar's colour give the old code's results for the same rules, and the switch's save is the old request. The `old`
// functions below are the old code's own lines (risc-lab cba2465, features/rules/rule-list.component.ts: the getters,
// lines 68-85, and the template's [tone] and [style.background] bindings, lines 16 and 37), with `this.rules` made a
// parameter. The service is the old RuleService.save (core/services/compliance.service.ts line 102). Inputs: the mock
// back end's own seed rules and hand-made edge cases (none with alerts, ties, the colour and tone boundaries). The
// port is found by path (modules.ts), so a missing module fails test by test.
import { describe, expect, it, vi } from 'vitest';
import type { Rule } from '../../lib/core/models';
import { RULES_SERVICE_PATH, RULE_LIST_PATH, load, need, rule, type RuleListModule, type RulesServiceModule } from './modules';

const http = vi.hoisted(() => ({
	get: vi.fn((url: string) => Promise.resolve({ url })),
	put: vi.fn((url: string, body?: unknown) => Promise.resolve({ url, body })),
	post: vi.fn((url: string, body?: unknown) => Promise.resolve({ url, body }))
}));
vi.mock('../../lib/core/http/api', () => ({ api: { get: http.get, put: http.put, post: http.post, patch: vi.fn(), delete: vi.fn() } }));

// The seed is read by path, as RISC-56's AC3 does (a static import would put RISC-8's core under verbatimModuleSyntax).
const seedModules = import.meta.glob('/src/lib/core/mock/seed.ts');
async function seedRules(): Promise<Rule[]> {
	const m = (await seedModules['/src/lib/core/mock/seed.ts']!()) as { buildSeed(now: number): { rules: Rule[] } };
	return m.buildSeed(Date.parse('2026-12-01T00:00:00Z')).rules;
}

const list = () => load<RuleListModule>(RULE_LIST_PATH);

// ---- The old code ----
const old = {
	enabledCount: (rules: Rule[]) => rules.filter((r) => r.enabled).length,
	totalAlerts: (rules: Rule[]) => rules.reduce((s, r) => s + r.alertsLast30, 0),
	avgFp(rules: Rule[]): number {
		const active = rules.filter((r) => r.alertsLast30);
		return active.length ? Math.round(active.reduce((s, r) => s + r.falsePositiveRate, 0) / active.length) : 0;
	},
	noisiest: (rules: Rule[]) => rules.filter((r) => r.alertsLast30).sort((a, b) => b.falsePositiveRate - a.falsePositiveRate)[0],
	tone: (avgFp: number) => (avgFp > 60 ? 'red' : 'green'),
	colour: (rate: number) => (rate > 70 ? '#ef4444' : rate > 45 ? '#f59e0b' : '#10b981')
};

const r = (id: string, alertsLast30: number, falsePositiveRate: number, enabled = true) => rule({ id, code: `TM-${id}`, alertsLast30, falsePositiveRate, enabled });

const SETS: [string, Rule[]][] = [
	['no rules', []],
	['no rule with alerts', [r('A', 0, 90), r('B', 0, 10, false)]],
	['one rule with alerts', [r('A', 4, 33), r('B', 0, 99)]],
	['a rounding half up (mean 60.5)', [r('A', 1, 60), r('B', 1, 61)]],
	['a rounding down (mean 60.33)', [r('A', 1, 60), r('B', 1, 60), r('C', 1, 61)]],
	['a mean of exactly 60', [r('A', 1, 50), r('B', 1, 70)]],
	['a mean of 61', [r('A', 1, 61), r('B', 2, 61, false)]],
	['a tie for noisiest, first in list order', [r('A', 3, 40), r('B', 5, 80), r('C', 1, 80), r('D', 0, 95)]],
	['disabled rules count in every figure', [r('A', 7, 70, false), r('B', 2, 20, false), r('C', 1, 10)]]
];

describe('AC3 the four summary figures give the old getters\' results', () => {
	it.each(SETS)('AC3 %s', async (_name, rules) => {
		const m = await list();
		expect(need(m.enabledCount, 'enabledCount')(rules)).toBe(old.enabledCount(rules));
		expect(need(m.totalAlerts, 'totalAlerts')(rules)).toBe(old.totalAlerts(rules));
		expect(need(m.avgFp, 'avgFp')(rules)).toBe(old.avgFp(rules));
		expect(need(m.noisiest, 'noisiest')(rules)?.id).toBe(old.noisiest([...rules])?.id);
	});

	it('AC3 the seed\'s ten rules', async () => {
		const rules = await seedRules();
		expect(rules).toHaveLength(10);
		const m = await list();
		expect(need(m.enabledCount, 'enabledCount')(rules)).toBe(8);
		expect(need(m.totalAlerts, 'totalAlerts')(rules)).toBe(old.totalAlerts(rules));
		expect(need(m.avgFp, 'avgFp')(rules)).toBe(old.avgFp(rules));
		expect(need(m.noisiest, 'noisiest')(rules)?.id).toBe(old.noisiest([...rules])?.id);
	}, 60_000);

	it('AC3 noisiest does not reorder the list it is given', async () => {
		const rules = SETS[7]![1];
		const before = rules.map((x) => x.id);
		need((await list()).noisiest, 'noisiest')(rules);
		expect(rules.map((x) => x.id)).toEqual(before);
	});
});

describe('AC3 the tones and colours give the old bindings\' results', () => {
	it('AC3 the average card is red above 60, else green', async () => {
		const tone = need((await list()).avgFpTone, 'avgFpTone');
		for (const avg of [0, 45, 59, 60, 61, 70, 100]) expect(tone(avg), `avg ${avg}`).toBe(old.tone(avg));
	});

	it('AC3 the false-positive bar is red above 70, amber above 45, else green', async () => {
		const colour = need((await list()).fpColour, 'fpColour');
		for (const rate of [0, 10, 45, 46, 60, 70, 71, 100]) expect(colour(rate).toLowerCase(), `rate ${rate}`).toBe(old.colour(rate));
	});
});

describe('AC3 the switch\'s request is the old RuleService.save', () => {
	it('AC3 rules.save(id, { enabled }) sends PUT /api/rules/<id> with that patch alone', async () => {
		const service = need((await load<RulesServiceModule>(RULES_SERVICE_PATH)).rules, 'rules');
		http.put.mockClear();
		await need(service.save, 'rules.save')('R009', { enabled: true });
		expect(http.put.mock.calls).toEqual([['/api/rules/R009', { enabled: true }]]);
	});

	it('AC3 rules.list and rules.get read /api/rules and /api/rules/<id>', async () => {
		const service = need((await load<RulesServiceModule>(RULES_SERVICE_PATH)).rules, 'rules');
		http.get.mockClear();
		await need(service.list, 'rules.list')();
		await need(service.get, 'rules.get')('R001');
		expect(http.get.mock.calls.map((c) => c[0])).toEqual(['/api/rules', '/api/rules/R001']);
	});
});
