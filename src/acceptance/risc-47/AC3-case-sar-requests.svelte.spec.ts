// RISC-47 AC3: the case and SAR services send the same request as the old ones (risc-lab cba2465,
// core/services/case.service.ts `get` and core/services/compliance.service.ts SarService `get`): one GET through
// RISC-11's `api`, the path `/api/cases/<id>` or `/api/sars/<id>`, no query string and no body. Each call is
// watched on `api`; its answer is compared with the mock back end's answer to the same request. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	CASES_PATH,
	DEMO_PASSWORD,
	SARS_PATH,
	SESSION_KEY,
	load,
	need,
	type ApiModule,
	type AuthModule,
	type CasesModule,
	type SarsModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;

function parts(url: unknown): { path: string; query: [string, string][] } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

describe('AC3 the case and SAR services send the old reads', () => {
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

	/** Spies on every method of `api` and returns the one call made, checking no other method was used. */
	function watch() {
		const spies = Object.fromEntries(METHODS.map((k) => [k, vi.spyOn(a.api, k)])) as Record<(typeof METHODS)[number], ReturnType<typeof vi.spyOn>>;
		return () => {
			for (const k of METHODS) expect(spies[k], `api.${k}`).toHaveBeenCalledTimes(k === 'get' ? 1 : 0);
			return spies.get.mock.calls[0];
		};
	}

	it('AC3 cases.get(id) is GET /api/cases/<id> with no query and no body, and returns its answer', async () => {
		const s = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		const only = watch();
		const detail = await need(s.get, 'cases.get').call(s, 'CS-02051');
		const call = only();
		expect(parts(call[0])).toEqual({ path: '/api/cases/CS-02051', query: [] });
		expect((call[1] as { body?: unknown } | undefined)?.body).toBeUndefined();
		vi.restoreAllMocks();
		expect(detail).toEqual(await a.api.get('/api/cases/CS-02051'));
	});

	it('AC3 cases.get of an unknown case rejects, as the old request did', async () => {
		const s = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		await expect(need(s.get, 'cases.get').call(s, 'CS-99999')).rejects.toBeTruthy();
	});

	it('AC3 sars.get(id) is GET /api/sars/<id> with no query and no body, and returns its answer', async () => {
		const s = need((await load<SarsModule>(SARS_PATH)).sars, 'sars');
		const only = watch();
		const sar = await need(s.get, 'sars.get').call(s, 'SAR-00504');
		const call = only();
		expect(parts(call[0])).toEqual({ path: '/api/sars/SAR-00504', query: [] });
		expect((call[1] as { body?: unknown } | undefined)?.body).toBeUndefined();
		vi.restoreAllMocks();
		expect(sar).toEqual(await a.api.get('/api/sars/SAR-00504'));
	});
});
