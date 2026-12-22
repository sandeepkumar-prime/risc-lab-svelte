// RISC-57 AC3: the screening history page behaves as the old one (risc-lab cba2465,
// features/screening/screening-history.component.ts): the URL drives the list, each control writes the URL, a row
// opens its run, and a ?q=SCR-... link that finds one run opens it after each load. The page's GETs are settled by
// hand (harness.ts); `goto` is a stand-in that changes `page.url` a moment later (page-url.svelte.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, cells, choose, dialog, field, hasButton, hit, paged, recordLoads, rows, run, settle, text, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { goto, page } from './page-url.svelte';

const PATH = '/api/screening/history';
let loads: Load[];

const go = (search: string) => {
	page.url = new URL(`http://localhost/screening/history${search}`);
};

/** The page at `search`, its first load answered with `items`. */
async function open(search: string, items = [run('SCR-09002'), run('SCR-09001')], total = items.length): Promise<HTMLElement> {
	go(search);
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load (RISC-57 is not built yet)');
	loads[0].resolve(paged(items, total));
	await settle();
	return container;
}

beforeEach(() => {
	goto.mockClear();
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 the screening history page', () => {
	it('AC3 with no query string the list loads with the old defaults', async () => {
		const c = await open('');
		expect(loads.map((l) => [l.path, l.query])).toStrictEqual([[PATH, { sort: 'at', dir: 'desc', page: '1', pageSize: '20' }]]);
		expect(field<HTMLInputElement>(c, 'Search screenings').value).toBe('');
		expect(field<HTMLSelectElement>(c, 'Decision').value).toBe('');
		expect(Array.from(field<HTMLSelectElement>(c, 'Decision').options).map((o) => [o.value, text(o)])).toStrictEqual([
			['', 'All decisions'],
			['pending', 'Pending review'],
			['escalated', 'Escalated'],
			['true_match', 'True match'],
			['cleared', 'Cleared']
		]);
		expect(goto).not.toHaveBeenCalled();
	});

	it('AC3 the query string sets the request and the controls', async () => {
		const c = await open('?q=Yusuf&decision=pending&sort=query&dir=asc&page=2&pageSize=10', [run('SCR-09002')], 11);
		expect(loads[0].query).toStrictEqual({ q: 'Yusuf', decision: 'pending', sort: 'query', dir: 'asc', page: '2', pageSize: '10' });
		expect(field<HTMLInputElement>(c, 'Search screenings').value).toBe('Yusuf');
		expect(field<HTMLSelectElement>(c, 'Decision').value).toBe('pending');
		expect(field<HTMLSelectElement>(c, 'Rows per page').value).toBe('10');
		expect(text(c.querySelector('.pagination__summary'))).toBe('11–11 of 11');
		expect(Array.from(c.querySelectorAll('th')).map((th) => [text(th), th.getAttribute('aria-sort')])).toStrictEqual([
			['Run', 'none'],
			['Screened name', 'ascending'],
			['Matches', 'none'],
			['Top score', 'none'],
			['Decision', 'none'],
			['Analyst', 'none'],
			['When', 'none']
		]);
	});

	it('AC3 the decision filter, a sort and the page size write the URL, go back to page 1 and load once each', async () => {
		const items = Array.from({ length: 10 }, (_, i) => run(`SCR-0900${i}`));
		const c = await open('?q=Name&page=3&pageSize=10', items, 95);
		const answer = async (n: number, what: string) => {
			await until(() => loads.length === n, `the load for ${what}`);
			loads[n - 1].resolve(paged(items, 95));
			await settle();
		};

		choose(c, 'Decision', 'pending');
		await answer(2, 'the decision');
		expect(page.url.pathname + page.url.search).toBe('/screening/history?q=Name&decision=pending&pageSize=10');

		button(c, 'Next page').click();
		await answer(3, 'page 2');
		expect(page.url.search).toBe('?q=Name&decision=pending&page=2&pageSize=10');
		expect(loads[2].query).toStrictEqual({ q: 'Name', decision: 'pending', sort: 'at', dir: 'desc', page: '2', pageSize: '10' });

		button(c, 'Top score').click();
		await answer(4, 'the sort');
		expect(page.url.search).toBe('?q=Name&decision=pending&sort=topScore&pageSize=10');

		button(c, 'Next page').click();
		await answer(5, 'page 2 again');
		choose(c, 'Rows per page', '20');
		await answer(6, 'the page size');
		expect(page.url.search).toBe('?q=Name&decision=pending&sort=topScore');
		expect(loads.length).toBe(6);
	});

	it('AC3 Enter in the search box, a submit and a search event together, navigates once; the same search again does not', async () => {
		const c = await open('?decision=pending&page=2', [run('SCR-09002')], 21);
		const box = field<HTMLInputElement>(c, 'Search screenings');
		const enter = () => {
			box.form!.requestSubmit();
			box.dispatchEvent(new Event('search', { bubbles: true }));
		};
		box.value = 'Yusuf Silva';
		enter();
		await until(() => loads.length === 2, 'the load for the search');
		await settle();
		expect(page.url.search).toBe('?q=Yusuf%20Silva&decision=pending');
		expect(goto).toHaveBeenCalledTimes(1);
		loads[1].resolve(paged([run('SCR-09002')]));
		await settle();
		enter();
		await settle();
		expect(goto).toHaveBeenCalledTimes(1);
		expect(loads.length).toBe(2);
	});

	it('AC3 clearing the box, which fires only its search event, clears the search', async () => {
		const c = await open('?q=Yusuf');
		const box = field<HTMLInputElement>(c, 'Search screenings');
		box.value = '';
		box.dispatchEvent(new Event('search', { bubbles: true }));
		await until(() => loads.length === 2, 'the load without the search');
		expect(page.url.search).toBe('');
	});

	it('AC3 a row shows the run as the old table did', async () => {
		const c = await open('', [
			run('SCR-09003', { hitCount: 3, topScore: 95, decision: 'true_match' }),
			run('SCR-09002', { topScore: 94 }),
			run('SCR-09001', { country: undefined, hitCount: 0, topScore: 0, decision: 'cleared', hits: [] })
		]);
		const [a, b, z] = rows(c);
		expect(cells(a).slice(0, 5)).toStrictEqual(['SCR-09003', expect.stringMatching(/^Name SCR-09003.*Iran/), '3', '95', 'True match']);
		expect(cells(a)[5]).toContain('Priya Sharma');
		expect(cells(z).slice(0, 5)).toStrictEqual(['SCR-09001', 'Name SCR-09001', '0', '—', 'Cleared']);
		// A top score of 95 or more is marked as dangerous, 94 is not.
		expect(a.querySelectorAll('.text-danger').length).toBe(1);
		expect(b.querySelectorAll('.text-danger').length).toBe(0);
	});

	it('AC3 no runs shows the empty state and no table', async () => {
		const c = await open('?q=zz', []);
		expect(c.textContent).toContain('No screenings found');
		expect(c.textContent).toContain('Run a screening or change the filters.');
		expect(c.querySelector('table')).toBeNull();
	});

	it('AC3 a click or a plain Enter on a row opens its run; Close closes it', async () => {
		const c = await open('', [run('SCR-09002', { hits: [hit('WL0007', 96)] }), run('SCR-09001')]);
		expect(dialog(c)).toBeNull();
		rows(c)[0].click();
		await until(() => !!dialog(c), 'the run');
		const d = dialog(c)!;
		expect(d.getAttribute('aria-label')).toBe('Screening SCR-09002');
		expect(d.classList.contains('modal--lg')).toBe(true);
		const facts = Array.from(d.querySelectorAll('.kv-grid > div')).map((x) => Array.from(x.children).map((y) => text(y)));
		expect(facts).toStrictEqual([
			['Screened name', 'Name SCR-09002'],
			['Analyst', 'Priya Sharma'],
			['Decision', 'Pending']
		]);
		expect(text(d.querySelector('.hits'))).toContain('Party WL0007');
		button(d, 'Close').click();
		await until(() => !dialog(c), 'the run to close');

		const enter = (init: KeyboardEventInit) => rows(c)[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }));
		enter({ ctrlKey: true });
		await settle();
		expect(dialog(c)).toBeNull();
		enter({});
		await until(() => !!dialog(c), 'the run by Enter');
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09001');
	});

	it('AC3 the three decisions show only for a pending run with matches; Re-screen always, with name and country', async () => {
		const items = [
			run('SCR-1'),
			run('SCR-2', { hitCount: 0, hits: [] }),
			run('SCR-3', { decision: 'cleared' }),
			run('SCR-4', { decision: 'escalated' }),
			run('SCR-5', { decision: 'true_match', query: 'A & B', country: undefined })
		];
		const c = await open('', items);
		for (const [i, item] of items.entries()) {
			rows(c)[i].click();
			await until(() => dialog(c)?.getAttribute('aria-label') === `Screening ${item.id}`, item.id);
			const d = dialog(c)!;
			const shown = ['No match', 'Escalate', 'Confirm true match'].filter((l) => hasButton(d, l));
			expect(shown, item.id).toStrictEqual(i === 0 ? ['No match', 'Escalate', 'Confirm true match'] : []);
			const link = Array.from(d.querySelectorAll('a')).find((a) => text(a) === 'Re-screen')!;
			const to = new URL(link.href);
			expect([to.pathname, Object.fromEntries(to.searchParams)]).toStrictEqual([
				'/screening',
				item.country ? { name: item.query, country: item.country } : { name: item.query }
			]);
			button(d, 'Close').click();
			await until(() => !dialog(c), `${item.id} to close`);
		}
	});

	it('AC3 a ?q=SCR-... link that finds one run opens it, and opens it again after the next load', async () => {
		const c = await open('?q=SCR-09002', [run('SCR-09002')]);
		await until(() => !!dialog(c), 'the linked run');
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09002');
		button(dialog(c)!, 'Close').click();
		await until(() => !dialog(c), 'the run to close');
		choose(c, 'Decision', 'pending');
		await until(() => loads.length === 2, 'the next load');
		loads[1].resolve(paged([run('SCR-09002')]));
		await until(() => !!dialog(c), 'the linked run again');
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09002');
	});

	it('AC3 a link that finds several runs, or a search for a name that finds one, opens nothing', async () => {
		const c = await open('?q=SCR-0900');
		expect(rows(c).length).toBe(2);
		expect(dialog(c)).toBeNull();
		go('?q=Name');
		await until(() => loads.length === 2, 'the load for the name');
		loads[1].resolve(paged([run('SCR-09002')]));
		await until(() => rows(c).length === 1, 'the one run');
		await settle();
		expect(dialog(c)).toBeNull();
	});
});
