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
import { auth } from '../../../lib/core/services/auth.svelte';

type Call = {
	query: ListQuery;
	signal?: AbortSignal;
	resolve: (v: Paged<Case>) => void;
	reject: (e: unknown) => void;
};
type Nav = { url: string; land: () => void };

const calls = vi.hoisted(() => [] as Call[]);
const navs = vi.hoisted(() => [] as Nav[]);
// What the reference users read answers; a test sets it before it renders the page.
const refUsers = vi.hoisted(() => ({ list: [] as unknown[] }));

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
	referenceData: { users: () => Promise.resolve(refUsers.list) }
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
		refUsers.list = [];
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

// RISC-51, after the second review (32ab86f): what the page shows while loading and after a failure, the search
// form, the assignee choices, and the controls a person operates (the person's decision, round 3: the overdue
// checkbox, the sort headers and the page size). Static display is Verify's side-by-side, not tests here.
describe('case list page: loading, failure and the controls', () => {
	beforeEach(() => {
		calls.length = 0;
		navs.length = 0;
		page.url = new URL('http://localhost/cases');
		page.state = {};
		refUsers.list = [];
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	const skeleton = (container: HTMLElement) => container.querySelector('app-skeleton');

	async function shown(...caseIds: string[]): Promise<HTMLElement> {
		const { container } = await render(Page);
		await settle();
		calls[0].resolve(paged(...caseIds));
		await settle();
		return container;
	}

	it('the first load shows the skeleton; a reload over a shown table does not', async () => {
		const { container } = await render(Page);
		await settle();
		expect(skeleton(container)).not.toBeNull();
		calls[0].resolve(paged('CS-FIRST'));
		await settle();
		expect(skeleton(container)).toBeNull();

		page.state = { caseSearch: '?type=fraud' };
		flushSync();
		await settle();
		expect(calls).toHaveLength(2);
		expect(skeleton(container)).toBeNull();
		expect(ids(container)).toEqual(['CS-FIRST']);
	});

	it('a failed first load shows the error and no skeleton', async () => {
		const { container } = await render(Page);
		await settle();
		calls[0].reject(new Error('The back end is down'));
		await settle();
		expect(alert(container)?.textContent).toContain('The back end is down');
		expect(skeleton(container)).toBeNull();
	});

	it('a failed reload over a shown table hides the table and shows only the error', async () => {
		const container = await shown('CS-FIRST');
		expect(container.querySelector('table')).not.toBeNull();

		page.state = { caseSearch: '?priority=low' };
		flushSync();
		await settle();
		calls[1].reject(new Error('The back end is down'));
		await settle();
		expect(alert(container)?.textContent).toContain('The back end is down');
		expect(container.querySelector('table')).toBeNull();
		expect(container.querySelector('.board')).toBeNull();
		expect(skeleton(container)).toBeNull();
	});

	it('submitting the search form stays on the page (default prevented) and searches for what the box holds', async () => {
		const { container } = await render(Page);
		await settle();
		const box = container.querySelector<HTMLInputElement>('input[type="search"]')!;
		box.value = 'Acme';
		const form = container.querySelector('form')!;
		const submit = new SubmitEvent('submit', { bubbles: true, cancelable: true });
		form.dispatchEvent(submit);
		await settle();
		expect(submit.defaultPrevented).toBe(true);
		expect(navs.map((n) => n.url)).toEqual(['/cases?q=Acme']);
	});

	it('the assignee select offers every user but analysts and admins, in the order given', async () => {
		refUsers.list = [
			{ id: 'U1', name: 'Ana Analyst', role: 'analyst' },
			{ id: 'U2', name: 'Ivan Investigator', role: 'investigator' },
			{ id: 'U3', name: 'Adam Admin', role: 'admin' },
			{ id: 'U4', name: 'Cora Compliance', role: 'compliance_officer', active: false },
			{ id: 'U5', name: 'Sam Supervisor', role: 'supervisor' }
		];
		const { container } = await render(Page);
		await settle();
		const options = [...container.querySelectorAll<HTMLOptionElement>('select[name="assignee"] option')].map((o) => [
			o.value,
			o.textContent?.trim()
		]);
		expect(options).toEqual([
			['', 'Anyone'],
			['me', 'Assigned to me'],
			['unassigned', 'Unassigned'],
			['U2', 'Ivan Investigator'],
			['U4', 'Cora Compliance'],
			['U5', 'Sam Supervisor']
		]);
	});

	it('the overdue checkbox turns the filter on, and off again when the address has it', async () => {
		const { container } = await render(Page);
		await settle();
		const box = () => container.querySelector<HTMLInputElement>('label.checkbox input[type="checkbox"]')!;
		expect(box().checked).toBe(false);
		box().click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?overdue=true']);
		await land(navs[0]);
		expect(box().checked).toBe(true);

		box().click();
		await settle();
		expect(navs[1].url).toBe('/cases');
	});

	it('each sort header sorts by its column: descending first, and the active column the other way', async () => {
		const container = await shown('CS-FIRST');
		const header = (label: string) =>
			[...container.querySelectorAll<HTMLButtonElement>('thead button.sort-header')].find((b) => b.textContent?.trim() === label)!;
		for (const label of ['Case', 'Subject', 'Priority', 'Status', 'Exposure', 'Updated', 'Due']) {
			header(label).click();
			await settle();
		}
		expect(navs.map((n) => n.url)).toEqual([
			'/cases?sort=id',
			'/cases?sort=customerName',
			'/cases?sort=priority',
			'/cases?sort=status',
			'/cases?sort=totalAmount',
			'/cases?dir=asc',
			'/cases?sort=dueAt'
		]);
	});

	it('a sort header on a page past the first sorts from page 1, keeping the other filters', async () => {
		page.state = { caseSearch: '?type=aml&sort=priority&dir=asc&page=3' };
		const container = await shown('CS-FIRST');
		[...container.querySelectorAll<HTMLButtonElement>('thead button.sort-header')].find((b) => b.textContent?.trim() === 'Priority')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?type=aml&sort=priority']);
	});

	it('the rows-per-page select sets the page size and goes back to page 1', async () => {
		page.state = { caseSearch: '?page=2' };
		const container = await shown('CS-FIRST');
		const size = container.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')!;
		expect(size.value).toBe('20');
		size.value = '50';
		size.dispatchEvent(new Event('change', { bubbles: true }));
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?pageSize=50']);
		expect(calls[0].query.pageSize).toBe(20);
	});
});

// Round 4 (the person's instruction, after the review of 8e7f1c1): every control a person operates on the page has a
// test that fails when its binding is broken. Covered above: the search form and the search box's own event, Try
// again, the overdue checkbox, the sort headers, rows per page. Here: the view switch, New case, the status, type,
// priority and assignee selects, Clear filters, the pager's previous and next, and the links that open a case.
describe('case list page: every other control a person operates', () => {
	type Session = { token: string; user: { id: string; name: string; role: string }; expiresAt: string } | null;
	const signIn = (role: string | null) =>
		(auth as unknown as { setSession(s: Session): void }).setSession(
			role === null
				? null
				: { token: 't', user: { id: 'U9', name: 'Test User', role }, expiresAt: '2099-01-01T00:00:00.000Z' }
		);

	beforeEach(() => {
		calls.length = 0;
		navs.length = 0;
		page.url = new URL('http://localhost/cases');
		page.state = {};
		refUsers.list = [];
		signIn(null);
	});

	afterEach(() => {
		signIn(null);
		document.body.innerHTML = '';
	});

	async function shownWith(answer: Paged<Case>): Promise<HTMLElement> {
		const { container } = await render(Page);
		await settle();
		calls[0].resolve(answer);
		await settle();
		return container;
	}

	const button = (container: HTMLElement, label: string) =>
		[...container.querySelectorAll<HTMLButtonElement>('button')].find(
			(b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label
		);

	it('the view switch: Board shows the board, Table goes back to the table, each from page 1', async () => {
		page.state = { caseSearch: '?type=aml&page=2' };
		const { container } = await render(Page);
		await settle();
		button(container, 'Board')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?type=aml&view=board']);

		await land(navs[0]);
		expect(button(container, 'Board')!.classList.contains('is-active')).toBe(true);
		button(container, 'Table')!.click();
		await settle();
		expect(navs[1].url).toBe('/cases?type=aml');
	});

	it('New case links to /cases/new for an investigator, a compliance officer and an admin, and is not there for an analyst', async () => {
		for (const role of ['investigator', 'compliance_officer', 'admin']) {
			signIn(role);
			const { container, unmount } = await render(Page);
			await settle();
			const link = [...container.querySelectorAll('a')].find((a) => a.textContent?.trim() === 'New case');
			expect(link?.getAttribute('href'), role).toBe('/cases/new');
			unmount();
		}
		signIn('analyst');
		const { container } = await render(Page);
		await settle();
		expect([...container.querySelectorAll('a')].some((a) => a.textContent?.trim() === 'New case')).toBe(false);
	});

	it('the status, type, priority and assignee selects each set their filter and go back to page 1', async () => {
		refUsers.list = [{ id: 'U2', name: 'Ivan Investigator', role: 'investigator' }];
		page.state = { caseSearch: '?page=3' };
		const { container } = await render(Page);
		await settle();
		await select(container, 'status', 'closed');
		await select(container, 'type', 'fraud');
		await select(container, 'priority', 'critical');
		await select(container, 'assignee', 'U2');
		// No navigation lands here, so each change builds on the one before (the pending address).
		expect(navs.map((n) => n.url)).toEqual([
			'/cases?status=closed',
			'/cases?status=closed&type=fraud',
			'/cases?status=closed&priority=critical&type=fraud',
			'/cases?status=closed&priority=critical&type=fraud&assignee=U2'
		]);
	});

	it('each select, changed on its own, sends only its own filter', async () => {
		refUsers.list = [{ id: 'U2', name: 'Ivan Investigator', role: 'investigator' }];
		const changes: [string, string, string][] = [
			['status', 'all', '/cases?status=all'],
			['type', 'kyc', '/cases?type=kyc'],
			['priority', 'low', '/cases?priority=low'],
			['assignee', 'unassigned', '/cases?assignee=unassigned']
		];
		for (const [name, value, url] of changes) {
			navs.length = 0;
			const { container, unmount } = await render(Page);
			await settle();
			await select(container, name, value);
			expect(navs.map((n) => n.url), name).toEqual([url]);
			unmount();
		}
	});

	it('Clear filters, on an empty list, drops every filter', async () => {
		page.state = { caseSearch: '?q=zzz&type=fraud&priority=low&overdue=true&page=2' };
		const container = await shownWith(paged());
		button(container, 'Clear filters')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases']);
	});

	it('Clear filters, on an empty board, keeps the board', async () => {
		page.state = { caseSearch: '?view=board&type=fraud' };
		const container = await shownWith(paged());
		button(container, 'Clear filters')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?view=board']);
	});

	it("the pager's Next and Previous go one page on and back, keeping the other filters", async () => {
		page.state = { caseSearch: '?type=aml&page=2' };
		const container = await shownWith({ ...paged('CS-1'), total: 60, page: 2 });
		expect(container.querySelector('.pagination__page')?.textContent).toContain('Page 2 / 3');
		button(container, 'Next page')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?type=aml&page=3']);

		await land(navs[0]);
		calls.at(-1)!.resolve({ ...paged('CS-1'), total: 60, page: 3 });
		await settle();
		expect(button(container, 'Next page')!.disabled).toBe(true);
		button(container, 'Previous page')!.click();
		await settle();
		expect(navs[1].url).toBe('/cases?type=aml&page=2');
	});

	// Round 5 (review of 455d4e0): each filter control shows the filter the address holds, so a shared link opens
	// with the search box, the selects and the checkbox set as the list is filtered.
	it('a link with every filter set opens with each filter control showing it', async () => {
		refUsers.list = [
			{ id: 'U1', name: 'Ann Analyst', role: 'analyst' },
			{ id: 'U2', name: 'Ivan Investigator', role: 'investigator' }
		];
		page.url = new URL('http://localhost/cases?q=ACME&status=closed&type=fraud&priority=critical&assignee=U2&overdue=true');
		const { container } = await render(Page);
		await settle();
		expect(calls[0].query).toMatchObject({ q: 'ACME', status: 'closed', type: 'fraud', priority: 'critical', assignee: 'U2' });
		const control = <T extends Element>(selector: string) => container.querySelector<T>(selector)!;
		expect(control<HTMLInputElement>('input[type="search"]').value).toBe('ACME');
		expect(control<HTMLSelectElement>('select[name="status"]').value).toBe('closed');
		expect(control<HTMLSelectElement>('select[name="type"]').value).toBe('fraud');
		expect(control<HTMLSelectElement>('select[name="priority"]').value).toBe('critical');
		expect(control<HTMLSelectElement>('select[name="assignee"]').value).toBe('U2');
		expect(control<HTMLInputElement>('input[type="checkbox"]').checked).toBe(true);
	});

	it('a link with the other values of each filter opens with each control showing them, and no filter shows the defaults', async () => {
		page.url = new URL('http://localhost/cases?q=Northwind&status=all&type=kyc&priority=low&assignee=unassigned');
		const linked = await render(Page);
		await settle();
		const shown = (container: HTMLElement) => ({
			q: container.querySelector<HTMLInputElement>('input[type="search"]')!.value,
			status: container.querySelector<HTMLSelectElement>('select[name="status"]')!.value,
			type: container.querySelector<HTMLSelectElement>('select[name="type"]')!.value,
			priority: container.querySelector<HTMLSelectElement>('select[name="priority"]')!.value,
			assignee: container.querySelector<HTMLSelectElement>('select[name="assignee"]')!.value,
			overdue: container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked
		});
		expect(shown(linked.container)).toEqual({
			q: 'Northwind',
			status: 'all',
			type: 'kyc',
			priority: 'low',
			assignee: 'unassigned',
			overdue: false
		});
		linked.unmount();

		page.url = new URL('http://localhost/cases');
		const plain = await render(Page);
		await settle();
		expect(shown(plain.container)).toEqual({ q: '', status: 'active', type: '', priority: '', assignee: '', overdue: false });
	});

	it('a case opens from its row in the table', async () => {
		const container = await shownWith(paged('CS-11', 'CS-12'));
		expect([...container.querySelectorAll('tbody a.link-strong')].map((a) => a.getAttribute('href'))).toEqual([
			'/cases/CS-11',
			'/cases/CS-12'
		]);
	});

	it('a case opens from its card on the board', async () => {
		page.state = { caseSearch: '?view=board' };
		const container = await shownWith(paged('CS-21'));
		expect([...container.querySelectorAll('a.board__card')].map((a) => a.getAttribute('href'))).toEqual(['/cases/CS-21']);
	});
});
