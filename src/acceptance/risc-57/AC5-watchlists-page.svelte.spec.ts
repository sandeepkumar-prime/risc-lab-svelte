// RISC-57 AC5: the watchlists page behaves as the old one (risc-lab cba2465,
// features/screening/watchlist.component.ts): local state, never in the URL; every load, the first included, 200 ms
// after the last change; five source cards that each switch one source on and off. The page's GETs are settled by
// hand (harness.ts). The 200 ms are measured on a fake clock, so a slow machine cannot change the outcome.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, cells, choose, entry, field, paged, recordLoads, rows, settle, skeletons, text, type, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/watchlists/+page.svelte';
import { goto, page } from './page-url.svelte';

const PATH = '/api/watchlist';
const FIRST = { sort: 'name', dir: 'asc', page: '1', pageSize: '20' };
const URL_AT_OPEN = 'http://localhost/screening/watchlists';
let loads: Load[];

const card = (root: ParentNode, source: string) => {
	const b = Array.from(root.querySelectorAll<HTMLButtonElement>('button.source-card')).find((x) => text(x).startsWith(source));
	if (!b) throw new Error(`no source card "${source}"`);
	return b;
};
const active = (root: ParentNode) =>
	Array.from(root.querySelectorAll('button.source-card.is-active')).map((x) => text(x.querySelector('.chip')));
const count = (root: ParentNode) => text(Array.from(root.querySelectorAll('.toolbar .chip')).find((x) => text(x).endsWith('entries')));

/** The page with its first load answered. */
async function open(items = [entry('WL0001'), entry('WL0002')], total = 180): Promise<HTMLElement> {
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load (RISC-57 is not built yet)');
	loads[0].resolve(paged(items, total));
	await settle();
	return container;
}

/** Answers the nth load, once it is sent. */
async function answer(n: number, what: string): Promise<Record<string, string>> {
	await until(() => loads.length === n, `the load for ${what}`);
	loads[n - 1].resolve(paged([entry('WL0001'), entry('WL0002')], 180));
	await settle();
	return loads[n - 1].query;
}

beforeEach(() => {
	goto.mockClear();
	page.url = new URL(URL_AT_OPEN);
	loads = recordLoads();
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('RISC-57 AC5 the watchlists page', () => {
	it('AC5 on open it asks for the first 20 entries by name, and the count shows … until they come', async () => {
		const { container: c } = await render(Page);
		await settle();
		expect(count(c)).toBe('… entries');
		expect(skeletons(c)).toBe(8);
		await until(() => loads.length === 1, 'the first load');
		expect([loads[0].path, loads[0].query]).toStrictEqual([PATH, FIRST]);
		expect(count(c)).toBe('… entries');
		loads[0].resolve(paged([entry('WL0001')], 1234));
		await until(() => rows(c).length === 1, 'the row');
		expect(count(c)).toBe('1234 entries');
		expect(skeletons(c)).toBe(0);
	});

	it('AC5 the five source cards each switch one source on and off', async () => {
		const c = await open();
		expect(Array.from(c.querySelectorAll('button.source-card')).map((x) => Array.from(x.children).map((y) => text(y)))).toStrictEqual([
			['OFAC SDN', 'US Treasury Specially Designated Nationals'],
			['UN Consolidated', 'UN Security Council sanctions'],
			['EU Sanctions', 'EU consolidated financial sanctions'],
			['UK HMT', 'UK OFSI consolidated list'],
			['PEP', 'Politically exposed persons & associates']
		]);
		expect(active(c)).toStrictEqual([]);
		let n = 1;
		for (const source of ['OFAC SDN', 'UN Consolidated', 'EU Sanctions', 'UK HMT', 'PEP']) {
			// From one source straight to the next: only one is on at a time.
			card(c, source).click();
			await settle();
			expect(active(c)).toStrictEqual([source]);
			expect(await answer(++n, source)).toStrictEqual({ source, ...FIRST });
		}
		card(c, 'PEP').click();
		await settle();
		expect(active(c)).toStrictEqual([]);
		expect(await answer(++n, 'no source')).toStrictEqual(FIRST);
	});

	it('AC5 search, type, sort, page size and a source each go back to page 1; a page change keeps the rest', async () => {
		const c = await open();
		let n = 1;
		const toPage2 = async () => {
			button(c, 'Next page').click();
			expect((await answer(++n, 'page 2'))['page']).toBe('2');
			expect(text(c.querySelector('.pagination__summary'))).toMatch(/^21–40 of 180$/);
		};
		await toPage2();
		type(c, 'Search watchlist', 'Lebedev');
		expect(await answer(++n, 'the search')).toStrictEqual({ q: 'Lebedev', ...FIRST });
		await toPage2();
		choose(c, 'Type', 'entity');
		expect(await answer(++n, 'the type')).toStrictEqual({ q: 'Lebedev', type: 'entity', ...FIRST });
		await toPage2();
		button(c, 'Listed').click();
		expect(await answer(++n, 'the sort')).toStrictEqual({ q: 'Lebedev', type: 'entity', ...FIRST, sort: 'addedAt', dir: 'desc' });
		await toPage2();
		card(c, 'UK HMT').click();
		expect(await answer(++n, 'the source')).toMatchObject({ source: 'UK HMT', page: '1' });
		await toPage2();
		expect(loads[n - 1].query).toStrictEqual({ q: 'Lebedev', source: 'UK HMT', type: 'entity', sort: 'addedAt', dir: 'desc', page: '2', pageSize: '20' });
		choose(c, 'Rows per page', '50');
		expect(await answer(++n, 'the page size')).toMatchObject({ page: '1', pageSize: '50' });
	});

	it('AC5 a load waits 200 ms from the last change, the first one included, so quick changes make one request', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const { container: c } = await render(Page);
		await settle();
		vi.advanceTimersByTime(199);
		await settle();
		expect(loads.length).toBe(0);
		vi.advanceTimersByTime(1);
		await settle();
		expect(loads.length).toBe(1);
		loads[0].resolve(paged([entry('WL0001')], 180));
		await settle();

		type(c, 'Search watchlist', 'L');
		await settle();
		vi.advanceTimersByTime(150);
		type(c, 'Search watchlist', 'Le');
		await settle();
		vi.advanceTimersByTime(150);
		choose(c, 'Type', 'entity');
		await settle();
		vi.advanceTimersByTime(199);
		await settle();
		expect(loads.length).toBe(1);
		vi.advanceTimersByTime(1);
		await settle();
		expect(loads.length).toBe(2);
		expect(loads[1].query).toStrictEqual({ q: 'Le', type: 'entity', ...FIRST });
		vi.advanceTimersByTime(1000);
		await settle();
		expect(loads.length).toBe(2);
	});

	it('AC5 a row shows the entry as the old table did, and Test opens the search with the name and country', async () => {
		const c = await open([
			entry('WL0003', { name: 'Yusuf & Silva', dob: '1961-07-15T12:00:00.000Z', aliases: ['Y. Silva', 'Silva Yusuf'], country: 'IR' }),
			entry('WL0004', { type: 'entity', source: 'OFAC SDN', program: 'SDGT' })
		]);
		expect(Array.from(c.querySelectorAll('th')).map((th) => [text(th), th.getAttribute('aria-sort')])).toStrictEqual([
			['Listed party', 'ascending'],
			['List', 'none'],
			['Programme', 'none'],
			['Country', 'none'],
			['Aliases', null],
			['Listed', 'none'],
			['', null]
		]);
		const [a, b] = rows(c);
		expect(cells(a)).toStrictEqual([
			expect.stringMatching(/^Yusuf & Silva ?WL0003 · Individual · b\. 1961$/),
			'PEP',
			'PEP-TIER1',
			expect.stringMatching(/Iran/),
			'Y. Silva · Silva Yusuf',
			'Mar 2020',
			'Test'
		]);
		expect(cells(b)[0]).toMatch(/^Party WL0004 ?WL0004 · Entity$/);
		expect(a.querySelector('.chip')!.classList.contains('chip--pep')).toBe(true);
		expect(b.querySelector('.chip')!.classList.contains('chip--sanction')).toBe(true);
		const to = new URL(a.querySelector('a')!.href);
		expect([to.pathname, Object.fromEntries(to.searchParams)]).toStrictEqual(['/screening', { name: 'Yusuf & Silva', country: 'IR' }]);
	});

	it('AC5 no entries shows the empty state and no table', async () => {
		const c = await open([], 0);
		expect(c.textContent).toContain('No list entries match');
		expect(c.querySelector('table')).toBeNull();
		expect(count(c)).toBe('0 entries');
	});

	it('AC5 its state is not in the URL, and the URL does not set it', async () => {
		page.url = new URL(`${URL_AT_OPEN}?q=Lebedev&source=PEP&page=3`);
		const c = await open();
		expect(loads[0].query).toStrictEqual(FIRST);
		const before = [page.url.href, location.href, history.length];
		card(c, 'PEP').click();
		type(c, 'Search watchlist', 'Silva');
		await answer(2, 'the changes');
		expect(goto).not.toHaveBeenCalled();
		expect([page.url.href, location.href, history.length]).toStrictEqual(before);
	});
});
