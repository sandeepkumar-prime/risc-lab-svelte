// RISC-52 browser tests' stubs, shared by the AC3, AC4 and AC5 page tests. Each test file mocks the page's services
// with these (vi.mock factories import this file), so a test settles every answer by hand: the customer search, the
// profile read of the ?customerId= preset, the open-alert loads, the investigators and the create.
// The page's contract (docs/cards/RISC-52.md, Test design): src/routes/(app)/cases/new/+page.svelte reads the preset
// from `$app/state`'s page.url, calls customers.list / customers.profile (lib/core/services/customer), alerts.list
// (lib/core/services/alerts), cases.create (lib/core/services/cases) and referenceData.users() (lib/core/reference),
// registers confirmLeave (which calls `$app/navigation`'s beforeNavigate) and navigates with goto.
import { vi } from 'vitest';
import { flushSync, tick } from 'svelte';
import type { Alert, Customer, User } from '../../lib/core/models';

export type Pending<Q, A> = { query: Q; signal?: AbortSignal; resolve: (v: A) => void; reject: (e: unknown) => void };
type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

export const stub = {
	url: new URL('http://localhost/cases/new'),
	searches: [] as Pending<Record<string, unknown>, Paged<Customer>>[],
	profiles: [] as Pending<string, { customer: Customer }>[],
	alertLoads: [] as Pending<Record<string, unknown>, Paged<Alert>>[],
	creates: [] as Pending<Record<string, unknown>, { id: string }>[],
	users: [] as User[],
	navigation: [] as ((n: unknown) => void)[],
	goto: vi.fn((_url: string) => Promise.resolve()),
	/**
	 * Off (the default): a request ignores its signal and answers only when a test settles it, so a test can answer
	 * an older request after a newer one and see the page's run guards at work. On: an aborted request rejects at
	 * once with an AbortError, as fetch does, so a test sees the page's aborts at work.
	 */
	honourAbort: false
};

export function reset(): void {
	stub.url = new URL('http://localhost/cases/new');
	for (const list of [stub.searches, stub.profiles, stub.alertLoads, stub.creates, stub.navigation]) list.length = 0;
	stub.users = [];
	stub.goto.mockClear();
	stub.honourAbort = false;
}

function pending<Q, A>(list: Pending<Q, A>[], query: Q, signal?: AbortSignal): Promise<A> {
	return new Promise<A>((resolve, reject) => {
		list.push({ query, signal, resolve, reject });
		if (!stub.honourAbort || !signal) return;
		const abort = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
		if (signal.aborted) abort();
		else signal.addEventListener('abort', abort, { once: true });
	});
}

export const services = {
	customers: {
		list: (query: Record<string, unknown>, signal?: AbortSignal) => pending(stub.searches, query, signal),
		profile: (id: string) => pending(stub.profiles, id)
	},
	alerts: { list: (query: Record<string, unknown>, signal?: AbortSignal) => pending(stub.alertLoads, query, signal) },
	cases: { create: (req: Record<string, unknown>) => pending(stub.creates, req) },
	referenceData: { users: () => Promise.resolve(stub.users) },
	navigation: {
		goto: (url: string) => stub.goto(url),
		beforeNavigate: (cb: (n: unknown) => void) => {
			stub.navigation.push(cb);
		}
	},
	// The mocked module's exports are read once, so `page` is one object whose url is read live.
	state: {
		page: {
			get url() {
				return stub.url;
			},
			params: {},
			route: { id: '/(app)/cases/new' },
			data: {},
			status: 200
		}
	}
};

export const paged = <T>(items: T[]): Paged<T> => ({ items, total: items.length, page: 1, pageSize: items.length || 20 });

/** Lets promise callbacks run and the page update. */
export async function settle(): Promise<void> {
	for (let i = 0; i < 10; i++) await Promise.resolve();
	flushSync();
	await tick();
}

/** Types into an input or textarea the way a person does: the value, then an input event that bubbles. */
export function type(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
	el.focus();
	el.value = value;
	el.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
}

/** An in-app link navigation to `to`, as SvelteKit hands beforeNavigate; `cancelled` says whether the page held it. */
export function navigateAway(to = '/alerts'): { cancelled: boolean } {
	const cancel = vi.fn();
	for (const cb of stub.navigation) cb({ type: 'link', from: { url: stub.url }, to: { url: new URL(to, location.origin) }, cancel, willUnload: false });
	return { cancelled: cancel.mock.calls.length > 0 };
}

export const searchBox = () => document.querySelector<HTMLInputElement>('input[placeholder="Search by name or customer ID…"]');
export const suggestionButtons = () => [...document.querySelectorAll<HTMLButtonElement>('button.dropdown__item')];
