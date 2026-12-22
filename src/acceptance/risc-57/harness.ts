// Shared by RISC-57's page tests (AC3 to AC6): every GET of the page under test goes to a stub of RISC-11's `api`
// whose answers the test settles by hand, and is recorded with its path, query and cancel signal.
import { vi } from 'vitest';
import { tick } from 'svelte';
import type { ScreeningHit, ScreeningRun, WatchlistEntry } from '../../lib/core/models';
import { api } from '../../lib/core/http/api';

export interface Load {
	path: string;
	query: Record<string, string>;
	signal: AbortSignal | undefined;
	resolve: (value: unknown) => void;
	reject: (err: unknown) => void;
}

/** Every GET from now on, newest last. The stub never settles a cancelled load by itself: the test decides. */
export function recordLoads(): Load[] {
	const loads: Load[] = [];
	vi.spyOn(api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		const at = new URL(url, 'http://localhost');
		return new Promise((resolve, reject) => {
			loads.push({ path: at.pathname, query: Object.fromEntries(at.searchParams), signal: options?.signal, resolve: resolve as Load['resolve'], reject });
		});
	}) as typeof api.get);
	return loads;
}

// Kept before any test installs fake timers.
const realSetTimeout = globalThis.setTimeout.bind(globalThis);
export const sleep = (ms: number) => new Promise<void>((r) => realSetTimeout(r, ms));

/** Lets pending promises, effects and short navigations finish. */
export async function settle(): Promise<void> {
	for (let i = 0; i < 6; i++) {
		await sleep(5);
		await tick();
	}
}

export async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await sleep(5);
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

export const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** The button with this text or this aria-label. */
export function button(root: ParentNode, label: string): HTMLButtonElement {
	const b = Array.from(root.querySelectorAll('button')).find((x) => text(x) === label || x.getAttribute('aria-label') === label);
	if (!b) throw new Error(`no button "${label}"`);
	return b;
}
export const hasButton = (root: ParentNode, label: string) => Array.from(root.querySelectorAll('button')).some((x) => text(x) === label);

export function field<T extends HTMLInputElement | HTMLSelectElement>(root: ParentNode, label: string): T {
	const el = root.querySelector<T>(`[aria-label="${label}"]`);
	if (!el) throw new Error(`no field "${label}"`);
	return el;
}

export function choose(root: ParentNode, label: string, value: string): void {
	const select = field<HTMLSelectElement>(root, label);
	select.value = value;
	select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function type(root: ParentNode, label: string, value: string): void {
	const input = field<HTMLInputElement>(root, label);
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

export const dialog = (root: ParentNode) => root.querySelector('[role="dialog"]');
export const rows = (root: ParentNode) => Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr'));
export const cells = (row: Element) => Array.from(row.querySelectorAll('td')).map((td) => text(td));
export const errorState = (root: ParentNode) => root.querySelector('[role="alert"]');
export const skeletons = (root: ParentNode) => root.querySelectorAll('app-skeleton .skeleton').length;
export const isLoading = (root: ParentNode) => root.querySelector('.table-wrap')?.classList.contains('is-loading');

export const entry = (id: string, over: Partial<WatchlistEntry> = {}): WatchlistEntry => ({
	id,
	name: `Party ${id}`,
	type: 'individual',
	aliases: [],
	source: 'PEP',
	country: 'GB',
	program: 'PEP-TIER1',
	addedAt: '2020-03-15T12:00:00.000Z',
	...over
});

export const hit = (id: string, score = 90): ScreeningHit => ({ entry: entry(id), score, matchedOn: `Party ${id}` });

export const run = (id: string, over: Partial<ScreeningRun> = {}): ScreeningRun => ({
	id,
	query: `Name ${id}`,
	country: 'IR',
	at: '2026-12-01T10:00:00.000Z',
	by: 'Priya Sharma',
	hitCount: 1,
	topScore: 90,
	decision: 'pending',
	hits: [hit('WL0001')],
	...over
});

export const paged = <T>(items: T[], total = items.length) => ({ items, total, page: 1, pageSize: 20 });
