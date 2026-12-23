// RISC-60 AC4, the rule editor against the old one, in Chromium (added in Build after Verify's send-back: the
// pipeline could not see these two differences). The old RuleEditorComponent (risc-lab cba2465,
// features/rules/rule-editor.component.{ts,html}):
//   1. a threshold's footer with no message and no chip is empty, so the stylesheet's `.param__foot:empty
//      { display: none; }` hides it and the grid's 8px gap goes with it;
//   2. the backtest's two requests run in a forkJoin: when one fails the other is dropped (unsubscribed, its
//      timer in the fake back end cleared), so with both failing the user sees one "Action failed" and one
//      "Backtest failed", not two of the first.
// The page reads RISC-11's real api over the in-browser mock back end (harness.svelte.ts).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { mockDb } from '../../lib/core/http/api';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { button, fresh, norm, settle, until } from './harness.svelte';

vi.mock('$app/navigation', async () => (await import('./stand-ins.svelte')).navigation);
vi.mock('$app/state', async () => ({ page: (await import('./stand-ins.svelte')).page }));

import Page from '../../routes/(app)/rules/[id]/+page.svelte';

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

const runBacktest = (c: HTMLElement) => button(c, /^(Run backtest|Running…)$/)!;
const feet = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.param__foot')];

async function open(id = 'R001'): Promise<HTMLElement> {
	await fresh(id);
	const c = (await render(Page)).container;
	await until(() => c.querySelector('input[type="number"]') && runBacktest(c), 'the rule editor');
	return c;
}

describe('AC4 a threshold with no message and no chip has an empty footer, as the old editor', () => {
	for (const id of ['R001', 'R002']) {
		it(`AC4 ${id}: every threshold footer matches :empty before any edit`, async () => {
			const c = await open(id);
			expect(feet(c).length).toBeGreaterThan(0);
			expect(feet(c).map((f) => f.matches(':empty'))).toEqual(feet(c).map(() => true));
		});
	}

	it('AC4 the footer holds the chip while edited, and is empty again once the edit is undone', async () => {
		const c = await open('R001');
		const input = c.querySelector<HTMLInputElement>('input[type="number"]#p-threshold')!;
		await userEvent.fill(input, '20000');
		await settle();
		expect(feet(c)[0]!.matches(':empty')).toBe(false);
		await userEvent.fill(input, '10000');
		await settle();
		expect(feet(c)[0]!.matches(':empty')).toBe(true);
	});

	it('AC4 the footer holds the range message while out of range, and is empty again once fixed', async () => {
		const c = await open('R001');
		const input = c.querySelector<HTMLInputElement>('input[type="number"]#p-threshold')!;
		await userEvent.fill(input, '5');
		await settle();
		expect(feet(c)[0]!.matches(':empty')).toBe(false);
		await userEvent.fill(input, '10000');
		await settle();
		expect(feet(c)[0]!.matches(':empty')).toBe(true);
	});
});

describe('AC4 when one backtest request fails the other is dropped, as the old forkJoin', () => {
	it('AC4 both requests failing: one "Action failed" and one "Backtest failed"', async () => {
		const c = await open('R001');
		const errors = vi.spyOn(toast, 'error');
		mockDb.settings = { minLatency: 30, maxLatency: 30, failureRate: 1, persist: false };
		runBacktest(c).click();
		await until(() => errors.mock.calls.some(([title]) => title === 'Backtest failed'), 'the backtest failure');
		await new Promise((r) => setTimeout(r, 150));
		await settle();
		expect(errors.mock.calls.map(([title]) => title)).toEqual(['Action failed', 'Backtest failed']);
		expect(norm(runBacktest(c).textContent)).toBe('Run backtest');
	});
});
