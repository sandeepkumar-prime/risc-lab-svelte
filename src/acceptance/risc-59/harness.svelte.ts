// RISC-59 browser tests' stubs for the SAR editor page. Each test file mocks the page's services with these (vi.mock
// factories import this file), so a test settles every request by hand: sars.get, sars.save and sars.action.
// The page's contract (docs/cards/RISC-59.md, Plan, Design): src/routes/(app)/sar/[id]/+page.svelte reads the id
// from `$app/state`'s page.params.id, calls sars.get / sars.save / sars.action (lib/core/services/sars), asks through
// the confirm service (lib/core/services/confirm.svelte), toasts through the toast service, reads auth.hasRole and
// auth.user, and registers confirmLeave (which calls `$app/navigation`'s beforeNavigate). Not imported by the app.
import { vi } from 'vitest';
import { flushSync, tick } from 'svelte';
import type { Sar } from '../../lib/core/models';

export type Pending<Q> = { query: Q; resolve: (v: Sar) => void; reject: (e: unknown) => void };
export type ActionQuery = { id: string; action: string; comment: string | undefined; args: number };

class FakePage {
	params = $state<Record<string, string>>({ id: 'SAR-00501' });
	url = $state(new URL('http://localhost/sar/SAR-00501'));
	route = { id: '/(app)/sar/[id]' };
	data = {};
	status = 200;
	state = {};
}

export const page = new FakePage();

export const stub = {
	gets: [] as Pending<string>[],
	saves: [] as Pending<Sar>[],
	actions: [] as Pending<ActionQuery>[],
	/** Every call to the SAR service, in order, as 'get', 'save' or 'action:<name>'. */
	log: [] as string[],
	navigation: [] as ((n: unknown) => void)[],
	goto: vi.fn((_url: string) => Promise.resolve())
};

export function reset(id = 'SAR-00501'): void {
	for (const list of [stub.gets, stub.saves, stub.actions, stub.navigation, stub.log]) list.length = 0;
	stub.goto.mockClear();
	page.params = { id };
	page.url = new URL(`http://localhost/sar/${id}`);
}

function pending<Q>(list: Pending<Q>[], query: Q, what: string): Promise<Sar> {
	stub.log.push(what);
	return new Promise<Sar>((resolve, reject) => list.push({ query, resolve, reject }));
}

export const services = {
	sars: {
		list: () => Promise.reject(new Error('the editor does not list SARs')),
		get: (id: string) => pending(stub.gets, id, 'get'),
		save: (sar: Sar) => pending(stub.saves, structuredClone($state.snapshot(sar)) as Sar, 'save'),
		action: (...args: [string, string, string?]) =>
			pending(stub.actions, { id: args[0], action: args[1], comment: args[2], args: args.length }, `action:${args[1]}`),
		createFromCase: () => Promise.reject(new Error('the editor does not create SARs'))
	},
	navigation: {
		goto: (url: string) => stub.goto(url),
		beforeNavigate: (cb: (n: unknown) => void) => {
			stub.navigation.push(cb);
		},
		afterNavigate: () => {},
		onNavigate: () => {},
		invalidate: () => Promise.resolve(),
		invalidateAll: () => Promise.resolve()
	},
	state: { page }
};

/** Lets promise callbacks run and the page update. */
export async function settle(): Promise<void> {
	for (let i = 0; i < 10; i++) await Promise.resolve();
	flushSync();
	await tick();
	await new Promise((r) => setTimeout(r, 0));
	flushSync();
}

export async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

/** Types into an input or textarea the way a person does: the value, then an input event that bubbles, then blur. */
export function type(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
	el.focus();
	el.value = value;
	el.dispatchEvent(new Event('input', { bubbles: true }));
	el.dispatchEvent(new Event('change', { bubbles: true }));
	el.blur();
	flushSync();
}

/** An in-app link navigation to `to`, as SvelteKit hands beforeNavigate; `cancelled` says whether the page held it. */
export function navigateAway(to = '/sar'): { cancelled: boolean } {
	const cancel = vi.fn();
	for (const cb of stub.navigation) cb({ type: 'link', from: { url: page.url }, to: { url: new URL(to, location.origin) }, cancel, willUnload: false });
	return { cancelled: cancel.mock.calls.length > 0 };
}
