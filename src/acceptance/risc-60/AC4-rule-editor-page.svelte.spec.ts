// RISC-60 AC4, the page part, in Chromium: the rule editor (src/routes/(app)/rules/[id]/+page.svelte) sends the old
// component's requests and follows its rules (risc-lab cba2465, features/rules/rule-editor.component.{ts,html}):
// Publish sends severity, description and every threshold at its proposed value; Run backtest sends the saved
// thresholds (current) and the proposed ones with the chosen lookback (90 by default); an empty or out-of-range
// threshold shows "Must be between <min> and <max>." (en-US grouping) and blocks Publish and Run backtest; the
// description is required and at most 400 characters, else its message once touched; Publish and Discard need an
// edit, any edit even one typed back; Discard restores the saved rule and clears the backtest; leaving after an edit
// asks "Discard unsaved changes?", and a lookback change is not an edit; the deltas, the "Current → proposed" chip and
// the slider step are the old ones; a failed backtest toasts "Backtest failed". The page reads RISC-11's real api over
// the in-browser mock back end, signed in as the compliance officer (harness.svelte.ts); spies on api see the
// requests, answer the backtest with set results or make it fail. The placeholder page has no thresholds, so every
// test waits for them and fails with "RISC-60 is not built yet" until the port lands.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page as browser, userEvent } from 'vitest/browser';
import { api, errorMessage, HttpError, mockDb } from '../../lib/core/http/api';
import type { BacktestResult, Rule, RuleParam } from '../../lib/core/models';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { button, fresh, navigateAway, norm, settle, until } from './harness.svelte';

vi.mock('$app/navigation', async () => (await import('./stand-ins.svelte')).navigation);
vi.mock('$app/state', async () => ({ page: (await import('./stand-ins.svelte')).page }));

import Page from '../../routes/(app)/rules/[id]/+page.svelte';

/** The mock back end's rules, live (its state is typed loosely outside src/lib/core, as RISC-48's tests note). */
const backendRules = () => (mockDb.state as unknown as { rules: Rule[] }).rules;

const R001_DESCRIPTION = 'Single cash deposit or withdrawal at or above the CTR reporting threshold.';
const CASH: RuleParam = { key: 'threshold', label: 'Cash threshold', value: 10000, unit: 'USD', min: 1000, max: 100000 };
const RANGE_ERROR = 'Must be between 1,000 and 100,000.';
const DESCRIPTION_ERROR = 'A description of up to 400 characters is required.';

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

async function open(id = 'R001'): Promise<HTMLElement> {
	await fresh(id);
	const c = (await render(Page)).container;
	await until(() => c.querySelector('input[type="number"]') && button(c, /^Publish v\d+$/), 'the thresholds and "Publish" (RISC-60 is not built yet)');
	return c;
}

const number = (c: HTMLElement, key = 'threshold') => {
	const el = c.querySelector<HTMLInputElement>(`input[type="number"]#p-${key}`);
	if (!el) throw new Error(`no number input #p-${key}`);
	return el;
};
const publish = (c: HTMLElement) => button(c, /^Publish v\d+$/)!;
const discard = (c: HTMLElement) => button(c, 'Discard')!;
const runBacktest = (c: HTMLElement) => button(c, 'Run backtest')!;
const lookback = (c: HTMLElement) => c.querySelector<HTMLSelectElement>('select[aria-label="Lookback period"]')!;
const description = (c: HTMLElement) => c.querySelector<HTMLTextAreaElement>('textarea')!;
const text = (c: HTMLElement) => norm(c.textContent);

/** Leaves a field as a person does, so it counts as touched. */
function leave(el: HTMLElement): void {
	el.focus();
	el.blur();
}

/** Types into the threshold as a person does (Playwright fill: the value, then input events). */
async function fill(el: HTMLInputElement | HTMLTextAreaElement, value: string): Promise<void> {
	await userEvent.fill(el, value);
	await settle();
}

/** Backtest answers set by the test: "current" for the saved thresholds, "proposed" for any other. */
function backtests(current: Partial<BacktestResult>, proposed: Partial<BacktestResult>, saved: RuleParam[] = [CASH]) {
	const base: BacktestResult = { ruleId: 'R001', evaluatedTransactions: 0, alerts: 0, customersImpacted: 0, estimatedFalsePositiveRate: 0, sample: [] };
	const post = api.post.bind(api);
	return vi.spyOn(api, 'post').mockImplementation(((url: string, body?: unknown) => {
		if (!url.endsWith('/backtest')) return post(url, body);
		const sent = (body as { params: RuleParam[] }).params;
		return Promise.resolve(JSON.stringify(sent) === JSON.stringify(saved) ? { ...base, ...current } : { ...base, ...proposed });
	}) as typeof api.post);
}

const backtestCalls = (post: ReturnType<typeof vi.spyOn>) => (post.mock.calls as unknown[][]).filter((a) => String(a[0]).endsWith('/backtest')).map((a) => [a[0], a[1]]);

describe('AC4 Publish and Discard need an edit, any edit', () => {
	it('AC4 an untouched rule: Publish v2 and Discard are disabled', async () => {
		const c = await open();
		expect(publish(c).textContent).toContain('Publish v2');
		expect(publish(c).disabled).toBe(true);
		expect(discard(c).disabled).toBe(true);
	});

	it('AC4 an edit typed back to the saved value still enables both', async () => {
		const c = await open();
		await fill(number(c), '20000');
		await fill(number(c), '10000');
		expect(publish(c).disabled).toBe(false);
		expect(discard(c).disabled).toBe(false);
	});

	it('AC4 a severity choice is an edit', async () => {
		const c = await open();
		const high = [...c.querySelectorAll<HTMLLabelElement>('label')].find((l) => norm(l.textContent) === 'High' && l.querySelector('input[type="radio"]'));
		expect(high, 'the "High" severity option').toBeTruthy();
		high!.click();
		await settle();
		expect(publish(c).disabled).toBe(false);
		expect(high!.classList.contains('is-active')).toBe(true);
	});
});

describe('AC4 Publish sends severity, description and every threshold at its proposed value', () => {
	it('AC4 the old body, then the saved rule reloads, "Rule published" is toasted and Publish reads v3', async () => {
		const put = vi.spyOn(api, 'put');
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		await fill(number(c), '12000');
		publish(c).click();
		await until(() => success.mock.calls.length > 0, 'the success toast');
		expect(put.mock.calls.map((a) => [a[0], a[1]])).toEqual([['/api/rules/R001', { severity: 'medium', description: R001_DESCRIPTION, params: [{ ...CASH, value: 12000 }] }]]);
		expect(success.mock.calls).toEqual([['Rule published', 'TM-CASH-01 is now v2']]);
		await until(() => /^Publish v3$/.test(norm(publish(c).textContent)), 'Publish v3');
		expect(publish(c).disabled).toBe(true);
		expect(discard(c).disabled).toBe(true);
		expect(number(c).value).toBe('12000');
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC4 a multi-parameter rule sends all four thresholds, the changed and the unchanged, with the chosen severity', async () => {
		const put = vi.spyOn(api, 'put');
		const c = await open('R002');
		const saved = backendRules().find((r) => r.id === 'R002')!;
		await fill(number(c, 'bandPct'), '25');
		[...c.querySelectorAll<HTMLLabelElement>('label')].find((l) => norm(l.textContent) === 'Critical' && l.querySelector('input[type="radio"]'))!.click();
		await settle();
		publish(c).click();
		await until(() => put.mock.calls.length > 0, 'the save');
		expect(put.mock.calls.map((a) => [a[0], a[1]])).toEqual([
			['/api/rules/R002', { severity: 'critical', description: saved.description, params: saved.params.map((p) => (p.key === 'bandPct' ? { ...p, value: 25 } : p)) }]
		]);
	});
});

describe('AC4 a threshold empty or out of range shows the old message and blocks Publish and Run backtest', () => {
	for (const value of ['500', '100001', '']) {
		it(`AC4 "${value}": "${RANGE_ERROR}", no chip, Publish and Run backtest disabled`, async () => {
			const c = await open();
			await fill(number(c), value);
			expect(text(c)).toContain(RANGE_ERROR);
			expect(text(c)).not.toContain('Current 10,000 → proposed');
			expect(publish(c).disabled).toBe(true);
			expect(runBacktest(c).disabled).toBe(true);
		});
	}

	it('AC4 the message groups the numbers en-US: "Must be between 1,000 and 500,000." for R006\'s minimum inbound', async () => {
		const c = await open('R006');
		await fill(number(c, 'minAmount'), '999');
		expect(text(c)).toContain('Must be between 1,000 and 500,000.');
	});

	it('AC4 the boundaries 1,000 and 100,000 are valid', async () => {
		const c = await open();
		for (const v of ['1000', '100000']) {
			await fill(number(c), v);
			expect(text(c), v).not.toContain(RANGE_ERROR);
			expect(publish(c).disabled, v).toBe(false);
			expect(runBacktest(c).disabled, v).toBe(false);
		}
	});
});

describe('AC4 the description: required, at most 400 characters', () => {
	it('AC4 emptied and left: the old message, Publish disabled, Run backtest still enabled', async () => {
		const c = await open();
		await fill(description(c), '');
		leave(description(c));
		await settle();
		expect(text(c)).toContain(DESCRIPTION_ERROR);
		expect(publish(c).disabled).toBe(true);
		expect(runBacktest(c).disabled).toBe(false);
	});

	it('AC4 401 characters: the old message once left, Publish disabled; 400 characters: no message, Publish enabled', async () => {
		const c = await open();
		await fill(description(c), 'a'.repeat(401));
		leave(description(c));
		await settle();
		expect(text(c)).toContain(DESCRIPTION_ERROR);
		expect(publish(c).disabled).toBe(true);
		await fill(description(c), 'a'.repeat(400));
		leave(description(c));
		await settle();
		expect(text(c)).not.toContain(DESCRIPTION_ERROR);
		expect(publish(c).disabled).toBe(false);
	});
});

describe('AC4 the "Current → proposed" chip and the slider step', () => {
	it('AC4 the chip reads "Current 10,000 → proposed 1,000" for a changed valid threshold, and is gone when unchanged', async () => {
		const c = await open();
		expect(text(c)).not.toContain('Current 10,000 →');
		await fill(number(c), '1000');
		expect(text(c)).toContain('Current 10,000 → proposed 1,000');
		await fill(number(c), '10000');
		expect(text(c)).not.toContain('Current 10,000 →');
	});

	const STEPS: [string, Record<string, string>][] = [
		['R001', { 'Cash threshold': '100' }],
		['R002', { 'Reporting threshold': '100', 'Band below threshold': '1', 'Minimum deposits': '1', Window: '1' }],
		['R009', { 'Max transactions / day': '1', 'Minimum amount': '1' }]
	];
	for (const [id, want] of STEPS) {
		it(`AC4 the range input steps 100 over a span above 1000, else 1 (${id})`, async () => {
			const c = await open(id);
			const steps = Object.fromEntries([...c.querySelectorAll<HTMLInputElement>('input[type="range"]')].map((r) => [r.getAttribute('aria-label'), r.getAttribute('step')]));
			expect(steps).toEqual(want);
		});
	}
});

describe('AC4 Run backtest sends the saved and the proposed thresholds with the chosen lookback', () => {
	it('AC4 by default 90 days: one request with the saved thresholds, one with the proposed', async () => {
		const post = backtests({ alerts: 68 }, { alerts: 111 });
		const c = await open();
		expect(norm(lookback(c).selectedOptions[0]?.textContent)).toBe('Last 90 days');
		expect([...lookback(c).options].map((o) => norm(o.textContent))).toEqual(['Last 30 days', 'Last 60 days', 'Last 90 days', 'Last 180 days']);
		await fill(number(c), '1000');
		runBacktest(c).click();
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		const calls = backtestCalls(post);
		expect(calls).toHaveLength(2);
		expect(calls).toContainEqual(['/api/rules/R001/backtest', { params: [CASH], days: 90 }]);
		expect(calls).toContainEqual(['/api/rules/R001/backtest', { params: [{ ...CASH, value: 1000 }], days: 90 }]);
	});

	it('AC4 "Last 30 days" sends days 30 in both, and choosing it is not an edit', async () => {
		const post = backtests({}, {});
		const c = await open();
		await browser.elementLocator(lookback(c)).selectOptions('Last 30 days');
		await settle();
		expect(publish(c).disabled).toBe(true);
		expect(discard(c).disabled).toBe(true);
		expect(navigateAway().cancelled).toBe(false);
		runBacktest(c).click();
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		expect(backtestCalls(post)).toEqual([
			['/api/rules/R001/backtest', { params: [CASH], days: 30 }],
			['/api/rules/R001/backtest', { params: [CASH], days: 30 }]
		]);
	});

	it('AC4 the comparison shows current, proposed and the old deltas, the evaluated count grouped, and the proposed sample', async () => {
		backtests(
			{ alerts: 68, customersImpacted: 20, estimatedFalsePositiveRate: 40, evaluatedTransactions: 999, sample: [] },
			{
				alerts: 111,
				customersImpacted: 15,
				estimatedFalsePositiveRate: 40,
				evaluatedTransactions: 12345,
				sample: [{ customerId: 'C10001', customerName: 'Sample Person', amount: 15000, count: 3, reason: 'Cash 15,000' }]
			}
		);
		const c = await open();
		await fill(number(c), '1000');
		runBacktest(c).click();
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		const rows = Object.fromEntries([...c.querySelectorAll<HTMLTableRowElement>('table tbody tr')].map((tr) => [norm(tr.cells[0]?.textContent), [...tr.cells].slice(1).map((td) => norm(td.textContent))]));
		expect(rows['Alerts']).toEqual(['68', '111', '+43']);
		expect(rows['Customers']).toEqual(['20', '15', '-5']);
		expect(rows['Est. false positives']).toEqual(['40%', '40%', '±0']);
		const alertsDelta = [...c.querySelectorAll<HTMLTableRowElement>('table tbody tr')].find((tr) => norm(tr.cells[0]?.textContent) === 'Alerts')!.cells[3]!;
		expect(alertsDelta.classList.contains('text-danger')).toBe(true);
		expect(text(c)).toContain('12,345 transactions evaluated.');
		expect(c.querySelector('a[href="/customers/C10001"]'), 'the sample links to the customer').not.toBeNull();
		expect(text(c)).toContain('3 txns');
	});

	it('AC4 fewer proposed alerts mark the delta green; an empty sample shows "No alerts"', async () => {
		backtests({ alerts: 50 }, { alerts: 10, sample: [] });
		const c = await open();
		await fill(number(c), '50000');
		runBacktest(c).click();
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		const alertsDelta = [...c.querySelectorAll<HTMLTableRowElement>('table tbody tr')].find((tr) => norm(tr.cells[0]?.textContent) === 'Alerts')!.cells[3]!;
		expect(norm(alertsDelta.textContent)).toBe('-40');
		expect(alertsDelta.classList.contains('text-success')).toBe(true);
		expect(text(c)).toContain('No alerts');
	});

	it('AC4 a failed backtest toasts "Backtest failed" with the error\'s message', async () => {
		const failure = new HttpError(503, 'Service Unavailable', '/api/rules/R001/backtest', { message: 'Backend down' });
		const c = await open();
		vi.spyOn(api, 'post').mockRejectedValue(failure);
		const error = vi.spyOn(toast, 'error');
		runBacktest(c).click();
		await until(() => error.mock.calls.length > 0, 'the error toast');
		expect(error.mock.calls).toEqual([['Backtest failed', errorMessage(failure)]]);
		await until(() => !runBacktest(c)?.disabled, '"Run backtest" back');
		expect(text(c)).toContain('No backtest yet');
	});
});

describe('AC4 Discard restores the saved rule and clears the backtest', () => {
	it('AC4 after a threshold, a severity and a backtest: the saved values, "No backtest yet", nothing to discard', async () => {
		backtests({ alerts: 68 }, { alerts: 111 });
		const c = await open();
		await fill(number(c), '20000');
		[...c.querySelectorAll<HTMLLabelElement>('label')].find((l) => norm(l.textContent) === 'High' && l.querySelector('input[type="radio"]'))!.click();
		await settle();
		runBacktest(c).click();
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		discard(c).click();
		await settle();
		expect(number(c).value).toBe('10000');
		const active = [...c.querySelectorAll<HTMLLabelElement>('label.is-active')].map((l) => norm(l.textContent));
		expect(active).toContain('Medium');
		expect(active).not.toContain('High');
		expect(text(c)).toContain('No backtest yet');
		expect(text(c)).not.toContain('transactions evaluated.');
		expect(discard(c).disabled).toBe(true);
		expect(publish(c).disabled).toBe(true);
		expect(navigateAway().cancelled).toBe(false);
	});
});

describe('AC4 leaving after an edit asks "Discard unsaved changes?"', () => {
	it('AC4 no edit: leaving is not held', async () => {
		await open();
		expect(navigateAway().cancelled).toBe(false);
		expect(confirm.pending).toBeNull();
	});

	it('AC4 a threshold edit: leaving is held and "Discard unsaved changes?" asked', async () => {
		const c = await open();
		await fill(number(c), '20000');
		expect(navigateAway().cancelled).toBe(true);
		await until(() => confirm.pending, 'the question');
		expect(confirm.pending!.options.title).toBe('Discard unsaved changes?');
	});

	it('AC4 a description edit typed back is still an edit', async () => {
		const c = await open();
		await fill(description(c), 'x');
		await fill(description(c), R001_DESCRIPTION);
		expect(navigateAway().cancelled).toBe(true);
	});
});
