// RISC-36 AC3: the case list the escalate dialog's "Add to existing case" reads sends the same request as the old
// CaseService.list (risc-lab cba2465, src/app/core/services/case.service.ts): GET /api/cases with the query as the
// old toParams built it (undefined, null and '' left out). Watched on RISC-11's `api`, and compared with the mock
// back end's answer. In Chromium, as RISC-16's AC4 does for the alert service.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANALYST, API_PATH, AUTH_PATH, CASES_PATH, DEMO_PASSWORD, SESSION_KEY, load, need, type ApiModule, type AuthModule, type CasesModule } from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;

function parts(url: unknown): { path: string; query: [string, string][] } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

describe('AC3 the case list request', () => {
	let a: ApiModule;
	let m: AuthModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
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

	function watch(answer?: unknown) {
		const spies = Object.fromEntries(
			METHODS.map((k) => {
				const spy = vi.spyOn(a.api, k);
				if (answer !== undefined) spy.mockResolvedValue(answer as never);
				return [k, spy];
			})
		) as Record<(typeof METHODS)[number], ReturnType<typeof vi.spyOn>>;
		return {
			onlyGet() {
				for (const other of METHODS) expect(spies[other], `api.${other}`).toHaveBeenCalledTimes(other === 'get' ? 1 : 0);
				return spies.get.mock.calls[0];
			}
		};
	}

	it("AC3 the page's call, list({customerId, status: 'active', pageSize: 50}), is GET /api/cases with that query, and returns the answer", async () => {
		const cases = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		const w = watch();
		const page = await cases.list({ customerId: 'C10045', status: 'active', pageSize: 50 });
		const [url] = w.onlyGet();
		expect(parts(url)).toEqual({
			path: '/api/cases',
			query: [
				['customerId', 'C10045'],
				['status', 'active'],
				['pageSize', '50']
			]
		});
		vi.restoreAllMocks();
		const expected = await a.api.get<{ items: { customerId: string }[] }>(String(url));
		expect(page).toEqual(expected);
		// The mock answers that customer's active cases (CS-02047 in the seed): the answer is real, not empty.
		expect(expected.items.length).toBeGreaterThan(0);
		expect(expected.items.every((c) => c.customerId === 'C10045')).toBe(true);
	});

	it('AC3 list leaves out undefined, null and empty values, and keeps the order given', async () => {
		const cases = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		const w = watch({ items: [], total: 0, page: 1, pageSize: 20 });
		await cases.list({ q: '', status: 'active', priority: undefined, sort: 'dueAt', dir: 'asc', page: 2, pageSize: 20 });
		expect(parts(w.onlyGet()[0])).toEqual({
			path: '/api/cases',
			query: [
				['status', 'active'],
				['sort', 'dueAt'],
				['dir', 'asc'],
				['page', '2'],
				['pageSize', '20']
			]
		});
	});

	it('AC3 list passes its signal to the request, so a newer load can cancel an older one', async () => {
		const cases = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		const w = watch({ items: [], total: 0, page: 1, pageSize: 50 });
		const controller = new AbortController();
		await cases.list({ customerId: 'C10045', status: 'active', pageSize: 50 }, controller.signal);
		const [, options] = w.onlyGet();
		expect((options as { signal?: AbortSignal } | undefined)?.signal).toBe(controller.signal);
	});
});
