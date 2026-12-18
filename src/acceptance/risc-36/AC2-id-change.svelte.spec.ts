// RISC-36 AC2, "at /alerts/:id a person sees" that alert: the investigation page in Chromium, its alert id changed
// while it is showing (the blind reviewer's finding on e3d3baf). The old component loaded the alert through
// `route.paramMap.pipe(switchMap(...))` (risc-lab cba2465, features/alerts/alert-detail.component.ts): a new id
// loads the new alert, and a response for the old id that arrives late is dropped. Here the first alert's read is
// held by the test and let go only after the second alert shows. Without the page's id dependency the second alert
// never loads; without its stale-response guard the late first response replaces the second alert.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { mockDb } from '../../lib/core/http/api';
import { auth } from '../../lib/core/services/auth.svelte';
import { ANALYST, DEMO_PASSWORD, SESSION_KEY } from './modules';
import { page } from './page-state.svelte';

/** Alert reads the test holds, by id: each waits until the test lets it go to the real service. */
const reads = vi.hoisted(() => ({
	hold: new Set<string>(),
	calls: [] as string[],
	pending: [] as { id: string; release: () => void; reject: (e: unknown) => void }[]
}));

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-state.svelte'));
vi.mock('../../lib/core/services/alerts', async (importOriginal) => {
	const real = await importOriginal<typeof import('../../lib/core/services/alerts')>();
	const get = (id: string, ...rest: unknown[]) => {
		reads.calls.push(id);
		const call = () => (real.alerts.get as (...a: unknown[]) => Promise<unknown>)(id, ...rest);
		if (!reads.hold.has(id)) return call();
		return new Promise((resolve, reject) =>
			reads.pending.push({ id, release: () => void call().then(resolve, reject), reject })
		);
	};
	return { ...real, alerts: { ...real.alerts, get } };
});

import Page from '../../routes/(app)/alerts/[id]/+page.svelte';

const FIRST = 'AL-00051';
const SECOND = 'AL-00006';

async function until<T>(get: () => T | null | undefined | false, what: string): Promise<T> {
	for (let i = 0; i < 300; i++) {
		const v = get();
		if (v) return v;
		await tick();
		await new Promise((r) => setTimeout(r, 10));
	}
	throw new Error(`timed out waiting for ${what}`);
}

const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const heading = () => norm(document.querySelector('h1')?.textContent);

function go(id: string): void {
	page.params = { id };
	page.url = new URL(`http://localhost/alerts/${id}`);
}

describe('AC2 the page follows a change of alert id', () => {
	beforeEach(async () => {
		mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await auth.login(ANALYST, DEMO_PASSWORD);
		reads.hold.clear();
		reads.calls.length = 0;
		reads.pending.length = 0;
	});

	afterEach(() => {
		reads.hold.clear();
		for (const p of reads.pending.splice(0)) p.reject(new Error('test over'));
		auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		document.body.innerHTML = '';
	});

	it('AC2 a new id while the page shows loads the new alert, and the first alert answering late does not replace it', async () => {
		reads.hold.add(FIRST);
		go(FIRST);
		await render(Page);
		const first = await until(() => reads.pending.find((p) => p.id === FIRST), `the read of ${FIRST}`);
		expect(heading().startsWith(FIRST), 'the first alert is still held').toBe(false);

		go(SECOND);
		await until(() => heading().startsWith(SECOND), `the page of ${SECOND}`);
		expect(reads.calls).toEqual([FIRST, SECOND]);

		first.release();
		// Let the late response, and any read it would start, settle.
		for (let i = 0; i < 20; i++) {
			await tick();
			await new Promise((r) => setTimeout(r, 10));
		}
		expect(heading().startsWith(SECOND), `still ${SECOND} after ${FIRST} answered, heading "${heading()}"`).toBe(true);
		expect(document.body.textContent).not.toContain(FIRST);
	});

	it('AC2 a new id after the first alert has shown loads and shows the new alert', async () => {
		go(FIRST);
		await render(Page);
		await until(() => heading().startsWith(FIRST), `the page of ${FIRST}`);

		go(SECOND);
		await until(() => heading().startsWith(SECOND), `the page of ${SECOND}`);
		expect(reads.calls).toEqual([FIRST, SECOND]);
		expect(document.body.textContent).not.toContain(FIRST);
	});
});
