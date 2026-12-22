// RISC-57 AC3, added after the fourth review: the parts of the old history template (risc-lab cba2465,
// features/screening/screening-history.component.ts) that no test held: each column's sort key, the classes that hide
// columns on small screens (e2e/risc-57-columns.spec.ts checks the hiding itself), the time shown as "3h ago", and the
// old rows staying in view, with no skeleton, while the list loads again.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, choose, dialog, errorState, field, isLoading, paged, recordLoads, rows, run, settle, skeletons, text, until, type Load } from './harness';
import { cellClasses, classes, headers, icon } from './markup';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { HttpError } from '../../lib/core/http/api';
import { goto, page } from './page-url.svelte';

let loads: Load[];

const go = (search: string) => {
	page.url = new URL(`http://localhost/screening/history${search}`);
};

/** The page at `search`, its first load sent but not answered. */
async function start(search = ''): Promise<HTMLElement> {
	go(search);
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load');
	await settle();
	return container;
}

async function open(search = '', items = [run('SCR-09002'), run('SCR-09001')], total = items.length): Promise<HTMLElement> {
	const c = await start(search);
	loads[0].resolve(paged(items, total));
	await settle();
	return c;
}

beforeEach(() => {
	goto.mockClear();
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 the history list', () => {
	// Label, the old appSort key, and the query string its first click writes ('at' descending is the default).
	for (const [label, key, first] of [
		['Run', 'id', '?sort=id'],
		['Screened name', 'query', '?sort=query'],
		['Matches', 'hitCount', '?sort=hitCount'],
		['Top score', 'topScore', '?sort=topScore'],
		['Decision', 'decision', '?sort=decision'],
		['Analyst', 'by', '?sort=by'],
		['When', 'at', '']
	]) {
		it(`AC3 the ${label} header sorts by ${key}, descending and then ascending, and is the one marked`, async () => {
			const c = await open('?sort=other&page=2', undefined, 95);
			const marked = () => headers(c).filter((h) => h[1] !== 'none').map((h) => [h[0], h[1]]);
			expect(marked()).toStrictEqual([]);

			button(c, label).click();
			await until(() => loads.length === 2, 'the descending load');
			await settle();
			expect(loads[1].query).toStrictEqual({ sort: key, dir: 'desc', page: '1', pageSize: '20' });
			expect(page.url.search).toBe(first);
			expect(marked()).toStrictEqual([[label, 'descending']]);

			button(c, label).click();
			await until(() => loads.length === 3, 'the ascending load');
			await settle();
			expect(loads[2].query).toStrictEqual({ sort: key, dir: 'asc', page: '1', pageSize: '20' });
			expect(page.url.search).toBe(first ? `${first}&dir=asc` : '?dir=asc');
			expect(marked()).toStrictEqual([[label, 'ascending']]);
		});
	}

	it('AC3 Run, Analyst and When carry the old classes that hide them on small screens, in the header and the rows', async () => {
		const c = await open();
		expect(headers(c)).toStrictEqual([
			['Run', 'none', 'hide-sm'],
			['Screened name', 'none', ''],
			['Matches', 'none', 'num'],
			['Top score', 'none', 'num'],
			['Decision', 'none', ''],
			['Analyst', 'none', 'hide-md'],
			['When', 'descending', 'hide-sm']
		]);
		expect(cellClasses(rows(c)[0])).toStrictEqual(['mono hide-sm', '', 'num', 'num', '', 'hide-md', 'hide-sm']);
	});

	it('AC3 a row shows its time as the age of the run, its country with the flag, and its analyst with initials', async () => {
		const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
		const c = await open('', [
			run('SCR-09003', { at: ago(5 * 60_000 + 5_000) }),
			run('SCR-09002', { at: ago(3 * 3_600_000 + 5_000) }),
			run('SCR-09001', { at: ago(2 * 86_400_000 + 5_000), country: undefined })
		]);
		expect(rows(c).map((r) => text(r.querySelector('td:last-child')))).toStrictEqual(['5m ago', '3h ago', '2d ago']);
		const [first, , last] = rows(c);
		const name = first.querySelectorAll('td')[1];
		expect(text(name.querySelector('strong'))).toBe('Name SCR-09003');
		expect(classes(name.querySelectorAll('div'))).toStrictEqual([['\u{1F1EE}\u{1F1F7} Iran', 'muted small']]);
		expect(last.querySelectorAll('td')[1].querySelector('div')).toBeNull();
		const analyst = first.querySelector('td .assignee')!;
		expect(text(analyst)).toBe('PSPriya Sharma');
		expect(analyst.querySelector<HTMLElement>('.avatar')!.style.width).toBe('22px');
		expect(first.tabIndex).toBe(0);
		expect(c.querySelector('table')!.className).toBe('table table--clickable');
		expect(first.querySelector('.badge')!.className).toBe('badge badge--warning');
	});

	it('AC3 the search box and the empty state look as the old ones did', async () => {
		const c = await open('?q=zz', []);
		const box = field<HTMLInputElement>(c, 'Search screenings');
		expect([box.type, box.placeholder, box.className]).toStrictEqual(['search', 'Search name, run ID or analyst…', 'input']);
		expect(icon(box.parentElement)).toStrictEqual(['search', '16']);
		expect([box.parentElement!.className, box.form!.className]).toStrictEqual(['input-icon', 'toolbar']);
		const decision = field<HTMLSelectElement>(c, 'Decision');
		expect([decision.name, decision.className]).toStrictEqual(['decision', 'input']);
		expect(Array.from(c.querySelectorAll('app-empty-state h3, app-empty-state p')).map((x) => text(x))).toStrictEqual(['No screenings found', 'Run a screening or change the filters.']);
		expect(icon(c.querySelector('app-empty-state'))).toStrictEqual(['clock', '28']);
		expect(c.querySelector('section')!.className).toBe('card card--flush');
		expect(document.title).toBe('Screening history · RiskGuard');
	});

	it('AC3 while the list loads again the old rows stay, dimmed, with no skeleton', async () => {
		const c = await start();
		expect(skeletons(c)).toBe(8);
		expect(c.querySelector('app-skeleton')!.classList.contains('pad')).toBe(true);
		loads[0].resolve(paged([run('SCR-09002')], 95));
		await until(() => rows(c).length === 1, 'the row');
		expect([skeletons(c), isLoading(c)]).toStrictEqual([0, false]);

		choose(c, 'Decision', 'pending');
		await until(() => loads.length === 2, 'the next load');
		await settle();
		expect([skeletons(c), rows(c).length, isLoading(c), !!c.querySelector('.pagination')]).toStrictEqual([0, 1, true, true]);
		loads[1].resolve(paged([run('SCR-09001'), run('SCR-09000')], 95));
		await until(() => rows(c).length === 2, 'the new rows');
		expect([skeletons(c), isLoading(c)]).toStrictEqual([0, false]);
	});

	it('AC3 Try again after a failed first load shows the skeleton again', async () => {
		const c = await start();
		loads[0].reject(new HttpError(503, 'Service Unavailable', loads[0].path, { message: 'Simulated outage' }));
		await until(() => !!errorState(c), 'the error');
		expect(skeletons(c)).toBe(0);
		button(c, 'Try again').click();
		await until(() => loads.length === 2, 'the load by Try again');
		await settle();
		expect([skeletons(c), errorState(c)]).toStrictEqual([8, null]);
	});

	it('AC3 the buttons of the run dialog have the old styles', async () => {
		const c = await open();
		rows(c)[0].click();
		await until(() => !!dialog(c), 'the run');
		const actions = Array.from(dialog(c)!.querySelectorAll('.btn')).filter((b) => /match|Escalate|Re-screen/.test(text(b)));
		expect(classes(actions)).toStrictEqual([
			['No match', 'btn btn--secondary'],
			['Escalate', 'btn btn--secondary'],
			['Confirm true match', 'btn btn--danger'],
			['Re-screen', 'btn btn--primary']
		]);
		expect(dialog(c)!.querySelector('.kv-grid .badge')!.className).toBe('badge badge--warning');
	});
});
