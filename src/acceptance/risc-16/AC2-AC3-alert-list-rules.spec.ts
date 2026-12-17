// RISC-16 AC2 and AC3, the queue's rules without a browser: the old AlertListComponent's (risc-lab cba2465,
// features/alerts/alert-list.component.ts) defaults, how the query string is read and written, the count on
// "Clear (n)", what "All statuses" sends, which alerts can be selected and when one is overdue. The page itself
// is proved by the old e2e spec and e2e/risc-16-queue.spec.ts.
import { describe, expect, it } from 'vitest';
import { ALERT_LIST_PATH, load, need, type AlertFilters, type AlertListModule } from './modules';

const OLD_DEFAULTS: AlertFilters = { q: '', status: 'open', priority: '', scenario: '', assignee: '', sort: 'createdAt', dir: 'desc', page: 1, pageSize: 20 };

async function list(): Promise<AlertListModule> {
	return load<AlertListModule>(ALERT_LIST_PATH);
}

describe('AC2 the queue keeps its filters in the URL as the old page did', () => {
	it('AC2 the defaults are open alerts, newest first, page 1 of 20', async () => {
		expect(need((await list()).DEFAULTS, 'DEFAULTS')).toEqual(OLD_DEFAULTS);
	});

	it('AC2 a bare address reads as the defaults', async () => {
		const parse = need((await list()).parseFilters, 'parseFilters');
		expect(parse(new URLSearchParams(''))).toEqual(OLD_DEFAULTS);
	});

	it('AC2 each key is read from the query string', async () => {
		const parse = need((await list()).parseFilters, 'parseFilters');
		const qs = new URLSearchParams('q=James%20Rossi&status=all&priority=high&scenario=structuring&assignee=U003&sort=amount&dir=asc&page=3&pageSize=50');
		expect(parse(qs)).toEqual({ q: 'James Rossi', status: 'all', priority: 'high', scenario: 'structuring', assignee: 'U003', sort: 'amount', dir: 'asc', page: 3, pageSize: 50 });
	});

	it('AC2 a page or page size that is not a number falls back to its default', async () => {
		const parse = need((await list()).parseFilters, 'parseFilters');
		const f = parse(new URLSearchParams('page=abc&pageSize=0'));
		expect(f.page).toBe(1);
		expect(f.pageSize).toBe(20);
	});

	it('AC2 a change leaves defaults out of the URL, in the old key order', async () => {
		const toSearch = need((await list()).filtersToSearch, 'filtersToSearch');
		expect(toSearch(OLD_DEFAULTS, { priority: 'critical' })).toBe('?priority=critical');
		expect(toSearch({ ...OLD_DEFAULTS, priority: 'critical' }, { status: 'all' })).toBe('?status=all&priority=critical');
		expect(toSearch({ ...OLD_DEFAULTS, priority: 'critical' }, { priority: '' })).toBe('');
		expect(toSearch(OLD_DEFAULTS, { sort: 'amount', dir: 'asc' })).toBe('?sort=amount&dir=asc');
	});

	it('AC2 any change but the page goes back to page 1; a page change keeps the filters', async () => {
		const toSearch = need((await list()).filtersToSearch, 'filtersToSearch');
		const onPage3 = { ...OLD_DEFAULTS, priority: 'high', page: 3 };
		expect(toSearch(onPage3, { scenario: 'structuring' })).toBe('?priority=high&scenario=structuring');
		expect(toSearch(onPage3, { pageSize: 50 })).toBe('?priority=high&pageSize=50');
		expect(toSearch(onPage3, { page: 4 })).toBe('?priority=high&page=4');
		expect(toSearch({ ...OLD_DEFAULTS, page: 2 }, { page: 1 })).toBe('');
	});

	it('AC2 search text is encoded so a reload reads it back unchanged', async () => {
		const m = await list();
		const toSearch = need(m.filtersToSearch, 'filtersToSearch');
		const parse = need(m.parseFilters, 'parseFilters');
		const search = toSearch(OLD_DEFAULTS, { q: 'Rossi & Co / 50%' });
		expect(parse(new URLSearchParams(search)).q).toBe('Rossi & Co / 50%');
	});

	it('AC2 "Clear (n)" counts search, priority, scenario and assignee, and a status other than open', async () => {
		const count = need((await list()).activeFilterCount, 'activeFilterCount');
		expect(count(OLD_DEFAULTS)).toBe(0);
		expect(count({ ...OLD_DEFAULTS, sort: 'amount', dir: 'asc', page: 3, pageSize: 50 })).toBe(0);
		expect(count({ ...OLD_DEFAULTS, q: 'x', priority: 'high', scenario: 'structuring', assignee: 'me' })).toBe(4);
		expect(count({ ...OLD_DEFAULTS, status: 'all' })).toBe(1);
		expect(count({ ...OLD_DEFAULTS, status: 'escalated', assignee: 'unassigned' })).toBe(2);
	});

	it('AC2 "All statuses" asks the API for every status; any other status is sent as it is', async () => {
		const toListQuery = need((await list()).toListQuery, 'toListQuery');
		const all = toListQuery({ ...OLD_DEFAULTS, status: 'all', priority: 'high' });
		expect(all['status']).toBeUndefined();
		expect(all).toMatchObject({ priority: 'high', sort: 'createdAt', dir: 'desc', page: 1, pageSize: 20 });
		expect(toListQuery(OLD_DEFAULTS)['status']).toBe('open');
		expect(toListQuery({ ...OLD_DEFAULTS, status: 'closed_fp' })['status']).toBe('closed_fp');
	});

	it('AC2 an open alert (new, in review) past its due time is overdue; a closed or escalated one never is', async () => {
		const isOverdue = need((await list()).isOverdue, 'isOverdue');
		const now = Date.parse('2026-12-17T12:00:00Z');
		const past = '2026-12-17T11:59:59Z';
		const future = '2026-12-17T12:00:01Z';
		expect(isOverdue({ status: 'new', dueAt: past }, now)).toBe(true);
		expect(isOverdue({ status: 'in_review', dueAt: past }, now)).toBe(true);
		expect(isOverdue({ status: 'new', dueAt: future }, now)).toBe(false);
		for (const status of ['escalated', 'closed_fp', 'closed_tp'] as const) expect(isOverdue({ status, dueAt: past }, now)).toBe(false);
	});
});

describe('AC3 only open alerts can be selected', () => {
	it('AC3 the selectable alerts on a page are the new and in-review ones, in page order', async () => {
		const selectable = need((await list()).selectableIds, 'selectableIds');
		const items = [
			{ id: 'A1', status: 'new' },
			{ id: 'A2', status: 'escalated' },
			{ id: 'A3', status: 'in_review' },
			{ id: 'A4', status: 'closed_fp' },
			{ id: 'A5', status: 'closed_tp' },
			{ id: 'A6', status: 'new' }
		] as const;
		expect(selectable([...items])).toEqual(['A1', 'A3', 'A6']);
		expect(selectable([])).toEqual([]);
	});
});
