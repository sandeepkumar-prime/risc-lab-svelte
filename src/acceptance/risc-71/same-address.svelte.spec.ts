// RISC-71 AC3 (Cases) and AC4 (Alerts, Transactions, Customers): a change that asks for the address the list is at, or is
// already on its way to, starts no navigation and sends no request, as the old Router ignored it (risc-lab cba2465).
// - one Enter fires the search box's own "search" event and the form's submit: one navigation, one request;
// - Enter again: none, also for a search with an apostrophe, which the browser stores as %27 and the app writes as ';
// - a change back to the address still shown, while another is on its way, is not ignored: the last one asked for wins.
// `goto` is replaced by a stand-in that lands when the test says so, and `api.get` by one that counts the requests; the
// real services run over it. In Chromium. The real router is in e2e/risc-71-navigation.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, tick, type Component } from 'svelte';
import { api } from '../../lib/core/http/api';
import { page } from './page-state.svelte';

type Nav = { url: string; opts?: { shallow?: boolean; state?: Record<string, string> }; land: () => void };

const navs = vi.hoisted(() => [] as Nav[]);
vi.mock('$app/navigation', () => ({
	goto: (url: string, opts?: Nav['opts']) => new Promise<void>((resolve) => navs.push({ url, opts, land: resolve }))
}));
vi.mock('$app/state', async () => await import('./page-state.svelte'));

import Alerts from '../../routes/(app)/alerts/+page.svelte';
import Cases from '../../routes/(app)/cases/+page.svelte';
import Customers from '../../routes/(app)/customers/+page.svelte';
import Transactions from '../../routes/(app)/transactions/+page.svelte';

const LISTS: { ac: string; path: string; Page: Component }[] = [
	{ ac: 'AC3', path: '/cases', Page: Cases as Component },
	{ ac: 'AC4', path: '/alerts', Page: Alerts as Component },
	{ ac: 'AC4', path: '/transactions', Page: Transactions as Component },
	{ ac: 'AC4', path: '/customers', Page: Customers as Component }
];

let requests: string[] = [];

async function settle(): Promise<void> {
	await tick();
	await new Promise((r) => setTimeout(r, 20));
	await tick();
}

/** A navigation landing, as SvelteKit does it: a shallow one sets page.state, any other the address. */
async function land(nav: Nav): Promise<void> {
	if (nav.opts?.shallow) page.state = nav.opts.state ?? {};
	else page.url = new URL(nav.url, 'http://localhost');
	flushSync();
	nav.land();
	await settle();
}

const box = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[type="search"]')!;

/** What one Enter in a search box does in Chromium: its "search" event, then the form's submit. */
async function enter(c: HTMLElement, text: string): Promise<void> {
	box(c).value = text;
	box(c).dispatchEvent(new Event('search', { bubbles: true }));
	box(c).form!.requestSubmit();
	await settle();
}

async function open(list: (typeof LISTS)[number], search = ''): Promise<HTMLElement> {
	page.url = new URL(`http://localhost${list.path}${search}`);
	page.state = {};
	const { container } = await render(list.Page);
	await settle();
	expect(requests, 'one list request on open').toHaveLength(1);
	return container;
}

beforeEach(() => {
	navs.length = 0;
	requests = [];
	vi.spyOn(api, 'get').mockImplementation(((url: string) => {
		const path = new URL(String(url), 'http://localhost').pathname;
		if (!LISTS.some((l) => path === `/api${l.path}`)) return Promise.resolve([]);
		requests.push(String(url));
		return Promise.resolve({ items: [], total: 0, page: 1, pageSize: 20, totals: { inflow: 0, outflow: 0, flagged: 0 } });
	}) as never);
});

afterEach(() => {
	vi.restoreAllMocks();
	document.body.innerHTML = '';
});

describe.each(LISTS)('RISC-71 $path, the address it is at', (list) => {
	for (const text of ['a', "O'Brien", 'a b,c']) {
		it(`${list.ac} one Enter with "${text}" navigates once and loads once; Enter again does neither`, async () => {
			const c = await open(list);
			await enter(c, text);
			expect(navs, 'navigations for one Enter').toHaveLength(1);
			await land(navs[0]!);
			expect(requests, 'requests after one Enter').toHaveLength(2);
			await enter(c, text);
			expect(navs, 'navigations after Enter again').toHaveLength(1);
			expect(requests, 'requests after Enter again').toHaveLength(2);
		});
	}

	it(`${list.ac} Enter in the empty box of an unfiltered list does nothing`, async () => {
		const c = await open(list);
		await enter(c, '');
		expect(navs).toEqual([]);
		expect(requests).toHaveLength(1);
	});

	it(`${list.ac} a search undone before it lands goes back: the last address asked for wins`, async () => {
		const c = await open(list);
		await enter(c, 'a');
		await enter(c, '');
		expect(navs[0]!.url).toBe(`${list.path}?q=a`);
		expect(navs.at(-1)!.url).toBe(list.path);
	});

	it(`${list.ac} a search, Back, then the same search again searches again`, async () => {
		const c = await open(list);
		await enter(c, 'a');
		for (const nav of [...navs]) await land(nav);
		const before = navs.length;
		page.url = new URL(`http://localhost${list.path}`);
		page.state = {};
		flushSync();
		await settle();
		await enter(c, 'a');
		expect(navs.length).toBeGreaterThan(before);
		expect(navs.at(-1)!.url).toBe(`${list.path}?q=a`);
	});
});

describe('RISC-71 the case list view buttons', () => {
	const button = (c: HTMLElement, label: string) => [...c.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;

	for (const [label, search] of [
		['Table', ''],
		['Board', '?view=board']
	] as const) {
		it(`AC3 ${label} pressed while on that view starts no navigation and sends no request`, async () => {
			const c = await open(LISTS[0]!, search);
			button(c, label).click();
			await settle();
			expect(navs).toEqual([]);
			expect(requests).toHaveLength(1);
		});
	}

	it('AC3 the other view is still reached, with one navigation', async () => {
		const c = await open(LISTS[0]!);
		button(c, 'Board').click();
		await settle();
		expect(navs.map((n) => n.url)).toEqual(['/cases?view=board']);
	});
});
