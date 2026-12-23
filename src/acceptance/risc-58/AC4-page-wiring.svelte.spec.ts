// RISC-58 AC4, the page's wiring the blind review found untested (send-back of 2026-12-22): each control writes the
// old component's address, and the two navigation faults stay fixed.
// - Sorting, paging and the page size write the old `update` addresses (risc-lab cba2465, sar-list.component.ts:
//   (sortChange)="update($event)", (pageChange)="update({ page: $event })", (pageSizeChange)="update({ pageSize: $event })").
// - The row opens /sar/<id> (the old (click)="open(s)"), a full navigation, not a shallow one.
// - The SAR id link lets its click reach the document, where SvelteKit's router takes it (a stopped click makes the
//   browser load the whole app again), and the row does not open the SAR a second time.
// - Enter in the search box fires both the box's "search" event and the form's submit; the two write one address, as
//   the old Router ignored a navigation to the address it was already at. A search for the address the page is
//   already at writes none.
// Same stand-ins as AC4-page-requests.svelte.spec.ts: `api.get` answered by hand, `goto` recorded, `$app/state` from
// page-state.svelte.ts. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick, type Component } from 'svelte';
import { api } from '../../lib/core/http/api';
import { page } from './page-state.svelte';

type Call = { url: string; resolve: (v: unknown) => void; reject: (e: unknown) => void };
type Nav = { url: string; opts: { shallow?: boolean; state?: { sarSearch?: string } } | undefined; land: () => void };

const navs = vi.hoisted(() => [] as Nav[]);
vi.mock('$app/navigation', () => ({
	goto: (url: string, opts?: Nav['opts']) =>
		new Promise<void>((resolve) => {
			navs.push({ url, opts, land: resolve });
		})
}));
vi.mock('$app/state', async () => await import('./page-state.svelte'));

const PAGE_PATH = '/src/routes/(app)/sar/+page.svelte';
const pages = import.meta.glob('/src/routes/**/sar/+page.svelte');

let calls: Call[] = [];

async function sarPage(): Promise<Component> {
	const importer = pages[PAGE_PATH];
	if (!importer) throw new Error(`${PAGE_PATH} is missing`);
	return ((await importer()) as { default: Component }).default;
}

async function settle(): Promise<void> {
	await tick();
	await new Promise((r) => setTimeout(r, 0));
	await tick();
}

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

const isCount = (c: Call) => new URL(c.url, 'http://localhost').searchParams.get('pageSize') === '1000' && !c.url.includes('&');

function sar(id: string) {
	return {
		id,
		caseId: `CS-${id}`,
		customerId: 'C1',
		customerName: `Subject of ${id}`,
		status: 'draft',
		jurisdiction: 'FinCEN (US)',
		amount: 1000,
		typologies: [],
		subjects: [],
		narrative: '',
		preparedBy: 'Ivan Investigator',
		updatedAt: '2026-12-01T00:00:00.000Z',
		createdAt: '2026-12-01T00:00:00.000Z'
	};
}

/** The page on /sar<search>, shown with `total` SARs of which the rows `ids`. */
async function shown(search: string, total: number, ...ids: string[]): Promise<HTMLElement> {
	page.url = new URL(`http://localhost/sar${search}`);
	const Page = await sarPage();
	const c = (await render(Page)).container;
	await until(() => calls.some(isCount) && calls.some((x) => !isCount(x)), 'the count and list requests');
	calls.find(isCount)!.resolve({ items: [], total: 0, page: 1, pageSize: 1000 });
	const f = new URLSearchParams(search);
	calls.find((x) => !isCount(x))!.resolve({
		items: ids.map(sar),
		total,
		page: Number(f.get('page') ?? 1),
		pageSize: Number(f.get('pageSize') ?? 20)
	});
	await until(() => c.querySelectorAll('tbody tr').length === ids.length, 'the rows');
	await settle();
	return c;
}

const header = (c: HTMLElement, label: string) =>
	[...c.querySelectorAll<HTMLButtonElement>('th button.sort-header')].find((b) => b.textContent?.trim() === label)!;
const box = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[type="search"][aria-label="Search SARs"]')!;
const shallow = (n: Nav) => ({ url: n.url, shallow: n.opts?.shallow, sarSearch: n.opts?.state?.sarSearch });

beforeEach(() => {
	calls = [];
	navs.length = 0;
	page.url = new URL('http://localhost/sar');
	page.state = {};
	vi.spyOn(api, 'get').mockImplementation(((url: string) =>
		new Promise((resolve, reject) => {
			calls.push({ url: String(url), resolve, reject });
		})) as never);
});

afterEach(() => {
	vi.restoreAllMocks();
	document.body.innerHTML = '';
});

describe('RISC-58 AC4 sorting, paging and page size write the old addresses', () => {
	it('AC4 a click on an idle sort header sorts by it, descending, from page 1', async () => {
		const c = await shown('?page=2', 40, 'SAR-1');
		header(c, 'SAR').click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?sort=id', shallow: true, sarSearch: '?sort=id' }]);
	});

	it('AC4 a click on the active sort header (Updated, descending) turns it ascending', async () => {
		const c = await shown('', 1, 'SAR-1');
		header(c, 'Updated').click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?dir=asc', shallow: true, sarSearch: '?dir=asc' }]);
	});

	it('AC4 Next page writes the next page, keeping the other filters', async () => {
		const c = await shown('?status=draft&page=2', 100, 'SAR-1');
		c.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!.click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?status=draft&page=3', shallow: true, sarSearch: '?status=draft&page=3' }]);
	});

	it('AC4 Previous page back to page 1 leaves the page out of the address', async () => {
		const c = await shown('?status=draft&page=2', 100, 'SAR-1');
		c.querySelector<HTMLButtonElement>('button[aria-label="Previous page"]')!.click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?status=draft', shallow: true, sarSearch: '?status=draft' }]);
	});

	it.each([
		['SAR', 'id'],
		['Subject', 'customerName'],
		['Status', 'status'],
		['Amount', 'amount']
	])('AC4 the "%s" header sorts by %s, descending, from page 1', async (label, key) => {
		const c = await shown('?page=2', 40, 'SAR-1');
		header(c, label).click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: `/sar?sort=${key}`, shallow: true, sarSearch: `?sort=${key}` }]);
	});

	it('AC4 only SAR, Subject, Status, Amount and Updated are sortable, as in the old template', async () => {
		const c = await shown('', 1, 'SAR-1');
		const sortable = [...c.querySelectorAll('th button.sort-header')].map((b) => b.textContent?.trim());
		expect(sortable).toEqual(['SAR', 'Subject', 'Status', 'Amount', 'Updated']);
		const plain = [...c.querySelectorAll('thead th')].filter((th) => !th.querySelector('button')).map((th) => th.textContent?.trim());
		expect(plain).toEqual(['Jurisdiction', 'Prepared by']);
	});

	it('AC4 a click on the sorted header of an ascending sort turns it descending (dir left out)', async () => {
		const c = await shown('?sort=amount&dir=asc', 1, 'SAR-1');
		header(c, 'Amount').click();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?sort=amount', shallow: true, sarSearch: '?sort=amount' }]);
	});

	it('AC4 the page size writes pageSize, from page 1', async () => {
		const c = await shown('?page=3', 100, 'SAR-1');
		const select = c.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')!;
		select.value = '50';
		select.dispatchEvent(new Event('change', { bubbles: true }));
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?pageSize=50', shallow: true, sarSearch: '?pageSize=50' }]);
	});
});

describe('RISC-58 AC4 opening a SAR', () => {
	it('AC4 the header link "Cases awaiting SAR decision" goes to the cases pending review or escalated', async () => {
		const c = await shown('', 1, 'SAR-1');
		const link = [...c.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.trim() === 'Cases awaiting SAR decision');
		expect(link?.getAttribute('href')).toBe('/cases?status=pending_review,escalated');
	});

	it('AC4 each row links its SAR id to /sar/<id>', async () => {
		const c = await shown('', 2, 'SAR-1', 'SAR-2');
		expect([...c.querySelectorAll('tbody a.link-strong')].map((a) => a.getAttribute('href'))).toEqual(['/sar/SAR-1', '/sar/SAR-2']);
	});

	it('AC4 a click on the row opens /sar/<id>, a full navigation', async () => {
		const c = await shown('', 2, 'SAR-1', 'SAR-2');
		c.querySelectorAll<HTMLTableRowElement>('tbody tr')[1]!.querySelector<HTMLElement>('td:nth-child(2)')!.click();
		await settle();
		expect(navs.map((n) => ({ url: n.url, shallow: n.opts?.shallow }))).toEqual([{ url: '/sar/SAR-2', shallow: undefined }]);
	});

	it("AC4 a click on the SAR id link reaches the document (SvelteKit's router) and the row does not open it again", async () => {
		const c = await shown('', 1, 'SAR-7');
		let reached = 0;
		// Capture: keep the test's own frame from following the link. Bubble: what SvelteKit's router listens on.
		const hold = (e: Event) => e.preventDefault();
		const seen = (e: Event) => {
			if ((e.target as Element).closest('a')?.getAttribute('href') === '/sar/SAR-7') reached++;
		};
		document.addEventListener('click', hold, true);
		document.addEventListener('click', seen);
		try {
			c.querySelector<HTMLAnchorElement>('tbody a.link-strong')!.click();
			await settle();
		} finally {
			document.removeEventListener('click', hold, true);
			document.removeEventListener('click', seen);
		}
		expect(reached, 'the click reached the document').toBe(1);
		expect(navs, 'the row did not navigate as well').toEqual([]);
	});
});

describe('RISC-58 AC4 Enter in the search box writes one address', () => {
	it('AC4 the "search" event and the submit that Enter fires write one address, not two', async () => {
		const c = await shown('', 1, 'SAR-1');
		box(c).value = 'Acme';
		box(c).dispatchEvent(new Event('search'));
		c.querySelector<HTMLFormElement>('form.toolbar')!.requestSubmit();
		await settle();
		expect(navs.map(shallow)).toEqual([{ url: '/sar?q=Acme', shallow: true, sarSearch: '?q=Acme' }]);
	});

	it('AC4 once the search has landed, Enter again with the same text writes no address and sends no request', async () => {
		const c = await shown('', 1, 'SAR-1');
		box(c).value = 'Acme';
		box(c).dispatchEvent(new Event('search'));
		await settle();
		page.state = { sarSearch: '?q=Acme' };
		flushSync();
		navs[0]!.land();
		await settle();
		const before = calls.length;
		box(c).dispatchEvent(new Event('search'));
		c.querySelector<HTMLFormElement>('form.toolbar')!.requestSubmit();
		await settle();
		expect(navs).toHaveLength(1);
		expect(calls.length).toBe(before);
	});

	it('AC4 a search for the address the page was opened at writes none', async () => {
		const c = await shown('?q=Acme', 1, 'SAR-1');
		box(c).dispatchEvent(new Event('search'));
		c.querySelector<HTMLFormElement>('form.toolbar')!.requestSubmit();
		await settle();
		expect(navs).toEqual([]);
	});
});
