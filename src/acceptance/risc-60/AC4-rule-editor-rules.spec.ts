// RISC-60 AC4, the rules part: the rule editor's rules give the old component's results for the same inputs, and its
// two writes are the old RuleService requests. The `old` functions below are the old code's own lines (risc-lab
// cba2465, features/rules/rule-editor.component.ts): the threshold validators (line 129: required, min, max, as
// Angular's Validators read a number input's value, null when empty), changed(i) (lines 77-79), proposedParams (lines
// 73-75), delta (lines 81-84), the range step (rule-editor.component.html line 28), the description's validators
// (line 29: required, maxLength(400)), the lookbacks (line 26) and the form's reset value (lines 128-130); and
// RuleService.save and .backtest (core/services/compliance.service.ts lines 101-107). Inputs: the seed's own
// parameters (modules.ts PARAMS) and the boundaries. The port is found by path, so a missing module fails test by test.
import { describe, expect, it, vi } from 'vitest';
import type { RuleParam } from '../../lib/core/models';
import { PARAMS, RULES_SERVICE_PATH, RULE_EDITOR_PATH, load, need, rule, type RuleEditorModule, type RulesServiceModule } from './modules';

const http = vi.hoisted(() => ({
	get: vi.fn((url: string) => Promise.resolve({ url })),
	put: vi.fn((url: string, body?: unknown) => Promise.resolve({ url, body })),
	post: vi.fn((url: string, body?: unknown) => Promise.resolve({ url, body }))
}));
vi.mock('../../lib/core/http/api', () => ({ api: { get: http.get, put: http.put, post: http.post, patch: vi.fn(), delete: vi.fn() } }));

const editor = () => load<RuleEditorModule>(RULE_EDITOR_PATH);

type Value = number | null | string;

// ---- The old code ----
const empty = (v: Value) => v === null || v === undefined || (typeof v === 'string' && v.length === 0);
const old = {
	// Validators.required, Validators.min(p.min), Validators.max(p.max) on the control's value.
	paramError(p: RuleParam, v: Value): boolean {
		if (empty(v)) return true;
		const n = parseFloat(String(v));
		return (!isNaN(n) && n < p.min) || (!isNaN(n) && n > p.max);
	},
	changed: (p: RuleParam, v: Value) => Number(v) !== p.value,
	delta(a: number, b: number): string {
		const d = b - a;
		return d === 0 ? '±0' : d > 0 ? `+${d}` : `${d}`;
	},
	step: (p: RuleParam) => (p.max - p.min > 1000 ? 100 : 1),
	descriptionError: (d: string) => d.length === 0 || d.length > 400
};

const ALL = Object.values(PARAMS);

describe('AC4 a threshold: empty or outside its range is invalid, as the old validators', () => {
	it('AC4 empty (null or \'\') is invalid for every seed parameter', async () => {
		const paramError = need((await editor()).paramError, 'paramError');
		for (const p of ALL) {
			expect(paramError(p, null), `${p.label}: null`).toBe(true);
			expect(paramError(p, ''), `${p.label}: ''`).toBe(true);
		}
	});

	it('AC4 min - 1, min, max, max + 1, a value between and fractions at each edge', async () => {
		const paramError = need((await editor()).paramError, 'paramError');
		for (const p of ALL) {
			for (const v of [p.min - 1, p.min - 0.5, p.min, (p.min + p.max) / 2, p.value, p.max, p.max + 0.5, p.max + 1]) {
				expect(paramError(p, v), `${p.label}: ${v}`).toBe(old.paramError(p, v));
			}
		}
		expect(paramError(PARAMS.cash, 500)).toBe(true);
		expect(paramError(PARAMS.cash, 1000)).toBe(false);
		expect(paramError(PARAMS.cash, 100000)).toBe(false);
		expect(paramError(PARAMS.cash, 100001)).toBe(true);
		expect(paramError(PARAMS.cardMin, 0)).toBe(false);
	});
});

describe('AC4 changed, the proposed thresholds, the deltas and the slider step: the old ones', () => {
	it('AC4 changed is Number(value) !== the saved value', async () => {
		const changed = need((await editor()).changed, 'changed');
		const cases: [RuleParam, Value][] = [
			[PARAMS.cash, 10000],
			[PARAMS.cash, 1000],
			[PARAMS.cash, 12000],
			[PARAMS.cash, '10000'],
			[PARAMS.cash, null],
			[PARAMS.cardMin, 0],
			[PARAMS.cardMin, null],
			[PARAMS.band, 20.5]
		];
		for (const [p, v] of cases) expect(changed(p, v), `${p.label}: ${String(v)}`).toBe(old.changed(p, v));
	});

	it('AC4 proposed keeps every parameter field and sets value to Number(the input)', async () => {
		const proposed = need((await editor()).proposed, 'proposed');
		const r = rule({ id: 'R002', params: [PARAMS.reporting, PARAMS.band, PARAMS.minCount, PARAMS.window] });
		const values: Value[] = [12000, '25', 3, 14];
		expect(proposed(r, values)).toEqual(r.params.map((p, i) => ({ ...p, value: Number(values[i]) })));
		expect(r.params[0]!.value).toBe(10000);
	});

	it('AC4 delta: ±0, +n, -n', async () => {
		const delta = need((await editor()).delta, 'delta');
		for (const [a, b] of [[68, 111], [111, 68], [40, 40], [0, 0], [0, 7], [12, 0], [55, 54]] as const) expect(delta(a, b), `${a} → ${b}`).toBe(old.delta(a, b));
		expect(delta(68, 111)).toBe('+43');
		expect(delta(20, 15)).toBe('-5');
		expect(delta(40, 40)).toBe('±0');
	});

	it('AC4 the slider step is 100 when the range spans more than 1000, else 1', async () => {
		const rangeStep = need((await editor()).rangeStep, 'rangeStep');
		for (const p of ALL) expect(rangeStep(p), `${p.label} ${p.min}–${p.max}`).toBe(old.step(p));
		expect(rangeStep(PARAMS.cash)).toBe(100);
		expect(rangeStep(PARAMS.cardMin)).toBe(1);
		expect(rangeStep(PARAMS.span1001)).toBe(100);
	});
});

describe('AC4 the description: required, at most 400 characters', () => {
	it('AC4 empty and 401 characters are invalid; one, 400 and spaces only are valid', async () => {
		const descriptionError = need((await editor()).descriptionError, 'descriptionError');
		for (const d of ['', 'x', ' ', '   ', 'a'.repeat(399), 'a'.repeat(400), 'a'.repeat(401), 'a'.repeat(1000)]) {
			expect(descriptionError(d), `${d.length} characters`).toBe(old.descriptionError(d));
		}
	});
});

describe('AC4 the lookbacks and the form a loaded rule gives', () => {
	it('AC4 the lookbacks are 30, 60, 90 and 180 days', async () => {
		expect(need((await editor()).LOOKBACKS, 'LOOKBACKS')).toEqual([30, 60, 90, 180]);
	});

	it('AC4 formFrom gives the rule\'s severity, description and its parameter values in order', async () => {
		const formFrom = need((await editor()).formFrom, 'formFrom');
		const r = rule({ severity: 'high', description: 'D', params: [PARAMS.reporting, PARAMS.band, PARAMS.minCount, PARAMS.window] });
		const form = formFrom(r);
		expect(form).toMatchObject({ severity: 'high', description: 'D' });
		const arrays = Object.values(form).filter(Array.isArray);
		expect(arrays, 'one array of parameter values').toHaveLength(1);
		expect(arrays[0]).toEqual([10000, 20, 3, 7]);
	});
});

describe('AC4 the editor\'s writes are the old RuleService requests', () => {
	it('AC4 rules.save(id, patch) sends PUT /api/rules/<id> with the patch as given', async () => {
		const service = need((await load<RulesServiceModule>(RULES_SERVICE_PATH)).rules, 'rules');
		const patch = { severity: 'high' as const, description: 'D', params: [{ ...PARAMS.cash, value: 12000 }] };
		http.put.mockClear();
		await need(service.save, 'rules.save')('R001', patch);
		expect(http.put.mock.calls).toEqual([['/api/rules/R001', patch]]);
	});

	it('AC4 rules.backtest(id, params, days) posts { params, days } to /api/rules/<id>/backtest', async () => {
		const service = need((await load<RulesServiceModule>(RULES_SERVICE_PATH)).rules, 'rules');
		const params = [{ ...PARAMS.cash, value: 1000 }];
		http.post.mockClear();
		await need(service.backtest, 'rules.backtest')('R001', params, 30);
		expect(http.post.mock.calls).toEqual([['/api/rules/R001/backtest', { params, days: 30 }]]);
	});
});
