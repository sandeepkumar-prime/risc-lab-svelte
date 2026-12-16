// RISC-24 AC3: the dashboard service makes the old app's four requests and returns their answers:
// GET /api/dashboard/summary; GET /api/search with q (no q when it is empty); GET /api/notifications;
// POST /api/notifications/read-all with the body {}. Each call is watched on RISC-11's `api` (the
// method, path, query and body it is given), and its answer is compared with the mock back end's.
// In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	DASHBOARD_PATH,
	DEMO_PASSWORD,
	SESSION_KEY,
	load,
	type ApiModule,
	type AuthModule,
	type DashboardModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

function parts(url: unknown): { path: string; query: URLSearchParams } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: u.searchParams };
}

describe('AC3 the dashboard service makes the old four requests', () => {
	let a: ApiModule;
	let m: AuthModule;
	let d: DashboardModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		d = await load<DashboardModule>(DASHBOARD_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(ANALYST, DEMO_PASSWORD);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	it('AC3 summary() is GET /api/dashboard/summary with no query, and returns its answer', async () => {
		const get = vi.spyOn(a.api, 'get');
		const post = vi.spyOn(a.api, 'post');
		const summary = await d.dashboard.summary();
		expect(get).toHaveBeenCalledTimes(1);
		expect(post).not.toHaveBeenCalled();
		const { path, query } = parts(get.mock.calls[0][0]);
		expect(path).toBe('/api/dashboard/summary');
		expect([...query.keys()]).toEqual([]);
		get.mockRestore();
		expect(summary).toEqual(await a.api.get('/api/dashboard/summary'));
		expect(summary).toHaveProperty('openAlerts');
	});

	it('AC3 search(q) is GET /api/search with q, and returns its answer', async () => {
		const get = vi.spyOn(a.api, 'get');
		const results = await d.dashboard.search('C10020');
		expect(get).toHaveBeenCalledTimes(1);
		const { path, query } = parts(get.mock.calls[0][0]);
		expect(path).toBe('/api/search');
		expect([...query.keys()]).toEqual(['q']);
		expect(query.get('q')).toBe('C10020');
		get.mockRestore();
		expect(results).toEqual(await a.api.get('/api/search?q=C10020'));
		expect((results as { customers: unknown[] }).customers.length).toBeGreaterThan(0);
	});

	it('AC3 search(q) sends q exactly, spaces and signs included', async () => {
		const get = vi.spyOn(a.api, 'get');
		await d.dashboard.search('a b&c=d?e');
		const { path, query } = parts(get.mock.calls[0][0]);
		expect(path).toBe('/api/search');
		expect(query.getAll('q')).toEqual(['a b&c=d?e']);
	});

	it('AC3 search with an empty q sends no q at all', async () => {
		const get = vi.spyOn(a.api, 'get');
		const results = await d.dashboard.search('');
		const { path, query } = parts(get.mock.calls[0][0]);
		expect(path).toBe('/api/search');
		expect(query.has('q')).toBe(false);
		expect(results).toEqual({ customers: [], alerts: [], cases: [] });
	});

	it('AC3 notifications() is GET /api/notifications with no query, and returns its answer', async () => {
		const get = vi.spyOn(a.api, 'get');
		const list = await d.dashboard.notifications();
		expect(get).toHaveBeenCalledTimes(1);
		const { path, query } = parts(get.mock.calls[0][0]);
		expect(path).toBe('/api/notifications');
		expect([...query.keys()]).toEqual([]);
		expect(list).toEqual(a.mockDb.state.notifications);
	});

	it('AC3 markAllRead() is POST /api/notifications/read-all with the body {}, and returns its answer', async () => {
		expect(a.mockDb.state.notifications.some((n) => !n.read)).toBe(true);
		const get = vi.spyOn(a.api, 'get');
		const post = vi.spyOn(a.api, 'post');
		const list = (await d.dashboard.markAllRead()) as { read: boolean }[];
		expect(get).not.toHaveBeenCalled();
		expect(post).toHaveBeenCalledTimes(1);
		const [url, body] = post.mock.calls[0];
		const { path, query } = parts(url);
		expect(path).toBe('/api/notifications/read-all');
		expect([...query.keys()]).toEqual([]);
		expect(body).toEqual({});
		expect(body).not.toBeNull();
		expect(list.length).toBeGreaterThan(0);
		expect(list.every((n) => n.read)).toBe(true);
		expect(a.mockDb.state.notifications.every((n) => n.read)).toBe(true);
	});
});
