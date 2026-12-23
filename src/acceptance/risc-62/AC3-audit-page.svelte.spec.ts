// RISC-62 AC3: the audit trail page behaves as the old one (risc-lab cba2465, features/admin/audit-trail.component.ts):
// the address drives the list, each control writes the address, a newer load cancels an older one, and the texts,
// columns, record links, empty, loading and failed states and the exported file are the old ones. The page's GETs are
// settled by hand (RISC-57's harness); the user list is a stub of `referenceData.users`; `goto` is a stand-in that
// changes `page.url` a moment later (page-url.svelte.ts). What the old page does was observed on its build
// (docs/cards/RISC-62.md, Assess and Plan).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { errorMessage } from '../../lib/core/http/api';
import type { AuditEntry, User } from '../../lib/core/models';
import { referenceData } from '../../lib/core/reference';
import { toast } from '../../lib/core/services/toast.svelte';
import { formatDate, statusLabel } from '../../lib/format';
import { button, cells, choose, errorState, field, hasButton, isLoading, recordLoads, rows, settle, skeletons, text, until, type Load } from '../risc-57/harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/admin/audit/+page.svelte';
import { goto, page } from './page-url.svelte';

const PATH = '/api/audit';
const SEARCH = 'Search audit trail';
let loads: Load[];
let users: ReturnType<typeof vi.fn>;

const USERS = [{ name: 'Arjun Mehta' }, { name: 'Mei Lin' }] as User[];

const entry = (id: string, over: Partial<AuditEntry> = {}): AuditEntry => ({
	id,
	at: '2026-12-01T10:05:00.000Z',
	actor: 'Arjun Mehta',
	action: 'alert.assign',
	entityType: 'alert',
	entityId: 'AL-00051',
	details: 'Assigned to Arjun Mehta',
	...over
});
const paged = (items: AuditEntry[], total = items.length, pageNo = 1, pageSize = 25) => ({ items, total, page: pageNo, pageSize });
const audits = () => loads.filter((l) => l.path === PATH);

const go = (search: string) => {
	page.url = new URL(`http://localhost/admin/audit${search}`);
};

/** The page at `search`, its first audit load answered with `items`. */
async function open(search: string, items = [entry('AU-2'), entry('AU-1')], total = items.length): Promise<HTMLElement> {
	go(search);
	const { container } = await render(Page);
	await until(() => audits().length === 1, 'the first audit load (RISC-62 is not built yet)');
	audits()[0].resolve(paged(items, total));
	await settle();
	return container;
}

/** Waits for audit load `n` and answers it. */
async function answer(n: number, items = [entry('AU-3')], total = items.length): Promise<void> {
	await until(() => audits().length === n, `audit load ${n}`);
	audits()[n - 1].resolve(paged(items, total));
	await settle();
}

beforeEach(() => {
	goto.mockClear();
	toast.toasts = [];
	loads = recordLoads();
	users = vi.fn(() => Promise.resolve(USERS));
	vi.spyOn(referenceData, 'users').mockImplementation(users as unknown as typeof referenceData.users);
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-62 AC3 the audit trail page, the address and the controls', () => {
	it('AC3 with no query string the list loads with the old defaults and the old controls', async () => {
		const c = await open('');
		expect(audits().map((l) => l.query)).toStrictEqual([{ page: '1', pageSize: '25' }]);
		expect(field<HTMLInputElement>(c, SEARCH).value).toBe('');
		expect(field<HTMLInputElement>(c, SEARCH).placeholder).toBe('Search action, record ID or details…');
		expect(Array.from(field<HTMLSelectElement>(c, 'Record type').options).map((o) => [o.value, text(o)])).toStrictEqual([
			['', 'All record types'],
			...['alert', 'case', 'customer', 'sar', 'rule', 'screening', 'user', 'session'].map((t) => [t, statusLabel(t)])
		]);
		expect(Array.from(field<HTMLSelectElement>(c, 'User').options).map((o) => [o.value, text(o)])).toStrictEqual([
			['', 'All users'],
			['Arjun Mehta', 'Arjun Mehta'],
			['Mei Lin', 'Mei Lin'],
			['System', 'System']
		]);
		expect(hasButton(c, 'Clear')).toBe(false);
		expect(button(c, 'Export page').disabled).toBe(false);
		expect(Array.from(c.querySelectorAll('th')).map((th) => text(th))).toStrictEqual(['When', 'User', 'Action', 'Record', 'Details']);
		expect(goto).not.toHaveBeenCalled();
		expect(users).toHaveBeenCalledTimes(1);
	});

	it('AC3 the query string sets the request and the controls, and Clear shows', async () => {
		const c = await open('?q=AL-0005&entityType=alert&actor=Mei%20Lin&page=2&pageSize=50', [entry('AU-9')], 51);
		expect(audits()[0].query).toStrictEqual({ q: 'AL-0005', entityType: 'alert', actor: 'Mei Lin', page: '2', pageSize: '50' });
		expect(field<HTMLInputElement>(c, SEARCH).value).toBe('AL-0005');
		expect(field<HTMLSelectElement>(c, 'Record type').value).toBe('alert');
		expect(field<HTMLSelectElement>(c, 'User').value).toBe('Mei Lin');
		expect(field<HTMLSelectElement>(c, 'Rows per page').value).toBe('50');
		expect(Array.from(field<HTMLSelectElement>(c, 'Rows per page').options).map((o) => o.value)).toStrictEqual(['25', '50', '100']);
		expect(text(c.querySelector('.pagination__summary'))).toBe('51–51 of 51');
		expect(hasButton(c, 'Clear')).toBe(true);
	});

	it('AC3 odd pages are read as the old page read them', async () => {
		const c = await open('?page=abc&pageSize=7', [entry('AU-1')], 30);
		expect(audits()[0].query).toStrictEqual({ page: '1', pageSize: '7' });
		expect(field<HTMLSelectElement>(c, 'Rows per page').value).toBe('');
	});

	it('AC3 past the last page: "No audit entries match" over the old range', async () => {
		const c = await open('?page=9999', [], 850);
		expect(text(c.querySelector('app-empty-state h3'))).toBe('No audit entries match');
		expect(c.querySelector('table')).toBeNull();
		expect(text(c.querySelector('.pagination__summary'))).toBe('249951–850 of 850');
		expect(button(c, 'Export page').disabled).toBe(true);
	});

	it('AC3 the record type and the user write the address, go back to page 1, keep the size and load once each', async () => {
		const c = await open('?page=3&pageSize=50', [entry('AU-1')], 200);
		choose(c, 'Record type', 'sar');
		await answer(2, [entry('AU-1')], 200);
		expect(goto.mock.calls.map((a) => a[0])).toStrictEqual(['/admin/audit?entityType=sar&pageSize=50']);
		expect(audits()[1].query).toStrictEqual({ entityType: 'sar', page: '1', pageSize: '50' });
		choose(c, 'User', 'System');
		await answer(3, [entry('AU-1')], 200);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?entityType=sar&actor=System&pageSize=50');
		choose(c, 'Record type', '');
		await answer(4, [entry('AU-1')], 200);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?actor=System&pageSize=50');
		expect(audits()).toHaveLength(4);
	});

	it('AC3 the pager moves the page and keeps the filters; a new size goes back to page 1', async () => {
		const c = await open('?actor=System', Array.from({ length: 25 }, (_, i) => entry(`AU-${i}`)), 100);
		button(c, 'Next page').click();
		await answer(2, [entry('AU-1')], 100);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?actor=System&page=2');
		choose(c, 'Rows per page', '100');
		await answer(3, [entry('AU-1')], 100);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?actor=System&pageSize=100');
	});

	it('AC3 Enter in the search box searches; text typed and not submitted stays after another filter change', async () => {
		const c = await open('');
		const box = field<HTMLInputElement>(c, SEARCH);
		box.value = 'alert.assign';
		box.form!.requestSubmit();
		await answer(2);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?q=alert.assign');
		box.value = 'typed only';
		choose(c, 'Record type', 'case');
		await answer(3);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit?q=alert.assign&entityType=case');
		expect(box.value).toBe('typed only');
	});

	it('AC3 Clear goes to the bare address, dropping the size too', async () => {
		const c = await open('?entityType=case&pageSize=50');
		button(c, 'Clear').click();
		await answer(2);
		expect(goto.mock.calls.at(-1)?.[0]).toBe('/admin/audit');
		expect(audits()[1].query).toStrictEqual({ page: '1', pageSize: '25' });
		expect(hasButton(c, 'Clear')).toBe(false);
	});

	it('AC3 a change to the same address does not navigate or load again', async () => {
		const c = await open('?entityType=sar');
		choose(c, 'Record type', 'sar');
		await settle();
		expect(goto).not.toHaveBeenCalled();
		expect(audits()).toHaveLength(1);
	});

	it('AC3 a newer load cancels an older one, and a late answer to the older is ignored', async () => {
		const c = await open('');
		choose(c, 'Record type', 'case');
		await until(() => audits().length === 2, 'the second load');
		choose(c, 'Record type', 'sar');
		await until(() => audits().length === 3, 'the third load');
		expect(audits()[1].signal?.aborted).toBe(true);
		audits()[2].resolve(paged([entry('AU-S', { entityType: 'sar', entityId: 'SAR-00501' })]));
		await settle();
		audits()[1].resolve(paged([entry('AU-C', { entityType: 'case', entityId: 'CS-02051' })]));
		await settle();
		expect(rows(c).map((r) => cells(r)[3])).toStrictEqual([`SAR-00501 ${statusLabel('sar')}`]);
	});
});

describe('RISC-62 AC3 the audit trail page, rows and states', () => {
	it('AC3 each row shows the old cells; alert, case, customer, SAR and rule entries link to their record', async () => {
		const items = [
			entry('AU-1'),
			entry('AU-2', { entityType: 'case', entityId: 'CS-02051', action: 'case.transition', actor: 'Mei Lin', details: 'QA review' }),
			entry('AU-3', { entityType: 'customer', entityId: 'C10001' }),
			entry('AU-4', { entityType: 'sar', entityId: 'SAR-00501' }),
			entry('AU-5', { entityType: 'rule', entityId: 'R001' }),
			entry('AU-6', { entityType: 'session', entityId: 'U001', actor: 'System', action: 'session.login' }),
			entry('AU-7', { entityType: 'screening', entityId: 'SCR-09001' }),
			entry('AU-8', { entityType: 'user', entityId: 'U002' })
		];
		const c = await open('', items);
		const r = rows(c);
		expect(r).toHaveLength(8);
		const first = r[0].querySelectorAll('td');
		expect(text(first[0])).toBe(formatDate(items[0].at, 'MMM d, HH:mm'));
		expect(first[0].getAttribute('title')).toBe(formatDate(items[0].at, 'medium'));
		expect(cells(r[1])).toStrictEqual([formatDate(items[1].at, 'MMM d, HH:mm'), 'Mei Lin', 'case.transition', `CS-02051 ${statusLabel('case')}`, 'QA review']);
		expect(r[1].querySelector('code.code-tag')?.textContent).toBe('case.transition');
		expect(r[1].querySelectorAll('td')[4].classList.contains('hide-sm')).toBe(true);
		const hrefs = r.map((row) => row.querySelector('a')?.getAttribute('href') ?? null);
		expect(hrefs).toStrictEqual(['/alerts/AL-00051', '/cases/CS-02051', '/customers/C10001', '/sar/SAR-00501', '/rules/R001', null, null, null]);
		expect(r[5].querySelector('span.mono')?.textContent).toBe('U001');
		expect(c.querySelector('table')?.classList.contains('table--compact')).toBe(true);
	});

	it('AC3 while the first load is in flight ten skeleton rows show; a reload greys the table', async () => {
		go('');
		const { container: c } = await render(Page);
		await until(() => audits().length === 1, 'the first audit load (RISC-62 is not built yet)');
		await settle();
		expect(skeletons(c)).toBe(10);
		audits()[0].resolve(paged([entry('AU-1')]));
		await settle();
		expect(skeletons(c)).toBe(0);
		choose(c, 'Record type', 'case');
		await until(() => audits().length === 2, 'the second load');
		await settle();
		expect(isLoading(c)).toBe(true);
		expect(skeletons(c)).toBe(0);
	});

	it('AC3 a failed load shows "Could not load data" and Try again, with no toast; Try again asks again, not for the users', async () => {
		users.mockImplementation(() => Promise.reject({ status: 503, error: { message: 'down' } }));
		go('?entityType=case');
		const { container: c } = await render(Page);
		await until(() => audits().length === 1, 'the first audit load (RISC-62 is not built yet)');
		const failure = { status: 503, error: { message: 'Simulated outage' } };
		audits()[0].reject(failure);
		await settle();
		expect(text(errorState(c)?.querySelector('h3'))).toBe('Could not load data');
		expect(text(errorState(c))).toContain(errorMessage(failure));
		expect(c.querySelector('table')).toBeNull();
		expect(toast.toasts).toHaveLength(0);
		expect(Array.from(field<HTMLSelectElement>(c, 'User').options).map((o) => text(o))).toStrictEqual(['All users', 'System']);
		button(errorState(c)!, 'Try again').click();
		await answer(2, [entry('AU-1')]);
		expect(audits()[1].query).toStrictEqual({ entityType: 'case', page: '1', pageSize: '25' });
		expect(errorState(c)).toBeNull();
		expect(rows(c)).toHaveLength(1);
		expect(users).toHaveBeenCalledTimes(1);
	});

	it('AC3 Export page downloads the rows on show, named after the page in the address, without asking the back end', async () => {
		const items = [entry('AU-1', { details: 'Said "hi"' }), entry('AU-2', { entityType: 'session', entityId: 'U001' })];
		const c = await open('?page=2', items, 27);
		let blob: Blob | undefined;
		vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
			blob = b as Blob;
			return 'blob:audit';
		});
		vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
		const clicked: [string, string][] = [];
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
			clicked.push([this.download, this.getAttribute('href') ?? '']);
		});
		const before = loads.length;
		button(c, 'Export page').click();
		await settle();
		expect(clicked).toStrictEqual([['riskguard-audit-page2.csv', 'blob:audit']]);
		expect(blob?.type).toBe('text/csv');
		expect(await blob?.text()).toBe(
			[
				'"timestamp","actor","action","entity_type","entity_id","details"',
				`"${items[0].at}","Arjun Mehta","alert.assign","alert","AL-00051","Said ""hi"""`,
				`"${items[1].at}","Arjun Mehta","alert.assign","session","U001","Assigned to Arjun Mehta"`
			].join('\n')
		);
		expect(loads.length).toBe(before);
	});
});
