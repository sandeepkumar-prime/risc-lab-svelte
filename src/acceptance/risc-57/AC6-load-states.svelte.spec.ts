// RISC-57 AC6: on both pages a newer load wins over an older one that answers late (the old switchMap, which also
// cancelled the older request), and a failed load shows its message with Try again in place of the table (risc-lab
// cba2465, screening-history.component.ts and watchlist.component.ts). Try again on the history page keeps the
// filters and the page; on the watchlists page it goes back to page 1, as the old set({}) did. The page's GETs are
// settled by hand (harness.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, cells, entry, errorState, isLoading, paged, recordLoads, rows, run, settle, skeletons, text, type, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import History from '../../routes/(app)/screening/history/+page.svelte';
import Watchlists from '../../routes/(app)/screening/watchlists/+page.svelte';
import { HttpError } from '../../lib/core/http/api';
import { page } from './page-url.svelte';

let loads: Load[];

const go = (path: string) => {
	page.url = new URL(`http://localhost${path}`);
};
const outage = (url: string) => new HttpError(503, 'Service Unavailable', url, { message: 'Simulated outage' });

const PAGES = [
	{
		name: 'history',
		component: History,
		path: '/screening/history?decision=pending&page=2&pageSize=10',
		rowsFor: (...ids: string[]) => paged(ids.map((id) => run(id)), 95),
		idOf: (row: Element) => cells(row)[0],
		/** Starts a load for the search `q`, by the URL. */
		search: (_c: HTMLElement, q: string) => go(`/screening/history?q=${q}`),
		pageAfterRetry: '2'
	},
	{
		name: 'watchlists',
		component: Watchlists,
		path: '/screening/watchlists',
		rowsFor: (...ids: string[]) => paged(ids.map((id) => entry(id, { name: id })), 95),
		idOf: (row: Element) => text(row.querySelector('strong')),
		/** Starts a load for the search `q`, by the search box. */
		search: (c: HTMLElement, q: string) => type(c, 'Search watchlist', q),
		pageAfterRetry: '1'
	}
];

beforeEach(() => {
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

for (const p of PAGES) {
	const ids = (c: HTMLElement) => rows(c).map(p.idOf);

	/** The page with its first load sent but not answered. */
	async function start(): Promise<HTMLElement> {
		go(p.path);
		const { container } = await render(p.component);
		await until(() => loads.length === 1, 'the first load (RISC-57 is not built yet)');
		await settle();
		return container;
	}

	describe(`RISC-57 AC6 the ${p.name} page`, () => {
		it(`AC6 ${p.name}: a newer load wins over an older one that answers late, and cancels it`, async () => {
			const c = await start();
			loads[0].resolve(p.rowsFor('X0'));
			await until(() => ids(c)[0] === 'X0', 'the first rows');

			p.search(c, 'a');
			await until(() => loads.length === 2, 'the load for a');
			p.search(c, 'b');
			await until(() => loads.length === 3, 'the load for b');
			expect([loads[1].query['q'], loads[2].query['q']]).toStrictEqual(['a', 'b']);
			expect([loads[1].signal?.aborted, loads[2].signal?.aborted]).toStrictEqual([true, false]);
			loads[2].resolve(p.rowsFor('XB'));
			await until(() => ids(c)[0] === 'XB', 'the rows for b');
			loads[1].resolve(p.rowsFor('XA1', 'XA2'));
			await settle();
			expect(ids(c), 'the late answer is dropped').toStrictEqual(['XB']);
		});

		it(`AC6 ${p.name}: a late failure or cancellation of an older load is dropped, and the newer one stays in progress`, async () => {
			const c = await start();
			loads[0].resolve(p.rowsFor('X0'));
			await until(() => ids(c)[0] === 'X0', 'the first rows');
			p.search(c, 'a');
			await until(() => loads.length === 2, 'the load for a');
			p.search(c, 'b');
			await until(() => loads.length === 3, 'the load for b');
			loads[1].reject(new DOMException('The request was cancelled.', 'AbortError'));
			await settle();
			expect(errorState(c)).toBeNull();
			expect(isLoading(c)).toBe(true);
			expect(ids(c)).toStrictEqual(['X0']);
			loads[2].resolve(p.rowsFor('XB'));
			await until(() => ids(c)[0] === 'XB', 'the rows for b');
			expect(isLoading(c)).toBe(false);
		});

		it(`AC6 ${p.name}: a failed first load shows its message with Try again and no table; Try again loads again`, async () => {
			const c = await start();
			expect(skeletons(c)).toBe(8);
			loads[0].reject(outage(loads[0].path));
			await until(() => !!errorState(c), 'the error');
			expect(text(errorState(c))).toContain('Simulated outage');
			expect(skeletons(c)).toBe(0);
			expect(c.querySelector('table')).toBeNull();
			button(c, 'Try again').click();
			await until(() => loads.length === 2, 'the load by Try again');
			await settle();
			expect(errorState(c), 'the error clears when the load starts').toBeNull();
			expect(loads[1].query).toStrictEqual(loads[0].query);
			loads[1].resolve(p.rowsFor('X1', 'X2'));
			await until(() => rows(c).length === 2, 'the rows');
			expect(ids(c)).toStrictEqual(['X1', 'X2']);
		});

		it(`AC6 ${p.name}: a failed later load hides the table and pagination; Try again asks for page ${p.pageAfterRetry}`, async () => {
			const c = await start();
			loads[0].resolve(p.rowsFor('X0'));
			await until(() => ids(c)[0] === 'X0', 'the first rows');
			if (p.name === 'watchlists') button(c, 'Next page').click();
			else go('/screening/history?decision=pending&page=2&pageSize=20');
			await until(() => loads.length === 2, 'the load for page 2');
			expect(loads[1].query['page']).toBe('2');
			await settle();
			expect(isLoading(c), 'the old rows stay while it loads').toBe(true);
			loads[1].reject(outage(loads[1].path));
			await until(() => !!errorState(c), 'the error');
			expect(c.querySelector('table')).toBeNull();
			expect(c.querySelector('.pagination')).toBeNull();
			button(c, 'Try again').click();
			await until(() => loads.length === 3, 'the load by Try again');
			expect(loads[2].query).toStrictEqual({ ...loads[1].query, page: p.pageAfterRetry });
			loads[2].resolve(p.rowsFor('X3'));
			await until(() => ids(c)[0] === 'X3', 'the rows');
			expect(errorState(c)).toBeNull();
			expect(!!c.querySelector('.pagination')).toBe(true);
		});
	});
}
