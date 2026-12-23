// RISC-60 AC3, the page part, in Chromium: the rule library (src/routes/(app)/rules/+page.svelte) shows the old
// summary cards (figures, hints, tones) and false-positive bar colours for the rules the back end returns, and its
// switch follows the old toggle (risc-lab cba2465, features/rules/rule-list.component.ts lines 13-18, 37 and 87-110):
// enabling sends PUT /api/rules/<id> with { enabled: true } alone, at once; disabling asks "Disable <code>?" first and
// sends nothing on Cancel, the switch going back on; a failed save puts the switch back; the toasts' text. The page
// reads RISC-11's real api over the in-browser mock back end, signed in as the compliance officer (harness.svelte.ts);
// spies on api see the requests and make one fail. The placeholder page has no table, so every test waits for it and
// fails with "RISC-60 is not built yet" until the port lands.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { api, HttpError, mockDb } from '../../lib/core/http/api';
import type { Rule } from '../../lib/core/models';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { css, fresh, norm, settle, until } from './harness.svelte';

vi.mock('$app/navigation', async () => (await import('./stand-ins.svelte')).navigation);
vi.mock('$app/state', async () => ({ page: (await import('./stand-ins.svelte')).page }));

import Page from '../../routes/(app)/rules/+page.svelte';

/** The mock back end's rules, live (its state is typed loosely outside src/lib/core, as RISC-48's tests note). */
const backendRules = () => (mockDb.state as unknown as { rules: Rule[] }).rules;

const REGULATORS = 'Transactions will no longer be monitored for this scenario. Regulators expect documented justification for coverage gaps.';

beforeEach(async () => {
	await fresh();
});
afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

async function open(): Promise<HTMLElement> {
	const c = (await render(Page)).container;
	await until(() => c.querySelectorAll('tbody tr').length > 0 && c.querySelectorAll('.stat-card').length === 4, 'the rule table and its four cards (RISC-60 is not built yet)');
	return c;
}

function card(c: HTMLElement, label: string) {
	const el = [...c.querySelectorAll<HTMLElement>('.stat-card')].find((x) => norm(x.querySelector('.stat-card__label')?.textContent) === label);
	if (!el) throw new Error(`no stat card "${label}"`);
	return {
		value: norm(el.querySelector('.stat-card__value')?.textContent),
		hint: norm(el.querySelector('.stat-card__hint')?.textContent),
		tone: [...el.classList].find((k) => k.startsWith('stat-card--'))?.replace('stat-card--', '')
	};
}

function row(c: HTMLElement, code: string): HTMLTableRowElement {
	const tr = [...c.querySelectorAll<HTMLTableRowElement>('tbody tr')].find((x) => norm(x.querySelector('a')?.textContent).startsWith(`${code} ·`));
	if (!tr) throw new Error(`no row for ${code}`);
	return tr;
}

const toggle = (c: HTMLElement, code: string) => {
	const input = c.querySelector<HTMLInputElement>(`input[type="checkbox"][aria-label="Enable ${code}"]`);
	if (!input) throw new Error(`no switch "Enable ${code}"`);
	return input;
};

/** The old getters over the rules the page shows. */
function oldCards(rules: Rule[]) {
	const active = rules.filter((r) => r.alertsLast30);
	const avg = active.length ? Math.round(active.reduce((s, r) => s + r.falsePositiveRate, 0) / active.length) : 0;
	const noisiest = active.sort((a, b) => b.falsePositiveRate - a.falsePositiveRate)[0];
	return {
		active: { value: `${rules.filter((r) => r.enabled).length} / ${rules.length}`, hint: '', tone: 'blue' },
		alerts: { value: String(rules.reduce((s, r) => s + r.alertsLast30, 0)), hint: '', tone: 'amber' },
		avg: { value: `${avg}%`, hint: 'Closed as false positive', tone: avg > 60 ? 'red' : 'green' },
		noisiest: { value: noisiest?.code ?? '–', hint: noisiest ? `${noisiest.falsePositiveRate}% false positives` : '', tone: 'violet' }
	};
}

function expectCards(c: HTMLElement, rules: Rule[]) {
	const want = oldCards(rules.map((r) => ({ ...r })));
	expect(card(c, 'Active rules')).toEqual(want.active);
	expect(card(c, 'Alerts (30 days)')).toEqual(want.alerts);
	expect(card(c, 'Avg. false-positive rate')).toEqual(want.avg);
	expect(card(c, 'Noisiest rule')).toEqual(want.noisiest);
}

/** Replaces the back end's rules' figures, in list order. */
function figures(list: [alertsLast30: number, falsePositiveRate: number][]) {
	backendRules().forEach((r, i) => {
		const [a, fp] = list[i % list.length]!;
		r.alertsLast30 = a;
		r.falsePositiveRate = fp;
	});
}

describe('AC3 the summary cards: the old figures, hints and tones', () => {
	it('AC3 the seed\'s ten rules', async () => {
		const c = await open();
		expectCards(c, backendRules());
		expect(card(c, 'Active rules').value).toBe('8 / 10');
	});

	it('AC3 an average above 60 is red; the noisiest is the first of a tie, in list order', async () => {
		figures([[3, 40], [5, 85], [1, 85], [2, 70], [0, 99]]);
		const c = await open();
		expectCards(c, backendRules());
		expect(card(c, 'Avg. false-positive rate').tone).toBe('red');
		expect(card(c, 'Noisiest rule').value).toBe(backendRules()[1]!.code);
		expect(card(c, 'Noisiest rule').hint).toBe('85% false positives');
	});

	it('AC3 an average of exactly 60 is green', async () => {
		figures([[1, 50], [1, 70]]);
		const c = await open();
		expectCards(c, backendRules());
		expect(card(c, 'Avg. false-positive rate')).toEqual({ value: '60%', hint: 'Closed as false positive', tone: 'green' });
	});

	it('AC3 no rule with alerts: average 0% green, noisiest "–" with no hint', async () => {
		figures([[0, 90]]);
		const c = await open();
		expect(card(c, 'Alerts (30 days)').value).toBe('0');
		expect(card(c, 'Avg. false-positive rate')).toEqual({ value: '0%', hint: 'Closed as false positive', tone: 'green' });
		expect(card(c, 'Noisiest rule')).toEqual({ value: '–', hint: '', tone: 'violet' });
	});
});

describe('AC3 the false-positive bar: the old colours', () => {
	it('AC3 red above 70, amber above 45, else green, each row at its rate', async () => {
		const rates = [0, 45, 46, 70, 71, 100, 10, 60, 72, 44];
		figures(rates.map((fp) => [5, fp] as [number, number]));
		const c = await open();
		for (const r of backendRules()) {
			const fill = row(c, r.code).querySelector<HTMLElement>('.bar-list__fill');
			expect(fill, `${r.code}: the bar`).not.toBeNull();
			const want = r.falsePositiveRate > 70 ? '#ef4444' : r.falsePositiveRate > 45 ? '#f59e0b' : '#10b981';
			expect(fill!.style.backgroundColor || fill!.style.background, `${r.code} at ${r.falsePositiveRate}%`).toBe(css(want));
			expect(norm(row(c, r.code).textContent)).toContain(`${r.falsePositiveRate}%`);
		}
	});
});

describe('AC3 the switch: the old toggle', () => {
	it('AC3 enabling sends PUT /api/rules/<id> with { enabled: true } alone, at once, and toasts the old text', async () => {
		const put = vi.spyOn(api, 'put');
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		const input = toggle(c, 'TM-VEL-02');
		expect(input.checked).toBe(false);
		input.click();
		await until(() => success.mock.calls.length > 0, 'the success toast');
		expect(confirm.pending).toBeNull();
		expect(put.mock.calls.map((a) => [a[0], a[1]])).toEqual([['/api/rules/R009', { enabled: true }]]);
		expect(success.mock.calls).toEqual([['Rule enabled', 'TM-VEL-02 saved as v2']]);
		await until(() => card(c, 'Active rules').value === '9 / 10', 'the Active rules card to read 9 / 10');
		expect(toggle(c, 'TM-VEL-02').checked).toBe(true);
	});

	it('AC3 disabling asks "Disable <code>?" with the old options first, and Cancel sends nothing and puts the switch back on', async () => {
		const put = vi.spyOn(api, 'put');
		const c = await open();
		const input = toggle(c, 'TM-CASH-01');
		expect(input.checked).toBe(true);
		input.click();
		await until(() => confirm.pending, 'the question');
		expect(confirm.pending!.options).toEqual({ title: 'Disable TM-CASH-01?', message: REGULATORS, confirmLabel: 'Disable rule', danger: true });
		expect(put).not.toHaveBeenCalled();
		confirm.resolve(false);
		await settle();
		expect(put).not.toHaveBeenCalled();
		expect(toggle(c, 'TM-CASH-01').checked).toBe(true);
		expect(card(c, 'Active rules').value).toBe('8 / 10');
	});

	it('AC3 disabling, once confirmed, sends { enabled: false } alone and toasts "Rule disabled"', async () => {
		const put = vi.spyOn(api, 'put');
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		toggle(c, 'TM-CASH-01').click();
		await until(() => confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => success.mock.calls.length > 0, 'the success toast');
		expect(put.mock.calls.map((a) => [a[0], a[1]])).toEqual([['/api/rules/R001', { enabled: false }]]);
		expect(success.mock.calls).toEqual([['Rule disabled', 'TM-CASH-01 saved as v2']]);
		await until(() => card(c, 'Active rules').value === '7 / 10', 'the Active rules card to read 7 / 10');
		expect(toggle(c, 'TM-CASH-01').checked).toBe(false);
	});

	it('AC3 a failed enable puts the switch back off, with no success toast', async () => {
		const failure = new HttpError(503, 'Service Unavailable', '/api/rules/R009', { message: 'down' });
		const put = vi.spyOn(api, 'put').mockRejectedValue(failure);
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		toggle(c, 'TM-VEL-02').click();
		await until(() => put.mock.calls.length > 0, 'the save');
		await until(() => !toggle(c, 'TM-VEL-02').checked && !toggle(c, 'TM-VEL-02').disabled, 'the switch to go back off');
		await settle();
		expect(toggle(c, 'TM-VEL-02').checked).toBe(false);
		expect(success).not.toHaveBeenCalled();
		expect(card(c, 'Active rules').value).toBe('8 / 10');
	});

	it('AC3 a failed disable, once confirmed, puts the switch back on', async () => {
		const put = vi.spyOn(api, 'put').mockRejectedValue(new HttpError(503, 'Service Unavailable', '/api/rules/R001', { message: 'down' }));
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		toggle(c, 'TM-CASH-01').click();
		await until(() => confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => put.mock.calls.length > 0, 'the save');
		await until(() => toggle(c, 'TM-CASH-01').checked && !toggle(c, 'TM-CASH-01').disabled, 'the switch to go back on');
		await settle();
		expect(toggle(c, 'TM-CASH-01').checked).toBe(true);
		expect(success).not.toHaveBeenCalled();
	});
});
