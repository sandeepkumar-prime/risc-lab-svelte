// RISC-48 AC2: the six new calls send the old requests (risc-lab cba2465, core/services/case.service.ts update,
// transition, addNote, uploadDocument, deleteDocument; core/services/compliance.service.ts SarService
// createFromCase): one request through RISC-11's `api`, with the old method, path and body, and no other request.
// Each call is watched on `api` (the spies call through to the mock back end) and must give back what `api` gave.
// In Chromium, signed in as the administrator.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	API_PATH,
	AUTH_PATH,
	CASES_PATH,
	DEMO_PASSWORD,
	SARS_PATH,
	SESSION_KEY,
	USERS,
	load,
	need,
	type ApiModule,
	type AuthModule,
	type CasesModule,
	type SarsModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;
type Method = (typeof METHODS)[number];

describe('AC2 the case and SAR services send the old writes', () => {
	let a: ApiModule;
	let m: AuthModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await m.auth.login(USERS.admin, DEMO_PASSWORD);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	/**
	 * Runs `call` with every method of `api` watched, and checks it made exactly one request, with `method`, the
	 * path `path` (no query string) and, for a request with a body, `body`; and that it gave back `api`'s answer.
	 */
	async function expectRequest(call: () => Promise<unknown>, method: Method, path: string, body?: unknown): Promise<void> {
		const spies = Object.fromEntries(METHODS.map((k) => [k, vi.spyOn(a.api, k)])) as Record<Method, ReturnType<typeof vi.spyOn>>;
		const result = await call();
		for (const k of METHODS) expect(spies[k], `api.${k}`).toHaveBeenCalledTimes(k === method ? 1 : 0);
		const args = spies[method].mock.calls[0];
		const url = new URL(String(args[0]), location.origin);
		expect(url.pathname).toBe(path);
		expect([...url.searchParams.entries()]).toEqual([]);
		if (method === 'delete') expect(args[1]).toBeUndefined();
		else expect(args[1]).toEqual(body);
		expect(result).toEqual(await spies[method].mock.results[0].value);
		vi.restoreAllMocks();
	}

	const casesApi = async () => need((await load<CasesModule>(CASES_PATH)).cases, 'cases');

	it('AC2 cases.update(id, patch) is PATCH /api/cases/<id> with the patch as its body', async () => {
		const s = await casesApi();
		const update = need(s.update, 'cases.update');
		await expectRequest(() => update.call(s, 'CS-02051', { priority: 'low' }), 'patch', '/api/cases/CS-02051', { priority: 'low' });
		await expectRequest(() => update.call(s, 'CS-02051', { assigneeId: null }), 'patch', '/api/cases/CS-02051', { assigneeId: null });
		await expectRequest(() => update.call(s, 'CS-02051', { summary: 'New summary' }), 'patch', '/api/cases/CS-02051', { summary: 'New summary' });
	});

	it('AC2 cases.transition(id, to, comment) is POST /api/cases/<id>/transition with { to, comment }', async () => {
		const s = await casesApi();
		const transition = need(s.transition, 'cases.transition');
		await expectRequest(() => transition.call(s, 'CS-02051', 'pending_review', 'Ready for QA'), 'post', '/api/cases/CS-02051/transition', {
			to: 'pending_review',
			comment: 'Ready for QA'
		});
		await expectRequest(() => transition.call(s, 'CS-02053', 'escalated', ''), 'post', '/api/cases/CS-02053/transition', { to: 'escalated', comment: '' });
	});

	it('AC2 cases.addNote(id, text) is POST /api/cases/<id>/notes with { text }', async () => {
		const s = await casesApi();
		await expectRequest(() => need(s.addNote, 'cases.addNote').call(s, 'CS-02051', 'Called the branch.'), 'post', '/api/cases/CS-02051/notes', {
			text: 'Called the branch.'
		});
	});

	it('AC2 cases.uploadDocument(id, file) is POST /api/cases/<id>/documents with { name, size } only', async () => {
		const s = await casesApi();
		await expectRequest(
			() => need(s.uploadDocument, 'cases.uploadDocument').call(s, 'CS-02051', { name: 'statement.pdf', size: 2048 }),
			'post',
			'/api/cases/CS-02051/documents',
			{ name: 'statement.pdf', size: 2048 }
		);
	});

	it('AC2 cases.deleteDocument(id, docId) is DELETE /api/cases/<id>/documents/<docId> with no body', async () => {
		const s = await casesApi();
		await expectRequest(() => need(s.deleteDocument, 'cases.deleteDocument').call(s, 'CS-02001', 'CS-02001-F1'), 'delete', '/api/cases/CS-02001/documents/CS-02001-F1');
	});

	it('AC2 sars.createFromCase(caseId) is POST /api/sars with { caseId }', async () => {
		const s = need((await load<SarsModule>(SARS_PATH)).sars, 'sars');
		await expectRequest(() => need(s.createFromCase, 'sars.createFromCase').call(s, 'CS-02051'), 'post', '/api/sars', { caseId: 'CS-02051' });
	});
});
