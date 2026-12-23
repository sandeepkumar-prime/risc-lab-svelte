// RISC-58 AC4, the page's guards the second blind review found removable with every test passing (send-back of
// 2026-12-22, head 670dd4a), and every other condition of the page no test pinned. Each is the old component's
// (risc-lab cba2465, features/sar/sar-list.component.ts):
// - switchMap: a superseded or left load shows nothing, neither its answer nor its error, and ends no loading state;
// - the address asked for and not yet reached (this app's own, for its asynchronous goto) is forgotten once reached,
//   and only then;
// - *ngIf="error", "loading && !result", "!error && result", [class.is-loading], the empty state, Clear, and the row's
//   optional lines.
// The third blind review (head 3bb063c) found two more: the page must read the address a shallow navigation reached
// even when it is empty (`??`, not `||`, over the address it was opened at), and the sort headers must show the sort
// of that address (the old [state]="sortState" bound to the filters), not a fixed one.
// Same stand-ins as AC4-page-requests.svelte.spec.ts: `api.get` answered by hand, `goto` recorded, `$app/state` from
// page-state.svelte.ts. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick, type Component } from 'svelte';
import { api } from '../../lib/core/http/api';
import { money, relativeTime } from '../../lib/format';
import { page } from './page-state.svelte';

type Call = { url: string; signal?: AbortSignal; resolve: (v: unknown) => void; reject: (e: unknown) => void };
type Nav = { url: string; land: () => void };

const navs = vi.hoisted(() => [] as Nav[]);
vi.mock('$app/navigation', () => ({
	goto: (url: string) =>
		new Promise<void>((resolve) => {
			navs.push({ url, land: resolve });
		})
}));
vi.mock('$app/state', async () => await import('./page-state.svelte'));

const PAGE_PATH = '/src/routes/(app)/sar/+page.svelte';
const pages = import.meta.glob('/src/routes/**/sar/+page.svelte');

let calls: Call[] = [];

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

const isCount = (c: Call) => c.url.endsWith('?pageSize=1000');
const counts = () => calls.filter(isCount);
const lists = () => calls.filter((c) => !isCount(c));

function sar(id: string, more: Record<string, unknown> = {}) {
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
		createdAt: '2026-12-01T00:00:00.000Z',
		...more
	};
}
const paged = (...ids: string[]) => ({ items: ids.map((id) => sar(id)), total: ids.length, page: 1, pageSize: 20 });

const ids = (c: HTMLElement) => [...c.querySelectorAll('tbody a.link-strong')].map((a) => a.textContent?.trim());
const alert = (c: HTMLElement) => c.querySelector('[role="alert"]');
const skeletons = (c: HTMLElement) => c.querySelectorAll('.skeleton').length;
const dimmed = (c: HTMLElement) => c.querySelector('.table-wrap')?.classList.contains('is-loading');
const pagination = (c: HTMLElement) => c.querySelector('app-pagination');
const button = (c: HTMLElement, label: string) => [...c.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
const strip = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('.status-strip__item')];
const box = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[type="search"]')!;

function searchFor(c: HTMLElement, q: string): void {
	box(c).value = q;
	box(c).dispatchEvent(new Event('search'));
}

function choose(c: HTMLElement, j: string): void {
	const select = c.querySelector<HTMLSelectElement>('select[aria-label="Jurisdiction"]')!;
	select.value = j;
	select.dispatchEvent(new Event('change', { bubbles: true }));
}

/** The page on /sar<search>, its two requests sent and not answered. */
async function open(search = '') {
	page.url = new URL(`http://localhost/sar${search}`);
	const importer = pages[PAGE_PATH];
	if (!importer) throw new Error(`${PAGE_PATH} is missing`);
	const Page = ((await importer()) as { default: Component }).default;
	const screen = await render(Page);
	await until(() => counts().length === 1 && lists().length === 1, 'the count and list requests');
	await settle();
	return screen;
}

/** The page with its first list answered. */
async function shown(search = '', ...sarIds: string[]): Promise<HTMLElement> {
	const c = (await open(search)).container;
	counts()[0]!.resolve(paged());
	lists()[0]!.resolve(paged(...sarIds));
	await settle();
	expect(ids(c)).toEqual(sarIds);
	return c;
}

/** The address changes under the page: a shallow navigation reached, or Back. */
async function at(state: { sarSearch?: string }): Promise<void> {
	page.state = state;
	flushSync();
	await settle();
}

/** A shallow navigation landing: page.state is set, then goto's promise resolves. */
async function land(nav: Nav): Promise<void> {
	await at({ sarSearch: new URL(nav.url, 'http://localhost').search });
	nav.land();
	await settle();
}

beforeEach(() => {
	calls = [];
	navs.length = 0;
	page.url = new URL('http://localhost/sar');
	page.state = {};
	vi.spyOn(api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) =>
		new Promise((resolve, reject) => {
			calls.push({ url: String(url), signal: options?.signal, resolve, reject });
		})) as never);
});

afterEach(() => {
	vi.restoreAllMocks();
	document.body.innerHTML = '';
});

describe('RISC-58 AC4 a load that a newer one replaced', () => {
	it('AC4 its abort shows no error and does not end the loading of the newer one', async () => {
		const c = await shown('', 'SAR-FIRST');
		await at({ sarSearch: '?status=draft' });
		await at({ sarSearch: '?status=filed' });
		expect(lists()).toHaveLength(3);
		lists()[1]!.reject(new DOMException('The operation was aborted.', 'AbortError'));
		await settle();
		expect(alert(c)).toBeNull();
		expect(ids(c)).toEqual(['SAR-FIRST']);
		expect(dimmed(c)).toBe(true);
		lists()[2]!.resolve(paged('SAR-NEW'));
		await settle();
		expect(alert(c)).toBeNull();
		expect(ids(c)).toEqual(['SAR-NEW']);
		expect(dimmed(c)).toBe(false);
	});

	it('AC4 its failure arriving after the newer answer leaves that answer shown', async () => {
		const c = await shown('', 'SAR-FIRST');
		await at({ sarSearch: '?status=draft' });
		await at({ sarSearch: '?status=filed' });
		lists()[2]!.resolve(paged('SAR-NEW'));
		await settle();
		lists()[1]!.reject(new Error('late failure'));
		await settle();
		expect(alert(c)).toBeNull();
		expect(ids(c)).toEqual(['SAR-NEW']);
	});

	it('AC4 its answer arriving before the newer one does not show and does not end the loading', async () => {
		const c = await shown('', 'SAR-FIRST');
		await at({ sarSearch: '?status=draft' });
		await at({ sarSearch: '?status=filed' });
		lists()[1]!.resolve(paged('SAR-OLD'));
		await settle();
		expect(ids(c)).toEqual(['SAR-FIRST']);
		expect(dimmed(c)).toBe(true);
	});

	it('AC4 leaving the page cancels the list request in flight', async () => {
		const screen = await open();
		expect(lists()[0]!.signal?.aborted).toBe(false);
		await screen.unmount();
		expect(lists()[0]!.signal?.aborted).toBe(true);
	});
});

describe('RISC-58 AC4 the address asked for and not yet reached', () => {
	it('AC4 a filter, Back, then the same filter again filters again', async () => {
		const c = await shown('', 'SAR-1');
		choose(c, 'NCA (UK)');
		await settle();
		await land(navs[0]!);
		await at({});
		choose(c, 'NCA (UK)');
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar?jurisdiction=NCA%20(UK)', '/sar?jurisdiction=NCA%20(UK)']);
	});

	it('AC4 after Back, another control builds on the address shown, not on the one left', async () => {
		const c = await shown('', 'SAR-1');
		choose(c, 'NCA (UK)');
		await settle();
		await land(navs[0]!);
		await at({});
		searchFor(c, 'Acme');
		await settle();
		expect(navs[1]!.url).toBe('/sar?q=Acme');
	});

	it('AC4 an earlier change landing does not lose a later one still on its way', async () => {
		const c = await shown('', 'SAR-1');
		choose(c, 'NCA (UK)');
		searchFor(c, 'Acme');
		await settle();
		await land(navs[0]!);
		// The box shows the landed address again; the third change comes from the strip.
		strip(c)[0]!.click();
		await settle();
		const third = new URL(navs[2]!.url, 'http://localhost').searchParams;
		expect(navs).toHaveLength(3);
		expect(third.get('q')).toBe('Acme');
		expect(third.get('jurisdiction')).toBe('NCA (UK)');
		expect(third.get('status')).toBe('draft');
	});

	it('AC4 the same status clicked twice before the first click lands filters, then clears', async () => {
		const c = await shown('', 'SAR-1');
		strip(c)[0]!.click();
		strip(c)[0]!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar?status=draft', '/sar']);
	});
});

describe('RISC-58 AC4 what shows while loading, after a failure and with no result', () => {
	it('AC4 the first load shows eight skeleton rows and nothing else, until its answer', async () => {
		const c = (await open()).container;
		expect(skeletons(c)).toBe(8);
		expect(c.querySelector('table')).toBeNull();
		expect(pagination(c)).toBeNull();
		expect(c.textContent).not.toContain('No SARs match');
		lists()[0]!.resolve(paged('SAR-1'));
		await settle();
		expect(skeletons(c)).toBe(0);
		expect(ids(c)).toEqual(['SAR-1']);
		expect(dimmed(c)).toBe(false);
	});

	it('AC4 a reload keeps the rows shown, dimmed, with no skeleton', async () => {
		const c = await shown('', 'SAR-1');
		await at({ sarSearch: '?status=draft' });
		expect(ids(c)).toEqual(['SAR-1']);
		expect(dimmed(c)).toBe(true);
		expect(skeletons(c)).toBe(0);
	});

	it('AC4 a failed first load shows the error without the skeleton; Try again brings the skeleton back', async () => {
		const c = (await open()).container;
		lists()[0]!.reject(new Error('The back end is down'));
		await settle();
		expect(alert(c)?.textContent).toContain('The back end is down');
		expect(skeletons(c)).toBe(0);
		button(c, 'Try again')!.click();
		await settle();
		expect(alert(c)).toBeNull();
		expect(skeletons(c)).toBe(8);
	});

	it('AC4 a failed reload hides the rows and paging of the load before; Try again shows them dimmed, then the answer', async () => {
		const c = await shown('', 'SAR-1');
		expect(pagination(c)).not.toBeNull();
		await at({ sarSearch: '?status=draft' });
		lists()[1]!.reject(new Error('The back end is down'));
		await settle();
		expect(alert(c)?.textContent).toContain('The back end is down');
		expect(c.querySelector('table')).toBeNull();
		expect(pagination(c)).toBeNull();
		expect(skeletons(c)).toBe(0);
		button(c, 'Try again')!.click();
		await settle();
		expect(alert(c)).toBeNull();
		expect(ids(c)).toEqual(['SAR-1']);
		expect(dimmed(c)).toBe(true);
		lists()[2]!.resolve(paged('SAR-2'));
		await settle();
		expect(ids(c)).toEqual(['SAR-2']);
		expect(dimmed(c)).toBe(false);
	});

	it('AC4 a failed reload after an empty result hides "No SARs match"', async () => {
		const c = await shown('');
		expect(c.textContent).toContain('No SARs match');
		await at({ sarSearch: '?status=draft' });
		lists()[1]!.reject(new Error('The back end is down'));
		await settle();
		expect(c.textContent).not.toContain('No SARs match');
	});

	it('AC4 a change of filter after a failure clears the error at once', async () => {
		const c = (await open()).container;
		lists()[0]!.reject(new Error('The back end is down'));
		await settle();
		await at({ sarSearch: '?status=draft' });
		expect(alert(c)).toBeNull();
	});

	it('AC4 no SAR found shows "No SARs match" and no table; a SAR found shows the table and not the message', async () => {
		const c = await shown('');
		expect(c.textContent).toContain('No SARs match');
		expect(c.textContent).toContain('SARs are drafted from a case once suspicion is confirmed.');
		expect(c.querySelector('table')).toBeNull();
		await at({ sarSearch: '?status=draft' });
		lists()[1]!.resolve(paged('SAR-1'));
		await settle();
		expect(ids(c)).toEqual(['SAR-1']);
		expect(c.textContent).not.toContain('No SARs match');
	});

	it('AC4 the paging shows the page and size of the address and the total of the answer', async () => {
		const c = (await open('?page=2&pageSize=10')).container;
		lists()[0]!.resolve({ items: [sar('SAR-1')], total: 45, page: 2, pageSize: 10 });
		await settle();
		expect(c.querySelector('.pagination__summary')?.textContent).toBe('11–20 of 45');
		expect(c.querySelector('.pagination__page')?.textContent).toBe('Page 2 / 5');
	});
});

describe('RISC-58 AC4 Clear', () => {
	it.each(['?q=Acme', '?status=draft', '?jurisdiction=NCA%20(UK)'])('AC4 shows with only %s set', async (search) => {
		const c = await shown(search, 'SAR-1');
		expect(button(c, 'Clear')).toBeDefined();
	});

	it.each(['', '?sort=amount&dir=asc&page=2&pageSize=50'])('AC4 does not show on "/sar%s", with no search, status or jurisdiction', async (search) => {
		const c = await shown(search, 'SAR-1');
		expect(button(c, 'Clear')).toBeUndefined();
	});
});

describe('RISC-58 AC4 the row', () => {
	const cells = (c: HTMLElement, row: number) =>
		[...c.querySelectorAll('tbody tr')[row]!.querySelectorAll('td')].map((td) => td.textContent?.replace(/\s+/g, ' ').trim());

	it('AC4 shows the reference, the reviewer and the typologies when the SAR has them, and not when it does not', async () => {
		const c = (await open()).container;
		const full = sar('SAR-1', {
			status: 'filed',
			amount: 25000,
			typologies: ['Structuring', 'Layering'],
			referenceNo: 'REF-9',
			reviewer: 'Olivia Officer'
		});
		lists()[0]!.resolve({ items: [full, sar('SAR-2')], total: 2, page: 1, pageSize: 20 });
		await settle();
		const [id, subject, status, jurisdiction, amount, prepared, updated] = cells(c, 0);
		expect(id).toBe('SAR-1 CS-SAR-1');
		expect(subject).toBe('Subject of SAR-1Structuring, Layering');
		expect(status).toMatch(/REF-9$/);
		expect(jurisdiction).toBe('FinCEN (US)');
		expect(amount).toBe(money(25000));
		expect(prepared).toBe('Ivan InvestigatorReviewed by Olivia Officer');
		expect(updated).toBe(relativeTime('2026-12-01T00:00:00.000Z'));

		const bare = c.querySelectorAll('tbody tr')[1]!.querySelectorAll('td');
		expect(cells(c, 1)[1]).toBe('Subject of SAR-2No typology selected');
		expect(bare[2]!.querySelector('.mono')).toBeNull();
		expect(cells(c, 1)[5]).toBe('Ivan Investigator');
	});
});

describe('RISC-58 AC4 the page follows the address a shallow navigation reached, not the one it was opened at', () => {
	const header = (c: HTMLElement, label: string) =>
		[...c.querySelectorAll<HTMLButtonElement>('th button.sort-header')].find((b) => b.textContent?.trim() === label)!;
	const sortMarks = (c: HTMLElement) =>
		Object.fromEntries([...c.querySelectorAll('thead th[aria-sort]')].map((th) => [th.textContent?.trim(), th.getAttribute('aria-sort')]));

	it('AC4 opened at /sar?status=draft, Clear lands on /sar and shows every SAR again, unfiltered', async () => {
		const c = await shown('?status=draft', 'SAR-1');
		expect(strip(c).filter((b) => b.classList.contains('is-active'))).toHaveLength(1);
		button(c, 'Clear')!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar']);
		await land(navs[0]!);
		expect(lists()).toHaveLength(2);
		expect(lists()[1]!.url).not.toContain('status');
		lists()[1]!.resolve(paged('SAR-1', 'SAR-2'));
		await settle();
		expect(ids(c)).toEqual(['SAR-1', 'SAR-2']);
		expect(strip(c).filter((b) => b.classList.contains('is-active'))).toHaveLength(0);
		expect(button(c, 'Clear')).toBeUndefined();
	});

	it('AC4 a column clicked twice sorts descending, then ascending, and its header is the one marked each time', async () => {
		const c = await shown('', 'SAR-1');
		expect(sortMarks(c)).toEqual({ SAR: 'none', Subject: 'none', Status: 'none', Amount: 'none', Updated: 'descending' });
		header(c, 'Amount').click();
		await settle();
		await land(navs[0]!);
		lists()[1]!.resolve(paged('SAR-1'));
		await settle();
		expect(sortMarks(c)).toEqual({ SAR: 'none', Subject: 'none', Status: 'none', Amount: 'descending', Updated: 'none' });
		header(c, 'Amount').click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar?sort=amount', '/sar?sort=amount&dir=asc']);
		await land(navs[1]!);
		lists()[2]!.resolve(paged('SAR-1'));
		await settle();
		expect(sortMarks(c)).toEqual({ SAR: 'none', Subject: 'none', Status: 'none', Amount: 'ascending', Updated: 'none' });
		expect(header(c, 'Amount').querySelector('.sort-header__icon--idle')).toBeNull();
		expect(header(c, 'Updated').querySelector('.sort-header__icon--idle')).not.toBeNull();
	});
});
