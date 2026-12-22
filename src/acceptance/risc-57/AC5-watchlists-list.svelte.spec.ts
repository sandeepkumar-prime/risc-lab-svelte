// RISC-57 AC5, added after the fourth review: the parts of the old watchlists template (risc-lab cba2465,
// features/screening/watchlist.component.ts) that no test held: each column's sort key, the classes that hide columns
// on small screens (e2e/risc-57-columns.spec.ts checks the hiding itself), the flag, the count under the table at every
// page size, and the old rows staying in view, with no skeleton, while the list loads again.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, choose, entry, errorState, field, isLoading, paged, recordLoads, rows, settle, skeletons, text, type, until, type Load } from './harness';
import { cellClasses, classes, headers, icon } from './markup';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/watchlists/+page.svelte';
import { HttpError } from '../../lib/core/http/api';
import { page } from './page-url.svelte';

let loads: Load[];

/** The page with its first load sent but not answered. */
async function start(): Promise<HTMLElement> {
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load');
	await settle();
	return container;
}

async function open(items = [entry('WL0001'), entry('WL0002')], total = 180): Promise<HTMLElement> {
	const c = await start();
	loads[0].resolve(paged(items, total));
	await settle();
	return c;
}

/** Answers the nth load, once it is sent. */
async function answer(n: number, what: string): Promise<Record<string, string>> {
	await until(() => loads.length === n, `the load for ${what}`);
	loads[n - 1].resolve(paged([entry('WL0001'), entry('WL0002')], 180));
	await settle();
	return loads[n - 1].query;
}

beforeEach(() => {
	page.url = new URL('http://localhost/screening/watchlists');
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC5 the watchlists list', () => {
	// Label and the old appSort key. The list opens sorted by name, ascending.
	for (const [label, key] of [
		['Listed party', 'name'],
		['List', 'source'],
		['Programme', 'program'],
		['Country', 'country'],
		['Listed', 'addedAt']
	]) {
		it(`AC5 the ${label} header sorts by ${key}, descending and then ascending, and is the one marked`, async () => {
			const c = await open();
			const marked = () => headers(c).filter((h) => h[1] && h[1] !== 'none').map((h) => [h[0], h[1]]);
			expect(marked()).toStrictEqual([['Listed party', 'ascending']]);
			button(c, label).click();
			expect(await answer(2, 'the descending sort')).toStrictEqual({ sort: key, dir: 'desc', page: '1', pageSize: '20' });
			expect(marked()).toStrictEqual([[label, 'descending']]);
			button(c, label).click();
			expect(await answer(3, 'the ascending sort')).toStrictEqual({ sort: key, dir: 'asc', page: '1', pageSize: '20' });
			expect(marked()).toStrictEqual([[label, 'ascending']]);
		});
	}

	it('AC5 four columns carry the old classes that hide them on small screens, in the header and the rows', async () => {
		const c = await open();
		expect(headers(c)).toStrictEqual([
			['Listed party', 'ascending', ''],
			['List', 'none', ''],
			['Programme', 'none', 'hide-sm'],
			['Country', 'none', 'hide-sm'],
			['Aliases', null, 'hide-md'],
			['Listed', 'none', 'hide-md'],
			['', null, '']
		]);
		expect(cellClasses(rows(c)[0])).toStrictEqual(['', '', 'hide-sm', 'hide-sm', 'hide-md muted small', 'hide-md', '']);
	});

	it('AC5 a row shows the flag with the country, and its parts are styled as the old ones', async () => {
		const c = await open([entry('WL0003', { country: 'IR' }), entry('WL0004', { source: 'UN Consolidated' })]);
		const [a, b] = rows(c);
		expect(rows(c).map((r) => text(r.querySelectorAll('td')[3]))).toStrictEqual(['\u{1F1EE}\u{1F1F7} Iran', '\u{1F1EC}\u{1F1E7} United Kingdom']);
		expect(text(a.querySelector('td strong'))).toBe('Party WL0003');
		expect(classes(a.querySelectorAll('td > div'))).toStrictEqual([['WL0003 · Individual', 'muted small']]);
		expect(classes([a, b].map((r) => r.querySelector('.chip')!))).toStrictEqual([
			['PEP', 'chip chip--sm chip--pep'],
			['UN Consolidated', 'chip chip--sm chip--sanction']
		]);
		const test = a.querySelector('a')!;
		expect([test.title, test.className]).toStrictEqual(['Screen this name', 'btn btn--ghost btn--sm']);
		expect(c.querySelector('table')!.className).toBe('table');
	});

	it('AC5 the source cards, the toolbar and the empty state look as the old ones did', async () => {
		const c = await open([], 0);
		const cards = Array.from(c.querySelectorAll('.source-cards > button'));
		expect(cards.map((b) => [b.className, b.getAttribute('type')])).toStrictEqual(Array(5).fill(['source-card', 'button']));
		expect(classes(cards.map((b) => b.querySelector('span')!))).toStrictEqual([
			['OFAC SDN', 'chip chip--sm chip--sanction'],
			['UN Consolidated', 'chip chip--sm chip--sanction'],
			['EU Sanctions', 'chip chip--sm chip--sanction'],
			['UK HMT', 'chip chip--sm chip--sanction'],
			['PEP', 'chip chip--sm chip--pep']
		]);
		expect(cards.map((b) => b.querySelector('small')!.className)).toStrictEqual(Array(5).fill('muted'));
		const box = field<HTMLInputElement>(c, 'Search watchlist');
		expect([box.type, box.placeholder, box.className]).toStrictEqual(['search', 'Search name, alias, programme or ID…', 'input']);
		expect([icon(box.parentElement), box.parentElement!.className]).toStrictEqual([['search', '16'], 'input-icon']);
		const kinds = field<HTMLSelectElement>(c, 'Type');
		expect([kinds.className, kinds.value]).toStrictEqual(['input', '']);
		expect(Array.from(kinds.options).map((o) => [o.value, text(o)])).toStrictEqual([
			['', 'Individuals & entities'],
			['individual', 'Individuals'],
			['entity', 'Entities']
		]);
		expect(icon(c.querySelector('.toolbar > .chip'))).toStrictEqual(['database', '14']);
		expect(Array.from(c.querySelectorAll('app-empty-state h3, app-empty-state p')).map((x) => text(x))).toStrictEqual(['No list entries match']);
		expect(icon(c.querySelector('app-empty-state'))).toStrictEqual(['database', '28']);
		expect(c.querySelector('section')!.className).toBe('card card--flush mt');
		expect(document.title).toBe('Watchlists · RiskGuard');
	});

	it('AC5 the count under the table and the page numbers follow the page size', async () => {
		const c = await open();
		const label = () => [text(c.querySelector('.pagination__summary')), text(c.querySelector('.pagination__page'))];
		expect(label()).toStrictEqual(['1–20 of 180', 'Page 1 / 9']);
		choose(c, 'Rows per page', '50');
		await answer(2, '50 a page');
		expect(label()).toStrictEqual(['1–50 of 180', 'Page 1 / 4']);
		button(c, 'Next page').click();
		expect(await answer(3, 'page 2')).toMatchObject({ page: '2', pageSize: '50' });
		expect(label()).toStrictEqual(['51–100 of 180', 'Page 2 / 4']);
		expect(field<HTMLSelectElement>(c, 'Rows per page').value).toBe('50');
	});

	it('AC5 while the list loads again the old rows and the count stay, dimmed, with no skeleton', async () => {
		const c = await start();
		expect(skeletons(c)).toBe(8);
		expect(c.querySelector('app-skeleton')!.classList.contains('pad')).toBe(true);
		loads[0].resolve(paged([entry('WL0001')], 180));
		await until(() => rows(c).length === 1, 'the row');
		expect([skeletons(c), isLoading(c)]).toStrictEqual([0, false]);

		type(c, 'Search watchlist', 'Silva');
		await until(() => loads.length === 2, 'the next load');
		await settle();
		expect([skeletons(c), rows(c).length, isLoading(c), !!c.querySelector('.pagination')]).toStrictEqual([0, 1, true, true]);
		expect(text(c.querySelector('.toolbar > .chip'))).toBe('180 entries');
		loads[1].resolve(paged([entry('WL0002'), entry('WL0003')], 2));
		await until(() => rows(c).length === 2, 'the new rows');
		expect([skeletons(c), isLoading(c)]).toStrictEqual([0, false]);
	});

	it('AC5 Try again after a failed first load shows the skeleton again', async () => {
		const c = await start();
		loads[0].reject(new HttpError(503, 'Service Unavailable', loads[0].path, { message: 'Simulated outage' }));
		await until(() => !!errorState(c), 'the error');
		expect(skeletons(c)).toBe(0);
		button(c, 'Try again').click();
		await until(() => loads.length === 2, 'the load by Try again');
		await settle();
		expect([skeletons(c), errorState(c)]).toStrictEqual([8, null]);
	});
});
