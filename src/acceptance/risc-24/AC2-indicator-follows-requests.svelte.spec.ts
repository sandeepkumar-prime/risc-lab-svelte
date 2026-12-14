// RISC-24 AC2: the indicator follows the request layer's count of requests in flight: a request made
// through `api`, answered or failed, turns it on and off by the same rule (on 120 ms after the request
// starts, off 120 ms after it ends; never for a request shorter than 120 ms). The mock back end's wait
// is fixed so each request lasts a known time on Vitest's fake clock. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IndicatorProbe, resetCount } from './indicator.svelte';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	LOADING_PATH,
	SESSION_KEY,
	load,
	type ApiModule,
	type AuthModule,
	type LoadingModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

describe('AC2 the indicator follows requests made through api', () => {
	let a: ApiModule;
	let m: AuthModule;
	let l: LoadingModule;
	let probe: IndicatorProbe | null = null;

	function latency(ms: number, failureRate = 0): void {
		a.mockDb.settings = { minLatency: ms, maxLatency: ms, failureRate, persist: false };
	}

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		l = await load<LoadingModule>(LOADING_PATH);
		latency(0);
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(ANALYST, DEMO_PASSWORD);
		resetCount(l);
		vi.useFakeTimers({ now: 0 });
		probe = new IndicatorProbe(l);
		probe.create();
	});

	afterEach(() => {
		probe?.destroy();
		probe = null;
		vi.useRealTimers();
		latency(0);
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		resetCount(l);
	});

	it('AC2 an answered request of 300 ms shows the bar from 120 to 420 ms', async () => {
		latency(300);
		const answer = a.api.get('/api/notifications');
		expect(l.loading.active).toBe(1);
		await probe!.runUntil(1000);
		await expect(answer).resolves.toBeInstanceOf(Array);
		expect(probe!.changes).toEqual([
			[120, true],
			[420, false]
		]);
		expect(l.loading.active).toBe(0);
	});

	it('AC2 a failed request of 300 ms shows the bar from 120 to 420 ms too', async () => {
		latency(300, 1);
		const answer = a.api.get('/api/notifications');
		answer.catch(() => undefined);
		await probe!.runUntil(1000);
		await expect(answer).rejects.toMatchObject({ status: 503 });
		expect(probe!.changes).toEqual([
			[120, true],
			[420, false]
		]);
		expect(l.loading.active).toBe(0);
	});

	it('AC2 an answered request of 50 ms never shows the bar', async () => {
		latency(50);
		const answer = a.api.get('/api/notifications');
		await probe!.runUntil(1000);
		await expect(answer).resolves.toBeInstanceOf(Array);
		expect(probe!.changes).toEqual([]);
	});

	it('AC2 two overlapping requests keep the bar on until the last ends', async () => {
		latency(300);
		const first = a.api.get('/api/notifications');
		await probe!.runUntil(100);
		latency(400);
		const second = a.api.get('/api/dashboard/summary');
		await probe!.runUntil(1200);
		await Promise.all([first, second]);
		// first: 0 to 300 ms; second: 100 to 500 ms; the count never reaches 0 in between.
		expect(probe!.changes).toEqual([
			[120, true],
			[620, false]
		]);
	});
});
