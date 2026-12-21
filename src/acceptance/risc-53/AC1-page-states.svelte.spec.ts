// RISC-53 AC1, added in Build after the blind reviewer's send-back of 2026-12-21 (findings 1 to 3): the page's
// states as the old component drove them (risc-lab cba2465, transaction-explorer.component.ts lines 60-82 and
// 138-157, .html lines 2, 67-75), which the nine e2e specs never reach:
// - a failed load shows the error state (errorMessage of the failure) and no table; Try again loads once more and
//   clears the error at the start of that load (the old refresh$ and tap);
// - an answer a newer load has overtaken is dropped, success or failure (the old switchMap);
// - the Skeleton only on the first load, then the table kept with is-loading while a later load runs;
// - Export CSV reads "Exporting…" and is disabled while its request runs; on success it reads Export CSV again and
//   toasts "Export ready"; on failure it only reads Export CSV again, with no toast.
// Every request of the page goes to a stub of the customer service whose answers the test settles by hand.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import type { Transaction } from '../../lib/core/models';

interface Call {
	query: Record<string, unknown>;
	resolve: (value: unknown) => void;
	reject: (err: unknown) => void;
}

const calls = vi.hoisted(() => [] as Call[]);

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('../../lib/core/services/customer', () => ({
	customers: {
		transactions: (query: Record<string, unknown>) =>
			new Promise((resolve, reject) => {
				calls.push({ query, resolve, reject });
			})
	}
}));

import Page from '../../routes/(app)/transactions/+page.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { page } from './page-url.svelte';

const tx = (id: string): Transaction => ({
	id,
	customerId: 'C0001',
	customerName: 'Test Customer',
	accountId: 'A0001',
	date: '2026-12-01T10:00:00.000Z',
	amount: 1000,
	currency: 'USD',
	direction: 'out',
	channel: 'wire',
	counterparty: `Counterparty ${id}`,
	counterpartyCountry: 'DE',
	description: 'test',
	flagged: false
});

const answer = (...ids: string[]) => ({
	items: ids.map(tx),
	total: ids.length,
	page: 1,
	pageSize: 25,
	totals: { inflow: 0, outflow: 1000 * ids.length, flagged: 0 }
});

async function settle(): Promise<void> {
	for (let i = 0; i < 5; i++) {
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
}

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

const rowIds = (root: HTMLElement) => Array.from(root.querySelectorAll('tbody tr td.mono')).map((td) => td.textContent?.trim());
const errorState = (root: HTMLElement) => root.querySelector('[role="alert"]');
const skeletons = (root: HTMLElement) => root.querySelectorAll('app-skeleton .skeleton').length;
const button = (root: HTMLElement, text: RegExp) => {
	const b = Array.from(root.querySelectorAll('button')).find((el) => text.test(el.textContent ?? ''));
	if (!b) throw new Error(`no button ${text}`);
	return b as HTMLButtonElement;
};
const go = (search: string) => {
	page.url = new URL(`http://localhost/transactions${search}`);
};

beforeEach(() => {
	calls.length = 0;
	go('');
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-53 AC1 page states', () => {
	it('AC1 a failed load shows the error state with its message and no table; Try again loads again and shows the rows', async () => {
		const { container } = await render(Page);
		await until(() => calls.length === 1, 'the first load');
		calls[0].reject(new Error('Backend down'));
		await until(() => errorState(container) !== null, 'the error state');
		expect(errorState(container)?.textContent).toContain('Could not load data');
		expect(errorState(container)?.textContent).toContain('Backend down');
		expect(container.querySelector('table')).toBeNull();

		button(container, /Try again/).click();
		await until(() => calls.length === 2, 'the retry load');
		await settle();
		expect(errorState(container), 'the error clears when the retry starts').toBeNull();
		calls[1].resolve(answer('T1', 'T2'));
		await until(() => rowIds(container).length === 2, 'the rows after retry');
		expect(rowIds(container)).toEqual(['T1', 'T2']);
		expect(errorState(container)).toBeNull();
	});

	it('AC1 an answer a newer load has overtaken is dropped, whether it succeeds or fails', async () => {
		const { container } = await render(Page);
		await until(() => calls.length === 1, 'the first load');
		calls[0].resolve(answer('T0'));
		await until(() => rowIds(container).length === 1, 'the first rows');

		go('?q=a');
		await until(() => calls.length === 2, 'the load for q=a');
		go('?q=b');
		await until(() => calls.length === 3, 'the load for q=b');
		expect(calls[1].query['q']).toBe('a');
		expect(calls[2].query['q']).toBe('b');

		calls[2].resolve(answer('TB'));
		await until(() => rowIds(container)[0] === 'TB', 'the rows for q=b');
		calls[1].resolve(answer('TA1', 'TA2'));
		await settle();
		expect(rowIds(container), 'the overtaken success is dropped').toEqual(['TB']);

		go('?q=c');
		await until(() => calls.length === 4, 'the load for q=c');
		go('?q=d');
		await until(() => calls.length === 5, 'the load for q=d');
		calls[4].resolve(answer('TD'));
		await until(() => rowIds(container)[0] === 'TD', 'the rows for q=d');
		calls[3].reject(new Error('Late failure'));
		await settle();
		expect(errorState(container), 'the overtaken failure is dropped').toBeNull();
		expect(rowIds(container)).toEqual(['TD']);
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(false);
	});

	it('AC1 the first load shows a ten-row skeleton; a later load keeps the table, marked is-loading, with no skeleton', async () => {
		const { container } = await render(Page);
		await until(() => calls.length === 1, 'the first load');
		await settle();
		expect(skeletons(container)).toBe(10);
		expect(container.querySelector('table')).toBeNull();

		calls[0].resolve(answer('T1'));
		await until(() => rowIds(container).length === 1, 'the first rows');
		expect(skeletons(container)).toBe(0);
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(false);

		go('?q=x');
		await until(() => calls.length === 2, 'the second load');
		await settle();
		expect(skeletons(container)).toBe(0);
		expect(rowIds(container)).toEqual(['T1']);
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(true);

		calls[1].resolve(answer('T2'));
		await until(() => rowIds(container)[0] === 'T2', 'the second rows');
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(false);
	});

	it('AC1 Export CSV reads "Exporting…" and is disabled while it runs, then reads Export CSV again and toasts', async () => {
		const success = vi.spyOn(toast, 'success').mockImplementation(() => {});
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		const { container } = await render(Page);
		await until(() => calls.length === 1, 'the first load');
		calls[0].resolve(answer('T1', 'T2'));
		await until(() => rowIds(container).length === 2, 'the rows');
		const exportButton = button(container, /Export CSV/);
		expect(exportButton.disabled).toBe(false);

		exportButton.click();
		await until(() => calls.length === 2, 'the export request');
		expect(calls[1].query['pageSize']).toBe(200);
		await settle();
		expect(exportButton.textContent?.trim()).toBe('Exporting…');
		expect(exportButton.disabled).toBe(true);

		calls[1].resolve(answer('T1', 'T2'));
		await until(() => exportButton.textContent?.trim() === 'Export CSV', 'Export CSV again');
		expect(exportButton.disabled).toBe(false);
		expect(success).toHaveBeenCalledTimes(1);
		expect(success.mock.calls[0][0]).toBe('Export ready');
	});

	it('AC1 a failed export reads Export CSV again, enabled, with no toast', async () => {
		const success = vi.spyOn(toast, 'success').mockImplementation(() => {});
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		const { container } = await render(Page);
		await until(() => calls.length === 1, 'the first load');
		calls[0].resolve(answer('T1'));
		await until(() => rowIds(container).length === 1, 'the rows');
		const exportButton = button(container, /Export CSV/);

		exportButton.click();
		await until(() => calls.length === 2, 'the export request');
		await settle();
		expect(exportButton.disabled).toBe(true);
		calls[1].reject(new Error('Export failed'));
		await until(() => exportButton.textContent?.trim() === 'Export CSV', 'Export CSV again');
		expect(exportButton.disabled).toBe(false);
		expect(success).not.toHaveBeenCalled();
		expect(click).not.toHaveBeenCalled();
		expect(errorState(container), 'a failed export does not show the list error').toBeNull();
	});
});
