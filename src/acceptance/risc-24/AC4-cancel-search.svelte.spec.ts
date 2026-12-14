// RISC-24 AC4: a search can be cancelled: once cancelled it stops counting as in flight at once, never
// answers, rejects as aborted, and shows no message. (The old shell's switchMap cancelled a superseded
// search; here `dashboard.search(q, signal)` passes an AbortSignal through RISC-11's `api`.) The mock
// back end waits 300 ms on Vitest's fake clock, so "at once" means before that wait is over. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	DASHBOARD_PATH,
	DEMO_PASSWORD,
	LOADING_PATH,
	SESSION_KEY,
	TOAST_PATH,
	load,
	type ApiModule,
	type AuthModule,
	type DashboardModule,
	type LoadingModule,
	type ToastModule
} from './modules';
import { resetCount } from './indicator.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

async function outcome(p: Promise<unknown>): Promise<{ settled: boolean; value?: unknown; error?: unknown }> {
	const result: { settled: boolean; value?: unknown; error?: unknown } = { settled: false };
	p.then(
		(value) => Object.assign(result, { settled: true, value }),
		(error) => Object.assign(result, { settled: true, error })
	);
	await vi.advanceTimersByTimeAsync(0);
	return result;
}

describe('AC4 a search can be cancelled', () => {
	let a: ApiModule;
	let m: AuthModule;
	let l: LoadingModule;
	let d: DashboardModule;
	let t: ToastModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		l = await load<LoadingModule>(LOADING_PATH);
		d = await load<DashboardModule>(DASHBOARD_PATH);
		t = await load<ToastModule>(TOAST_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(ANALYST, DEMO_PASSWORD);
		resetCount(l);
		t.toast.toasts = [];
		vi.useFakeTimers({ now: 0 });
		a.mockDb.settings = { minLatency: 300, maxLatency: 300, failureRate: 0, persist: false };
	});

	afterEach(() => {
		vi.useRealTimers();
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		resetCount(l);
		if (t) t.toast.toasts = [];
	});

	it('AC4 a search cancelled after 50 ms stops counting at once and rejects as aborted', async () => {
		const controller = new AbortController();
		const search = d.dashboard.search('C10020', controller.signal);
		const result = outcome(search);
		await vi.advanceTimersByTimeAsync(50);
		expect(l.loading.active).toBe(1);
		controller.abort();
		const settled = await result;
		// Let the rejection's promise callbacks run without moving the clock.
		await vi.advanceTimersByTimeAsync(0);
		expect(Date.now()).toBe(50);
		expect(settled.settled).toBe(true);
		expect(settled.value).toBeUndefined();
		expect(settled.error).toMatchObject({ name: 'AbortError' });
		expect(l.loading.active).toBe(0);
	});

	it('AC4 a cancelled search never answers, and shows no message', async () => {
		const controller = new AbortController();
		const answered = vi.fn();
		const failed = vi.fn();
		d.dashboard.search('C10020', controller.signal).then(answered, failed);
		await vi.advanceTimersByTimeAsync(50);
		controller.abort();
		await vi.advanceTimersByTimeAsync(2000);
		expect(answered).not.toHaveBeenCalled();
		expect(failed).toHaveBeenCalledTimes(1);
		expect(failed.mock.calls[0][0]).toMatchObject({ name: 'AbortError' });
		expect(l.loading.active).toBe(0);
		expect(t.toast.toasts).toEqual([]);
	});

	it('AC4 a newer search goes on when an older one is cancelled', async () => {
		const older = new AbortController();
		const first = d.dashboard.search('C100', older.signal);
		first.catch(() => undefined);
		await vi.advanceTimersByTimeAsync(100);
		older.abort();
		const second = d.dashboard.search('C10020', new AbortController().signal);
		await vi.advanceTimersByTimeAsync(0);
		expect(l.loading.active).toBe(1);
		await vi.advanceTimersByTimeAsync(300);
		await expect(first).rejects.toMatchObject({ name: 'AbortError' });
		const results = (await second) as { customers: unknown[] };
		expect(results.customers.length).toBeGreaterThan(0);
		expect(l.loading.active).toBe(0);
		expect(t.toast.toasts).toEqual([]);
	});

	it('AC4 a search with a signal that is already cancelled rejects as aborted and leaves the count as it was', async () => {
		const controller = new AbortController();
		controller.abort();
		const settled = await outcome(d.dashboard.search('C10020', controller.signal));
		expect(settled.error).toMatchObject({ name: 'AbortError' });
		expect(Date.now()).toBe(0);
		expect(l.loading.active).toBe(0);
		expect(t.toast.toasts).toEqual([]);
	});

	it('AC4 a search that is not cancelled still answers after the wait', async () => {
		const controller = new AbortController();
		const search = d.dashboard.search('C10020', controller.signal);
		await vi.advanceTimersByTimeAsync(300);
		const results = (await search) as { customers: unknown[] };
		expect(results.customers.length).toBeGreaterThan(0);
		controller.abort();
		expect(l.loading.active).toBe(0);
	});
});
