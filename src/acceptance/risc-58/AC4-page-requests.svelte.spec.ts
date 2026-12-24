// RISC-58 AC4: the SAR list page sends the old component's requests (risc-lab cba2465,
// features/sar/sar-list.component.ts with SarService.list in core/services/compliance.service.ts):
// - on open, one count request (GET /api/sars?pageSize=1000) and one list request with the filters as the address
//   has them (the old request's parameters, from AC3-sar-list-golden.json);
// - one list request per filter change (page.state.sarSearch, SvelteKit's shallow routing), and the count request
//   is not sent again; a newer list request aborts the older, whose answer never shows (the old switchMap);
// - the app-wide request count (loading.start/stop, which the request layer writes) starts no request;
// - a failed list shows its error with Try again, keeps the filters and writes no address; Try again sends the same
//   request; a failed count request leaves the strip at '–';
// - Clear writes the empty address; the strip, the search and the jurisdiction write the old addresses, from page 1,
//   a second change before the first lands building on it.
// `api.get` is replaced by a stand-in whose answers the test settles by hand; it counts its request in flight on the
// app's loading counter, as the request layer does. The real `sars.list` runs over it. The page is found by path, so
// the placeholder page (or a missing one) fails test by test. In Chromium (design: docs/cards/RISC-58.md, Plan and
// its fresh-reader findings 1, 3 and 6).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick, type Component } from 'svelte';
import { api } from '../../lib/core/http/api';
import { loading } from '../../lib/core/services/loading.svelte';
import golden from './AC3-sar-list-golden.json';
import { page } from './page-state.svelte';

type Call = { url: string; signal?: AbortSignal; resolve: (v: unknown) => void; reject: (e: unknown) => void };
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
const COUNT: [string, string][] = [['pageSize', '1000']];
const FILTERED = '?q=Acme&status=in_review&jurisdiction=NCA%20(UK)&sort=amount&dir=asc&page=3&pageSize=50';

let calls: Call[] = [];

async function sarPage(): Promise<Component> {
	const importer = pages[PAGE_PATH];
	if (!importer) throw new Error(`${PAGE_PATH} is missing (RISC-58 is not built yet)`);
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

function parts(url: string): { path: string; query: [string, string][] } {
	const u = new URL(url, 'http://localhost');
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}
const isCount = (c: Call) => JSON.stringify(parts(c.url).query) === JSON.stringify(COUNT);
const counts = () => calls.filter(isCount);
const lists = () => calls.filter((c) => !isCount(c));
const pairs = (list: string[][]) => list as [string, string][];
const request = (search: string) => pairs(golden.addresses.find((a) => a.search === search)!.request.params);

function sar(id: string, status = 'draft') {
	return {
		id,
		caseId: `CS-${id}`,
		customerId: 'C1',
		customerName: `Subject of ${id}`,
		status,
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
const paged = (...ids: string[]) => ({ items: ids.map((id) => sar(id)), total: ids.length, page: 1, pageSize: 20 });

const ids = (c: HTMLElement) => [...c.querySelectorAll('tbody a.link-strong')].map((a) => a.textContent?.trim() ?? '');
const alert = (c: HTMLElement) => c.querySelector('[role="alert"]');
const strip = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('.status-strip .status-strip__item')];
const stripCounts = (c: HTMLElement) => strip(c).map((b) => b.querySelector('strong')?.textContent?.trim());
const button = (c: HTMLElement, label: string) => {
	const b = [...c.querySelectorAll<HTMLButtonElement>('button')].find((x) => x.textContent?.trim() === label);
	if (!b) throw new Error(`no button "${label}"`);
	return b;
};
const box = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[type="search"][aria-label="Search SARs"]')!;
const jurisdiction = (c: HTMLElement) => c.querySelector<HTMLSelectElement>('select[aria-label="Jurisdiction"]')!;

/** The page on /sar<search>, once it shows its status strip and has sent its two requests. */
async function open(search = ''): Promise<HTMLElement> {
	page.url = new URL(`http://localhost/sar${search}`);
	const Page = await sarPage();
	const c = (await render(Page)).container;
	await until(() => strip(c).length === 5, 'the status strip (RISC-58 is not built yet)');
	await until(() => counts().length >= 1 && lists().length >= 1, 'the count and list requests');
	await settle();
	return c;
}

/** The page shown with the first answers. */
async function shown(search = '', ...sarIds: string[]): Promise<HTMLElement> {
	const c = await open(search);
	counts()[0]!.resolve(paged());
	lists()[0]!.resolve(paged(...sarIds));
	await settle();
	return c;
}

/** A shallow navigation landing: SvelteKit sets page.state, then goto's promise resolves. */
async function land(nav: Nav): Promise<void> {
	page.state = { sarSearch: new URL(nav.url, 'http://localhost').search };
	flushSync();
	nav.land();
	await settle();
}

async function change(search: string): Promise<void> {
	page.state = { sarSearch: search };
	flushSync();
	await settle();
}

beforeEach(() => {
	calls = [];
	navs.length = 0;
	page.url = new URL('http://localhost/sar');
	page.state = {};
	vi.spyOn(api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		loading.start();
		return new Promise((resolve, reject) => {
			calls.push({ url: String(url), signal: options?.signal, resolve, reject });
		}).finally(() => loading.stop());
	}) as never);
	for (const k of ['post', 'patch', 'put', 'delete'] as const) vi.spyOn(api, k).mockRejectedValue(new Error(`the SAR list sent api.${k}`) as never);
});

afterEach(() => {
	vi.restoreAllMocks();
	document.body.innerHTML = '';
});

describe('RISC-58 AC4 the requests on open', () => {
	it('AC4 on open: one count request of 1000 and one list request with the default filters, both GET /api/sars', async () => {
		await open();
		await new Promise((r) => setTimeout(r, 50));
		expect(counts().map((c) => parts(c.url))).toEqual([{ path: '/api/sars', query: COUNT }]);
		expect(lists().map((c) => parts(c.url))).toEqual([{ path: '/api/sars', query: request('') }]);
		for (const k of ['post', 'patch', 'put', 'delete'] as const) expect(api[k], `api.${k}`).not.toHaveBeenCalled();
	});

	it.each(golden.addresses.filter((a) => a.search !== '').map((a) => [a.name, a] as const))(
		'AC4 address "%s": the list request has the filters as the address has them (the old request)',
		async (_name, a) => {
			await open(a.search);
			expect(lists().map((c) => parts(c.url))).toEqual([{ path: '/api/sars', query: pairs(a.request.params) }]);
			expect(counts()).toHaveLength(1);
		}
	);
});

describe('RISC-58 AC4 one list request per filter change', () => {
	it('AC4 each change of the address sends one list request with its filters; the count request is not sent again', async () => {
		const c = await shown('', 'SAR-1');
		await change('?status=filed');
		await until(() => lists().length === 2, 'the second list request');
		expect(parts(lists()[1]!.url).query).toEqual(request('?status=filed'));
		lists()[1]!.resolve(paged('SAR-2'));
		await settle();
		const every = golden.addresses.find((a) => a.name === 'every filter')!;
		await change(every.search);
		await until(() => lists().length === 3, 'the third list request');
		expect(parts(lists()[2]!.url).query).toEqual(pairs(every.request.params));
		await new Promise((r) => setTimeout(r, 50));
		expect(lists()).toHaveLength(3);
		expect(counts()).toHaveLength(1);
		expect(ids(c)).toEqual(['SAR-2']);
	});

	it('AC4 a newer change aborts the older list request, and its answer, arriving last, never shows', async () => {
		const c = await shown('', 'SAR-FIRST');
		await change('?status=draft');
		const older = lists()[1]!;
		await change('?status=filed');
		await until(() => lists().length === 3, 'the newer list request');
		expect(older.signal?.aborted).toBe(true);
		expect(lists()[2]!.signal?.aborted).toBe(false);
		lists()[2]!.resolve(paged('SAR-NEW'));
		await settle();
		older.resolve(paged('SAR-OLD'));
		await settle();
		expect(ids(c)).toEqual(['SAR-NEW']);
	});

	it('AC4 the app-wide request count rising and falling starts no request', async () => {
		await shown('', 'SAR-1');
		const before = calls.length;
		loading.start();
		await settle();
		loading.stop();
		await settle();
		await new Promise((r) => setTimeout(r, 50));
		expect(calls).toHaveLength(before);
		expect(lists()).toHaveLength(1);
	});
});

describe('RISC-58 AC4 failures', () => {
	it('AC4 a failed list shows its error with Try again and keeps the filters; Try again sends the same request', async () => {
		const search = '?q=Acme&status=in_review&jurisdiction=NCA%20(UK)';
		const c = await open(search);
		counts()[0]!.resolve(paged());
		lists()[0]!.reject(new Error('The back end is down'));
		await settle();
		expect(alert(c)?.textContent).toContain('The back end is down');
		expect(c.querySelector('table')).toBeNull();
		expect(box(c).value).toBe('Acme');
		expect(jurisdiction(c).value).toBe('NCA (UK)');
		expect(strip(c).map((b) => b.classList.contains('is-active'))).toEqual(golden.statuses.map((s) => s === 'in_review'));
		expect(navs).toEqual([]);

		button(c, 'Try again').click();
		await until(() => lists().length === 2, 'the request again');
		expect(parts(lists()[1]!.url).query).toEqual(parts(lists()[0]!.url).query);
		expect(alert(c)).toBeNull();
		lists()[1]!.resolve(paged('SAR-AGAIN'));
		await settle();
		expect(ids(c)).toEqual(['SAR-AGAIN']);
		expect(counts()).toHaveLength(1);
	});

	it("AC4 the strip shows '–' until the count request answers, then each status's count (0 when none)", async () => {
		const c = await open();
		expect(stripCounts(c)).toEqual(['–', '–', '–', '–', '–']);
		counts()[0]!.resolve({ items: [sar('A', 'filed'), sar('B', 'filed'), sar('C', 'draft')], total: 3, page: 1, pageSize: 1000 });
		await settle();
		expect(stripCounts(c)).toEqual(golden.statuses.map((s) => String({ filed: 2, draft: 1 }[s as 'filed' | 'draft'] ?? 0)));
	});

	it("AC4 a failed count request leaves the strip at '–' and the list still shows", async () => {
		const d = await open();
		counts()[0]!.reject(new Error('count failed'));
		lists()[0]!.resolve(paged('SAR-1'));
		await settle();
		expect(stripCounts(d)).toEqual(['–', '–', '–', '–', '–']);
		expect(ids(d)).toEqual(['SAR-1']);
		expect(alert(d)).toBeNull();
	});
});

describe('RISC-58 AC4 the addresses the controls write (shallow routing)', () => {
	it('AC4 Clear empties every filter: the address /sar, as a shallow navigation', async () => {
		const c = await shown(FILTERED, 'SAR-1');
		button(c, 'Clear').click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar']);
		expect(navs[0]!.opts).toMatchObject({ shallow: true, state: { sarSearch: '' } });
	});

	it('AC4 a status in the strip filters by it, from page 1; clicking it again clears it', async () => {
		const c = await shown('?page=3', 'SAR-1');
		strip(c)[golden.statuses.indexOf('draft')]!.click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar?status=draft']);
		expect(navs[0]!.opts).toMatchObject({ shallow: true, state: { sarSearch: '?status=draft' } });
		await land(navs[0]!);
		expect(strip(c)[golden.statuses.indexOf('draft')]!.classList.contains('is-active')).toBe(true);
		strip(c)[golden.statuses.indexOf('draft')]!.click();
		await settle();
		expect(navs[1]!.url).toBe('/sar');
	});

	it('AC4 the jurisdiction and the search write the old addresses, a second change before the first lands building on it', async () => {
		const c = await shown('?page=3', 'SAR-1');
		const j = jurisdiction(c);
		j.value = 'NCA (UK)';
		j.dispatchEvent(new Event('change', { bubbles: true }));
		await settle();
		box(c).value = 'a b';
		const submit = new SubmitEvent('submit', { bubbles: true, cancelable: true });
		box(c).form!.dispatchEvent(submit);
		await settle();
		expect(submit.defaultPrevented).toBe(true);
		expect(navs.map((n) => n.url)).toEqual(['/sar?jurisdiction=NCA%20(UK)', '/sar?q=a%20b&jurisdiction=NCA%20(UK)']);
	});

	it('AC4 the search box\'s own "search" event searches for what it holds', async () => {
		const c = await shown('', 'SAR-1');
		box(c).value = 'SAR-00501';
		box(c).dispatchEvent(new Event('search'));
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/sar?q=SAR-00501']);
	});
});
