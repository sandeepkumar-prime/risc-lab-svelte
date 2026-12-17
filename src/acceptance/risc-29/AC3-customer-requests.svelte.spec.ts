// RISC-29 AC3: the customer service sends the same request as the old CustomerService (risc-lab cba2465,
// src/app/core/services/customer.service.ts) for each of its seven calls: method, path, query string and body.
// Each call is watched on RISC-11's `api`. Reads are also compared with the mock back end's answer; writes get
// a stand-in answer, so no role or data rule of the mock decides the result. The old query helper (toParams)
// left out undefined, null and '' and joined arrays with ','; Angular's HttpClient sent JSON bodies with their
// keys in the order written. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	CUSTOMER_PATH,
	DEMO_PASSWORD,
	SESSION_KEY,
	load,
	need,
	type ApiModule,
	type AuthModule,
	type CustomerModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;

function parts(url: unknown): { path: string; query: [string, string][] } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

describe('AC3 the customer service sends the old seven requests', () => {
	let a: ApiModule;
	let m: AuthModule;
	let c: CustomerModule['customers'];

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(ANALYST, DEMO_PASSWORD);
		const mod = await load<CustomerModule>(CUSTOMER_PATH);
		if (!mod.customers) throw new Error('customers is not exported yet (RISC-29 is not built yet)');
		c = mod.customers;
	});

	afterEach(() => {
		vi.restoreAllMocks();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	/** Spies on every method of `api`; `answer` replaces the request when given. */
	function watch(answer?: unknown) {
		const spies = Object.fromEntries(
			METHODS.map((k) => {
				const spy = vi.spyOn(a.api, k);
				if (answer !== undefined) spy.mockResolvedValue(answer as never);
				return [k, spy];
			})
		) as Record<(typeof METHODS)[number], ReturnType<typeof vi.spyOn>>;
		const only = (k: (typeof METHODS)[number]) => {
			for (const other of METHODS) expect(spies[other], `api.${other}`).toHaveBeenCalledTimes(other === k ? 1 : 0);
			return spies[k].mock.calls[0];
		};
		return { spies, only };
	}

	it('AC3 list(query) is GET /api/customers with the query as the old toParams built it, and returns its answer', async () => {
		const list = need(c.list, 'customers.list');
		const w = watch();
		const query = { q: '', riskLevel: ['high', 'critical'], kycStatus: '', type: undefined, segment: null, flags: [], sort: 'riskScore', dir: 'desc', page: 1, pageSize: 20 };
		const page = await list.call(c, query);
		const [url] = w.only('get');
		const { path, query: sent } = parts(url);
		expect(path).toBe('/api/customers');
		// The old toParams kept an empty array as an empty value ("flags="): only undefined, null and '' were left out.
		expect(sent).toEqual([
			['riskLevel', 'high,critical'],
			['flags', ''],
			['sort', 'riskScore'],
			['dir', 'desc'],
			['page', '1'],
			['pageSize', '20']
		]);
		vi.restoreAllMocks();
		expect(page).toEqual(await a.api.get(String(url)));
		expect((page as { total: number }).total).toBeGreaterThan(0);
	});

	it('AC3 list({}) is GET /api/customers with no query', async () => {
		const w = watch();
		await need(c.list, 'customers.list').call(c, {});
		const { path, query } = parts(w.only('get')[0]);
		expect(path).toBe('/api/customers');
		expect(query).toEqual([]);
	});

	it('AC3 profile(id) is GET /api/customers/<id> with no query, and returns its answer', async () => {
		const w = watch();
		const profile = await need(c.profile, 'customers.profile').call(c, 'C10001');
		const { path, query } = parts(w.only('get')[0]);
		expect(path).toBe('/api/customers/C10001');
		expect(query).toEqual([]);
		vi.restoreAllMocks();
		expect(profile).toEqual(await a.api.get('/api/customers/C10001'));
	});

	it('AC3 onboard(req) is POST /api/customers with the request as the body, unchanged', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const req = { type: 'individual', name: 'Ada Example', country: 'GB', segment: 'retail', documents: [{ type: 'passport' }] };
		const result = await need(c.onboard, 'customers.onboard').call(c, req);
		const [url, body] = w.only('post');
		expect(parts(url)).toEqual({ path: '/api/customers', query: [] });
		expect(JSON.stringify(body)).toBe(JSON.stringify(req));
		expect(result).toBe(answer);
	});

	it('AC3 completeReview(id) is PATCH /api/customers/<id> with the body {"action":"complete_review"}', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(c.completeReview, 'customers.completeReview').call(c, 'C10002');
		const [url, body] = w.only('patch');
		expect(parts(url)).toEqual({ path: '/api/customers/C10002', query: [] });
		expect(JSON.stringify(body)).toBe('{"action":"complete_review"}');
		expect(result).toBe(answer);
	});

	it('AC3 overrideRisk(id, level, reason) is PATCH /api/customers/<id> with the body {riskOverride, reason}', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(c.overrideRisk, 'customers.overrideRisk').call(c, 'C10003', 'high', 'Adverse media, see case CS-02051');
		const [url, body] = w.only('patch');
		expect(parts(url)).toEqual({ path: '/api/customers/C10003', query: [] });
		expect(JSON.stringify(body)).toBe('{"riskOverride":"high","reason":"Adverse media, see case CS-02051"}');
		expect(result).toBe(answer);
	});

	it('AC3 setAccountStatus(id, accountId, status) is PATCH /api/customers/<id> with the body {accountId, accountStatus}', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(c.setAccountStatus, 'customers.setAccountStatus').call(c, 'C10004', 'AC-1', 'frozen');
		const [url, body] = w.only('patch');
		expect(parts(url)).toEqual({ path: '/api/customers/C10004', query: [] });
		expect(JSON.stringify(body)).toBe('{"accountId":"AC-1","accountStatus":"frozen"}');
		expect(result).toBe(answer);
	});

	it('AC3 transactions(query) is GET /api/transactions with the query as the old toParams built it, and returns its answer', async () => {
		const w = watch();
		const query = { customerId: 'C10001', flagged: true, direction: '', page: 2, pageSize: 25 };
		const page = await need(c.transactions, 'customers.transactions').call(c, query);
		const [url] = w.only('get');
		const { path, query: sent } = parts(url);
		expect(path).toBe('/api/transactions');
		expect(sent).toEqual([
			['customerId', 'C10001'],
			['flagged', 'true'],
			['page', '2'],
			['pageSize', '25']
		]);
		vi.restoreAllMocks();
		expect(page).toEqual(await a.api.get(String(url)));
		expect(page).toHaveProperty('totals');
	});
});
