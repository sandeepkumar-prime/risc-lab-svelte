// RISC-60 page tests' helpers (AC3-rule-list-page and AC4-rule-editor-page), over the stand-ins in stand-ins.svelte.ts.
// Reads and writes go to RISC-11's real `api` and the in-browser mock back end (latency 0), signed in as the
// compliance officer; a test spies on `api` to see the requests or make one fail. Not imported by the app.
import { tick } from 'svelte';
import { vi } from 'vitest';
import { mockDb } from '../../lib/core/http/api';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { nav, page } from './stand-ins.svelte';

export const OFFICER = 'sarah.whitfield@riskguard.demo';

/** A fresh seed, no latency, no persistence, signed in as the compliance officer, on `/rules/<id>`. */
export async function fresh(id = 'R001'): Promise<void> {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	confirm.resolve(false);
	nav.callbacks.length = 0;
	nav.goto.mockClear();
	page.params = { id };
	page.url = new URL(`http://localhost/rules/${id}`);
	auth.logout(false);
	await auth.login(OFFICER, 'demo123');
}

/** An in-app link navigation to `to`, as SvelteKit hands beforeNavigate; `cancelled` says whether the page held it. */
export function navigateAway(to = '/rules'): { cancelled: boolean } {
	const cancel = vi.fn();
	for (const cb of nav.callbacks) cb({ type: 'link', from: { url: page.url }, to: { url: new URL(to, location.origin) }, cancel, willUnload: false });
	return { cancelled: cancel.mock.calls.length > 0 };
}

export async function until<T>(get: () => T | null | undefined | false, what: string): Promise<T> {
	for (let i = 0; i < 300; i++) {
		const v = get();
		if (v) return v;
		await tick();
		await new Promise((r) => setTimeout(r, 10));
	}
	throw new Error(`timed out waiting for ${what}`);
}

/** Lets promise callbacks run and the page update. */
export async function settle(): Promise<void> {
	for (let i = 0; i < 5; i++) {
		await tick();
		await new Promise((r) => setTimeout(r, 0));
	}
}

export const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

export function button(root: ParentNode, text: string | RegExp): HTMLButtonElement | undefined {
	return [...root.querySelectorAll('button')].find((b) => (typeof text === 'string' ? norm(b.textContent) === text : text.test(norm(b.textContent))));
}

/** A colour as the browser writes it in a style attribute, so '#ef4444' and 'rgb(239, 68, 68)' compare equal. */
export function css(colour: string): string {
	const d = document.createElement('div');
	d.style.background = colour;
	return d.style.backgroundColor || d.style.background;
}
