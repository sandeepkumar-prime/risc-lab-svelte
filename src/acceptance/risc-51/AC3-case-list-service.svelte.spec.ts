// RISC-51 AC3, the request itself: for every address and filter change of AC3-case-list-golden.json, the case
// service's list (src/lib/core/services/cases.ts, the same line RISC-36 adds) given the page's listQuery sends one
// GET /api/cases whose query string decodes to the old request's parameters and values, in order, as the old
// CaseService.list sent them through Angular's HttpParams (recorded by docs/cards/RISC-51-sbs/build-golden.mjs).
// The call is watched on RISC-11's `api` with a stand-in answer, as RISC-16's AC4 does, so no data of the mock back
// end decides the result. A newer load cancels an older one: the AbortSignal reaches the request. In Chromium.
import { afterEach, describe, expect, it, vi } from 'vitest';
import golden from './AC3-case-list-golden.json';
import { API_PATH, CASES_PATH, CASE_LIST_PATH, load, need, type ApiModule, type CaseListModule, type CasesModule } from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;
const ANSWER = { items: [], total: 0, page: 1, pageSize: 20 };
const INPUTS = [
	...golden.addresses.map((a) => [`address "${a.name}"`, a.search, a.request] as const),
	...golden.changes.map((c) => [`change "${c.name}"`, c.address.raw ? `?${c.address.raw}` : '', c.request] as const)
];

function parts(url: unknown): { path: string; query: [string, string][] } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

describe('AC3 cases.list sends the old list request', () => {
	afterEach(() => vi.restoreAllMocks());

	async function send(search: string, signal?: AbortSignal) {
		const { api } = await load<ApiModule>(API_PATH);
		const spies = METHODS.map((k) => [k, vi.spyOn(api, k).mockResolvedValue(ANSWER as never)] as const);
		const m = await load<CaseListModule>(CASE_LIST_PATH);
		const s = need((await load<CasesModule>(CASES_PATH)).cases, 'cases');
		const query = need(m.listQuery, 'listQuery')(need(m.parseFilters, 'parseFilters')(new URLSearchParams(search)));
		const result = await need(s.list, 'cases.list').call(s, query, signal);
		for (const [k, spy] of spies) expect(spy, `api.${k}`).toHaveBeenCalledTimes(k === 'get' ? 1 : 0);
		const call = spies[0][1].mock.calls[0]!;
		return { result, url: call[0], options: call[1] as { signal?: AbortSignal } | undefined };
	}

	it.each(INPUTS)('AC3 %s: one GET /api/cases with the old parameters and values, in order', async (_name, search, request) => {
		const { result, url } = await send(search);
		expect(parts(url)).toEqual({ path: '/api/cases', query: request.params });
		expect(result).toEqual(ANSWER);
	});

	it('AC3 cases.list passes the AbortSignal to the request, so a newer load cancels an older one', async () => {
		const controller = new AbortController();
		const { options } = await send('', controller.signal);
		expect(options?.signal).toBe(controller.signal);
	});
});
