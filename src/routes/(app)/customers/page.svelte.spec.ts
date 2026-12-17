// RISC-29, after review: the customer list page's own behaviour beyond the old e2e specs, in Chromium.
// The customer service is a stub whose answers the test settles by hand, so the order of answers is chosen
// here: the red next-review date, the error state and its Retry, and a newer load cancelling an older one
// (the old switchMap), so a late older answer never shows.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick } from 'svelte';
import type { Customer, ListQuery, Paged } from '../../../lib/core/models';
import { page } from './page-state.svelte';

type Call = {
	query: ListQuery;
	signal?: AbortSignal;
	resolve: (v: Paged<Customer>) => void;
	reject: (e: unknown) => void;
};

const calls = vi.hoisted(() => [] as Call[]);

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-state.svelte'));
vi.mock('../../../lib/core/services/customer', () => ({
	customers: {
		list: (query: ListQuery, signal?: AbortSignal) =>
			new Promise<Paged<Customer>>((resolve, reject) => {
				calls.push({ query, signal, resolve, reject });
			})
	}
}));

import Page from './+page.svelte';

const DAY = 86_400_000;

function customer(id: string, name: string, nextReviewInDays: number): Customer {
	return {
		id,
		name,
		type: 'individual',
		segment: 'retail',
		country: 'GB',
		industry: 'Retail',
		email: `${id}@example.com`,
		phone: '',
		address: '',
		onboardedAt: '2024-01-01T00:00:00.000Z',
		nextReviewAt: new Date(Date.now() + nextReviewInDays * DAY).toISOString(),
		riskScore: 40,
		riskLevel: 'medium',
		riskFactors: [],
		kycStatus: 'verified',
		pep: false,
		sanctionsHit: false,
		adverseMedia: false,
		expectedMonthlyVolume: 0,
		accounts: [],
		documents: [],
		relationshipManager: 'RM'
	};
}

function paged(items: Customer[]): Paged<Customer> {
	return { items, total: items.length, page: 1, pageSize: 20 };
}

async function settle(): Promise<void> {
	await tick();
	await new Promise((r) => setTimeout(r, 0));
	await tick();
}

function names(container: HTMLElement): string[] {
	return [...container.querySelectorAll('tbody a.link-strong')].map((a) => a.textContent ?? '');
}

function reviewCell(container: HTMLElement, name: string): HTMLTableCellElement {
	const row = [...container.querySelectorAll('tbody tr')].find((r) => r.textContent?.includes(name));
	if (!row) throw new Error(`no row for ${name}`);
	return row.querySelectorAll('td')[6] as HTMLTableCellElement;
}

function button(container: HTMLElement, text: string): HTMLButtonElement | undefined {
	return [...container.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
}

describe('customer list page', () => {
	beforeEach(() => {
		calls.length = 0;
		page.url = new URL('http://localhost/customers');
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('shows the next review in red only when it is under 30 days away or past', async () => {
		const { container } = await render(Page);
		await settle();
		expect(calls).toHaveLength(1);
		calls[0].resolve(
			paged([
				customer('C1', 'Past Due', -3),
				customer('C2', 'Soon Due', 10),
				customer('C3', 'Two Months', 60),
				customer('C4', 'Next Year', 400)
			])
		);
		await settle();
		expect(reviewCell(container, 'Past Due').classList.contains('text-danger')).toBe(true);
		expect(reviewCell(container, 'Soon Due').classList.contains('text-danger')).toBe(true);
		expect(reviewCell(container, 'Two Months').classList.contains('text-danger')).toBe(false);
		expect(reviewCell(container, 'Next Year').classList.contains('text-danger')).toBe(false);
	});

	it('shows the error state with the message, hides the table, and Retry loads again', async () => {
		const { container } = await render(Page);
		await settle();
		calls[0].resolve(paged([customer('C1', 'First Load', 100)]));
		await settle();
		expect(names(container)).toEqual(['First Load']);

		page.url = new URL('http://localhost/customers?q=down');
		flushSync();
		await settle();
		expect(calls).toHaveLength(2);
		calls[1].reject(new Error('The back end is down'));
		await settle();
		expect(container.querySelector('[role="alert"]')?.textContent).toContain('The back end is down');
		expect(container.querySelector('table')).toBeNull();

		button(container, 'Try again')!.click();
		await settle();
		expect(calls).toHaveLength(3);
		expect(calls[2].query.q).toBe('down');
		expect(container.querySelector('[role="alert"]')).toBeNull();
		calls[2].resolve(paged([customer('C9', 'After Retry', 100)]));
		await settle();
		expect(container.querySelector('[role="alert"]')).toBeNull();
		expect(names(container)).toEqual(['After Retry']);
	});

	it('cancels the older load when the query changes, so an answer already on its way never shows', async () => {
		const { container } = await render(Page);
		await settle();
		const older = calls[0];
		page.url = new URL('http://localhost/customers?q=newer');
		flushSync();
		await settle();
		const newer = calls[1];
		expect(older.signal?.aborted).toBe(true);

		newer.resolve(paged([customer('C2', 'Newer Answer', 100)]));
		await settle();
		older.resolve(paged([customer('C1', 'Older Answer', 100)]));
		await settle();
		expect(names(container)).toEqual(['Newer Answer']);
	});

	it('cancels the older load when the query changes, and its abort shows no error', async () => {
		const { container } = await render(Page);
		await settle();
		const older = calls[0];
		expect(older.signal?.aborted).toBe(false);

		page.url = new URL('http://localhost/customers?q=newer');
		flushSync();
		await settle();
		expect(calls).toHaveLength(2);
		const newer = calls[1];
		expect(newer.query.q).toBe('newer');
		expect(older.signal?.aborted).toBe(true);
		expect(newer.signal?.aborted).toBe(false);

		newer.resolve(paged([customer('C2', 'Newer Answer', 100)]));
		await settle();
		expect(names(container)).toEqual(['Newer Answer']);

		// The older request ends after the newer: as an error (the abort's own rejection) it shows nothing.
		older.reject(new DOMException('aborted', 'AbortError'));
		await settle();
		expect(container.querySelector('[role="alert"]')).toBeNull();
		expect(names(container)).toEqual(['Newer Answer']);
	});
});
