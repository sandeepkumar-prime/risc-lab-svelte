// RISC-51, after review (800e4ad): the case list page's own behaviour beyond the old e2e specs and the AC3/AC4 rules,
// in Chromium. The case service is a stub whose answers the test settles by hand, so the order of answers is chosen
// here: a newer load cancels the older one and a late older answer or failure never shows (the old combineLatest +
// switchMap), the app-wide request count does not start a load, Retry clears the error, a reload marks the table
// as loading, two filter changes made before the first navigation lands build on each other, and the search box's
// own "search" event searches.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick } from 'svelte';
import type { Case, ListQuery, Paged } from '../../../lib/core/models';
import { page } from './page-state.svelte';

type Call = {
	query: ListQuery;
	signal?: AbortSignal;
	resolve: (v: Paged<Case>) => void;
	reject: (e: unknown) => void;
};
type Nav = { url: string; land: () => void };

const calls = vi.hoisted(() => [] as Call[]);
const navs = vi.hoisted(() => [] as Nav[]);

vi.mock('$app/navigation', () => ({
	goto: (url: string) =>
		new Promise<void>((resolve) => {
			navs.push({ url, land: resolve });
		})
}));
vi.mock('$app/state', async () => await import('./page-state.svelte'));
// The stub counts its request in flight on the app's loading counter, as the request layer (api.ts) does: the
// counter is $state, read and written as a request starts and written again as it ends.
vi.mock('../../../lib/core/services/cases', async () => {
	const { loading } = await import('../../../lib/core/services/loading.svelte');
	return {
		cases: {
			list: (query: ListQuery, signal?: AbortSignal) => {
				loading.start();
				return new Promise<Paged<Case>>((resolve, reject) => {
					calls.push({ query, signal, resolve, reject });
				}).finally(() => loading.stop());
			}
		}
	};
});
vi.mock('../../../lib/core/reference', async (importOriginal) => ({
	...(await importOriginal<object>()),
	referenceData: { users: () => Promise.resolve([]) }
}));

import Page from './+page.svelte';

function kase(id: string): Case {
	return {
		id,
		title: `Title of ${id}`,
		customerId: 'C1',
		customerName: `Customer of ${id}`,
		type: 'aml',
		priority: 'high',
		status: 'investigating',
		assigneeName: '',
		totalAmount: 1000,
		updatedAt: '2026-12-01T00:00:00.000Z',
		dueAt: '2099-01-01T00:00:00.000Z'
	} as unknown as Case;
}

function paged(...ids: string[]): Paged<Case> {
	return { items: ids.map(kase), total: ids.length, page: 1, pageSize: 20 };
}

async function settle(): Promise<void> {
	await tick();
	await new Promise((r) => setTimeout(r, 0));
	await tick();
}

const ids = (container: HTMLElement) => [...container.querySelectorAll('tbody a.link-strong')].map((a) => a.textContent ?? '');
const alert = (container: HTMLElement) => container.querySelector('[role="alert"]');

/** A shallow navigation landing: SvelteKit sets page.state, then goto's promise resolves. */
async function land(nav: Nav): Promise<void> {
	page.state = { caseSearch: new URL(nav.url, 'http://localhost').search };
	flushSync();
	nav.land();
	await settle();
}

async function select(container: HTMLElement, name: string, value: string): Promise<void> {
	const el = container.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
	el.value = value;
	el.dispatchEvent(new Event('change', { bubbles: true }));
	await settle();
}

describe('case list page', () => {
	beforeEach(() => {
		calls.length = 0;
		navs.length = 0;
		page.url = new URL('http://localhost/cases');
		page.state = {};
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('a change of filters cancels the older load, so its answer, arriving after the newer one, never shows', async () => {
		const { container } = await render(Page);
		await settle();
		expect(calls).toHaveLength(1);
		const older = calls[0];
		expect(older.signal?.aborted).toBe(false);

		page.state = { caseSearch: '?type=fraud' };
		flushSync();
		await settle();
		expect(calls).toHaveLength(2);
		const newer = calls[1];
		expect(newer.query['type']).toBe('fraud');
		expect(older.signal?.aborted).toBe(true);
		expect(newer.signal?.aborted).toBe(false);

		newer.resolve(paged('CS-NEW'));
		await settle();
		older.resolve(paged('CS-OLD'));
		await settle();
		expect(ids(container)).toEqual(['CS-NEW']);
	});

	it('an older answer arriving while the newer load is still out never shows', async () => {
		const { container } = await render(Page);
		await settle();
		calls[0].resolve(paged('CS-FIRST'));
		await settle();
		expect(ids(container)).toEqual(['CS-FIRST']);

		page.state = { caseSearch: '?priority=low' };
		flushSync();
		await settle();
		const older = calls[1];
		page.state = { caseSearch: '?priority=critical' };
		flushSync();
		await settle();
		expect(calls).toHaveLength(3);
		older.resolve(paged('CS-OLD'));
		await settle();
		expect(ids(container)).toEqual(['CS-FIRST']);
		calls[2].resolve(paged('CS-NEW'));
		await settle();
		expect(ids(container)).toEqual(['CS-NEW']);
	});

	it('the cancelled load ending as an error, after the newer answer, shows no error', async () => {
		const { container } = await render(Page);
		await settle();
		const older = calls[0];
		page.state = { caseSearch: '?q=newer' };
		flushSync();
		await settle();
		calls[1].resolve(paged('CS-NEW'));
		await settle();
		older.reject(new DOMException('aborted', 'AbortError'));
		await settle();
		expect(alert(container)).toBeNull();
		expect(ids(container)).toEqual(['CS-NEW']);
	});

	it('a load starts once per change: the app-wide request count rising and falling does not load the list again', async () => {
		const { container } = await render(Page);
		await settle();
		expect(calls).toHaveLength(1);
		calls[0].resolve(paged('CS-FIRST'));
		await settle();
		expect(calls).toHaveLength(1);
		expect(ids(container)).toEqual(['CS-FIRST']);

		page.state = { caseSearch: '?type=kyc' };
		flushSync();
		await settle();
		expect(calls).toHaveLength(2);
		calls[1].resolve(paged('CS-KYC'));
		await settle();
		expect(calls).toHaveLength(2);
		expect(ids(container)).toEqual(['CS-KYC']);
	});

	it('a failed load shows the error and hides the table; Try again loads the same filters and clears it', async () => {
		const { container } = await render(Page);
		await settle();
		calls[0].reject(new Error('The back end is down'));
		await settle();
		expect(alert(container)?.textContent).toContain('The back end is down');
		expect(container.querySelector('table')).toBeNull();

		[...container.querySelectorAll('button')].find((b) => b.textContent?.includes('Try again'))!.click();
		await settle();
		expect(calls).toHaveLength(2);
		expect(calls[1].query).toEqual(calls[0].query);
		expect(alert(container)).toBeNull();
		calls[1].resolve(paged('CS-AGAIN'));
		await settle();
		expect(ids(container)).toEqual(['CS-AGAIN']);
	});

	it('while a newer load is out the table stays, marked as loading, and the mark goes when it ends', async () => {
		const { container } = await render(Page);
		await settle();
		calls[0].resolve(paged('CS-FIRST'));
		await settle();
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(false);

		page.state = { caseSearch: '?priority=low' };
		flushSync();
		await settle();
		expect(ids(container)).toEqual(['CS-FIRST']);
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(true);
		calls[1].resolve(paged('CS-LOW'));
		await settle();
		expect(container.querySelector('.table-wrap')?.classList.contains('is-loading')).toBe(false);
	});

	it('a second filter change made before the first navigation lands builds on the first', async () => {
		const { container } = await render(Page);
		await settle();
		await select(container, 'type', 'aml');
		await select(container, 'priority', 'high');
		expect(navs.map((n) => n.url)).toEqual(['/cases?type=aml', '/cases?priority=high&type=aml']);
	});

	it('the first navigation landing while the second is out does not drop the second from the next change', async () => {
		const { container } = await render(Page);
		await settle();
		await select(container, 'type', 'aml');
		await select(container, 'priority', 'high');
		await land(navs[0]);
		await select(container, 'assignee', 'unassigned');
		expect(navs[2].url).toBe('/cases?priority=high&type=aml&assignee=unassigned');
	});

	it('once the navigation has landed, a change builds on the address shown, even after the person goes back', async () => {
		const { container } = await render(Page);
		await settle();
		await select(container, 'type', 'aml');
		await land(navs[0]);
		// Back: the address shown is the first one again.
		page.state = { caseSearch: '' };
		flushSync();
		await settle();
		await select(container, 'priority', 'high');
		expect(navs[1].url).toBe('/cases?priority=high');
	});

	it('the search box\'s own "search" event (its clear button, or Enter) searches for what it holds', async () => {
		const { container } = await render(Page);
		await settle();
		const box = container.querySelector<HTMLInputElement>('input[type="search"]')!;
		box.value = 'CS-02051';
		box.dispatchEvent(new Event('search'));
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?q=CS-02051']);
	});
});
