// RISC-16 AC4: the alert service sends the same request as the old AlertService (risc-lab cba2465,
// src/app/core/services/alert.service.ts) for each of its seven calls: method, path, query string and body.
// Each call is watched on RISC-11's `api`. Reads are also compared with the mock back end's answer; writes get
// a stand-in answer, so no role or data rule of the mock decides the result. The old query helper (toParams)
// left out undefined, null and ''; Angular's HttpClient sent JSON bodies with their keys in the order written
// and dropped a key whose value is undefined. Also: the users the assignee lists offer come from the app's API
// (the mock back end), as the old ReferenceDataService's users$ did through HttpClient. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ALERTS_PATH,
	ANALYST,
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	REFERENCE_DATA_PATH,
	SESSION_KEY,
	load,
	need,
	type AlertsModule,
	type ApiModule,
	type AuthModule,
	type ReferenceDataModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;

function parts(url: unknown): { path: string; query: [string, string][] } {
	const u = new URL(String(url), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

describe('AC4 the alert service sends the old seven requests', () => {
	let a: ApiModule;
	let m: AuthModule;
	let s: NonNullable<AlertsModule['alerts']>;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(ANALYST, DEMO_PASSWORD);
		s = need((await load<AlertsModule>(ALERTS_PATH)).alerts, 'alerts');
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

	it('AC4 list(query) is GET /api/alerts with the query as the old toParams built it, and returns its answer', async () => {
		const w = watch();
		const query = { q: '', status: 'open', priority: '', scenario: 'structuring', assignee: 'me', sort: 'createdAt', dir: 'desc' as const, page: 2, pageSize: 20 };
		const page = await need(s.list, 'alerts.list').call(s, query);
		const [url] = w.only('get');
		const { path, query: sent } = parts(url);
		expect(path).toBe('/api/alerts');
		expect(sent).toEqual([
			['status', 'open'],
			['scenario', 'structuring'],
			['assignee', 'me'],
			['sort', 'createdAt'],
			['dir', 'desc'],
			['page', '2'],
			['pageSize', '20']
		]);
		vi.restoreAllMocks();
		expect(page).toEqual(await a.api.get(String(url)));
	});

	it('AC4 list with status left out (the queue\'s "All statuses") sends no status', async () => {
		const w = watch();
		await need(s.list, 'alerts.list').call(s, { status: undefined, sort: 'amount', dir: 'asc', page: 1, pageSize: 50 });
		const { path, query } = parts(w.only('get')[0]);
		expect(path).toBe('/api/alerts');
		expect(query).toEqual([
			['sort', 'amount'],
			['dir', 'asc'],
			['page', '1'],
			['pageSize', '50']
		]);
	});

	it('AC4 list passes its signal to the request, so a newer load can cancel an older one', async () => {
		const w = watch({ items: [], total: 0, page: 1, pageSize: 20 });
		const controller = new AbortController();
		await need(s.list, 'alerts.list').call(s, { page: 1 }, controller.signal);
		const [, options] = w.only('get');
		expect((options as { signal?: AbortSignal } | undefined)?.signal).toBe(controller.signal);
	});

	it('AC4 get(id) is GET /api/alerts/<id> with no query, and returns its answer', async () => {
		const w = watch();
		const detail = await need(s.get, 'alerts.get').call(s, 'AL-00051');
		const { path, query } = parts(w.only('get')[0]);
		expect(path).toBe('/api/alerts/AL-00051');
		expect(query).toEqual([]);
		vi.restoreAllMocks();
		expect(detail).toEqual(await a.api.get('/api/alerts/AL-00051'));
	});

	it('AC4 assign(id, user) is PATCH /api/alerts/<id> with the body {"assigneeId":...}; null unassigns', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(s.assign, 'alerts.assign').call(s, 'AL-00051', 'U002');
		const [url, body] = w.only('patch');
		expect(parts(url)).toEqual({ path: '/api/alerts/AL-00051', query: [] });
		expect(JSON.stringify(body)).toBe('{"assigneeId":"U002"}');
		expect(result).toBe(answer);
		vi.restoreAllMocks();
		const w2 = watch(answer);
		await s.assign.call(s, 'AL-00052', null);
		const [url2, body2] = w2.only('patch');
		expect(parts(url2)).toEqual({ path: '/api/alerts/AL-00052', query: [] });
		expect(JSON.stringify(body2)).toBe('{"assigneeId":null}');
	});

	it('AC4 setStatus(id, status, disposition) is PATCH /api/alerts/<id> with the body {status, disposition}', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(s.setStatus, 'alerts.setStatus').call(s, 'AL-00051', 'closed_fp', 'Verified payroll deposit');
		const [url, body] = w.only('patch');
		expect(parts(url)).toEqual({ path: '/api/alerts/AL-00051', query: [] });
		expect(JSON.stringify(body)).toBe('{"status":"closed_fp","disposition":"Verified payroll deposit"}');
		expect(result).toBe(answer);
		vi.restoreAllMocks();
		const w2 = watch(answer);
		await s.setStatus.call(s, 'AL-00051', 'in_review');
		expect(JSON.stringify(w2.only('patch')[1])).toBe('{"status":"in_review"}');
	});

	it('AC4 bulkAssign(ids, user) is POST /api/alerts/bulk-assign with the body {ids, assigneeId}', async () => {
		const answer = { updated: 2 };
		const w = watch(answer);
		const result = await need(s.bulkAssign, 'alerts.bulkAssign').call(s, ['AL-00051', 'AL-00084'], 'U003');
		const [url, body] = w.only('post');
		expect(parts(url)).toEqual({ path: '/api/alerts/bulk-assign', query: [] });
		expect(JSON.stringify(body)).toBe('{"ids":["AL-00051","AL-00084"],"assigneeId":"U003"}');
		expect(result).toBe(answer);
		vi.restoreAllMocks();
		const w2 = watch(answer);
		await s.bulkAssign.call(s, ['AL-00051'], null);
		expect(JSON.stringify(w2.only('post')[1])).toBe('{"ids":["AL-00051"],"assigneeId":null}');
	});

	it('AC4 addNote(id, text) is POST /api/alerts/<id>/notes with the body {"text":...}', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const result = await need(s.addNote, 'alerts.addNote').call(s, 'AL-00051', 'Called branch.');
		const [url, body] = w.only('post');
		expect(parts(url)).toEqual({ path: '/api/alerts/AL-00051/notes', query: [] });
		expect(JSON.stringify(body)).toBe('{"text":"Called branch."}');
		expect(result).toBe(answer);
	});

	it('AC4 escalate(id, payload) is POST /api/alerts/<id>/escalate with the payload as the body, unchanged', async () => {
		const answer = { stand: 'in' };
		const w = watch(answer);
		const payload = { title: 'Cash deposits above threshold', summary: 'Three deposits', assigneeId: 'U004' };
		const result = await need(s.escalate, 'alerts.escalate').call(s, 'AL-00051', payload);
		const [url, body] = w.only('post');
		expect(parts(url)).toEqual({ path: '/api/alerts/AL-00051/escalate', query: [] });
		expect(JSON.stringify(body)).toBe(JSON.stringify(payload));
		expect(result).toBe(answer);
		vi.restoreAllMocks();
		const w2 = watch(answer);
		await s.escalate.call(s, 'AL-00052', { caseId: 'CS-02001' });
		const [url2, body2] = w2.only('post');
		expect(parts(url2)).toEqual({ path: '/api/alerts/AL-00052/escalate', query: [] });
		expect(JSON.stringify(body2)).toBe('{"caseId":"CS-02001"}');
	});
});

describe('AC4 the users offered in the assignee lists come from the app\'s API', () => {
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
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	it('AC4 referenceData.users() answers with the mock back end\'s /api/users list', async () => {
		const { referenceData } = await load<ReferenceDataModule>(REFERENCE_DATA_PATH);
		const expected = await a.api.get<{ id: string }[]>('/api/users');
		expect(expected.length).toBeGreaterThan(0);
		const users = await referenceData.users();
		expect(users).toEqual(expected);
	});
});
