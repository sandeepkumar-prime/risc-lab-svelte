// RISC-11 AC3: the request layer does, in the reference's order, what its four interceptors did:
// sends the token on /api/ requests only; counts requests in flight; on a 401 from /api/ (not
// sign-in) ends the session and opens /login?returnUrl=…&expired=1; toasts failed writes ("Not
// permitted" for 403, else "Action failed") and not failed reads; answers /api/ from the mock back
// end with its latency and failure settings. errorMessage() keeps its three texts. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import { toast } from '../../lib/core/services/toast.svelte';
import {
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	EMAILS,
	LOADING_PATH,
	SESSION_KEY,
	load,
	type ApiModule,
	type AuthModule,
	type HttpErrorLike,
	type LoadingModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const FX_URL = 'https://open.er-api.com/v6/latest/USD';

async function failure(p: Promise<unknown>): Promise<HttpErrorLike> {
	try {
		await p;
	} catch (e) {
		return e as HttpErrorLike;
	}
	throw new Error('expected the request to fail, but it succeeded');
}

function headersOf(call: unknown[]): Headers {
	const [input, init] = call as [RequestInfo | URL, RequestInit | undefined];
	if (input instanceof Request) return input.headers;
	return new Headers(init?.headers);
}

describe('AC3 request layer', () => {
	let a: ApiModule;
	let m: AuthModule;
	let l: LoadingModule;
	let href: string;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		l = await load<LoadingModule>(LOADING_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		toast.toasts = [];
		vi.mocked(goto).mockClear();
		href = location.href;
	});

	afterEach(() => {
		vi.restoreAllMocks();
		history.replaceState(history.state, '', href);
	});

	it('AC3 signed in, /api/ requests carry the token: /api/auth/me answers with the user', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		const me = await a.api.get<{ id: string }>('/api/auth/me');
		expect(me.id).toBe('U001');
	});

	it('AC3 signed out, /api/ requests carry no token and get 401', async () => {
		const err = await failure(a.api.get('/api/auth/me'));
		expect(err.status).toBe(401);
	});

	it('AC3 /api/ requests are answered by the mock back end, never the network', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch');
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		await a.api.get('/api/auth/me');
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('AC3 requests outside /api/ go to the network without the token', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockImplementation(async () => new Response('{"result":"success"}', { headers: { 'content-type': 'application/json' } }));
		const body = await a.api.get<{ result: string }>(FX_URL);
		expect(body.result).toBe('success');
		expect(fetchSpy).toHaveBeenCalledTimes(1);
		expect(headersOf(fetchSpy.mock.calls[0]).get('Authorization')).toBeNull();
	});

	it('AC3 the query string reaches the mock back end', async () => {
		await m.auth.login(EMAILS.admin, DEMO_PASSWORD);
		const all = await a.api.get<{ total: number }>('/api/audit');
		const none = await a.api.get<{ total: number }>('/api/audit?actor=Nobody%20At%20All');
		expect(all.total).toBeGreaterThan(0);
		expect(none.total).toBe(0);
	});

	it('AC3 the loading count rises while a request is in flight and falls when it ends, failed or not', async () => {
		a.mockDb.settings = { ...a.mockDb.settings, minLatency: 150, maxLatency: 150 };
		expect(l.loading.active).toBe(0);
		const ok = a.api.post('/api/auth/login', { email: EMAILS.analyst, password: DEMO_PASSWORD });
		const bad = a.api.get('/api/no-such-route');
		await expect.poll(() => l.loading.active, { timeout: 100, interval: 5 }).toBe(2);
		await ok;
		await failure(bad);
		expect(l.loading.active).toBe(0);
	});

	it('AC3 a 401 from /api/ ends the session and opens /login with the return address and expired=1', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		history.replaceState(history.state, '', '/alerts?status=new');
		// The server no longer accepts the token, as when an account is deactivated.
		a.mockDb.state.users.find((u: { id: string }) => u.id === 'U001')!.active = false;

		const err = await failure(a.api.get('/api/alerts'));
		expect(err.status).toBe(401);
		expect(m.auth.isAuthenticated).toBe(false);
		expect(localStorage.getItem(SESSION_KEY)).toBeNull();

		expect(vi.mocked(goto)).toHaveBeenCalledTimes(1);
		const target = new URL(String(vi.mocked(goto).mock.calls[0][0]), location.origin);
		expect(target.pathname).toBe('/login');
		expect(target.searchParams.get('returnUrl')).toBe('/alerts?status=new');
		expect(target.searchParams.get('expired')).toBe('1');
		expect(toast.toasts).toEqual([]);
	});

	it('AC3 a 401 from sign-in neither ends a session, nor navigates, nor toasts', async () => {
		const err = await failure(a.api.post('/api/auth/login', { email: EMAILS.analyst, password: 'wrong-password' }));
		expect(err.status).toBe(401);
		expect(a.errorMessage(err)).toBe('Invalid email or password.');
		expect(vi.mocked(goto)).not.toHaveBeenCalled();
		expect(toast.toasts).toEqual([]);
	});

	it('AC3 a refused sign-in (403, deactivated) shows no toast', async () => {
		const err = await failure(a.api.post('/api/auth/login', { email: EMAILS.inactive, password: DEMO_PASSWORD }));
		expect(err.status).toBe(403);
		expect(a.errorMessage(err)).toMatch(/deactivated/);
		expect(toast.toasts).toEqual([]);
	});

	it('AC3 a failed write answered 403 toasts "Not permitted" with the server message', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		const err = await failure(a.api.patch('/api/users/U002', { team: 'Elsewhere' }));
		expect(err.status).toBe(403);
		expect(err.error).toEqual({ message: 'You do not have permission to perform this action.' });
		expect(toast.toasts).toHaveLength(1);
		expect(toast.toasts[0]).toMatchObject({
			kind: 'error',
			title: 'Not permitted',
			message: 'You do not have permission to perform this action.'
		});
	});

	it('AC3 any other failed write toasts "Action failed" with the server message', async () => {
		await m.auth.login(EMAILS.admin, DEMO_PASSWORD);
		const err = await failure(a.api.patch('/api/users/U999', { team: 'Elsewhere' }));
		expect(err.status).toBe(404);
		expect(toast.toasts).toHaveLength(1);
		expect(toast.toasts[0]).toMatchObject({ kind: 'error', title: 'Action failed', message: 'User U999 not found' });
	});

	it('AC3 a failed read throws to the page and shows no toast', async () => {
		await m.auth.login(EMAILS.admin, DEMO_PASSWORD);
		const err = await failure(a.api.get('/api/no-such-route'));
		expect(err.status).toBe(404);
		expect(a.errorMessage(err)).toBe('No mock route for GET /api/no-such-route');
		expect(toast.toasts).toEqual([]);
		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});

	it('AC3 the mock back end waits its latency setting before it answers', async () => {
		a.mockDb.settings = { ...a.mockDb.settings, minLatency: 200, maxLatency: 200 };
		const started = performance.now();
		await a.api.post('/api/auth/login', { email: EMAILS.analyst, password: DEMO_PASSWORD });
		expect(performance.now() - started).toBeGreaterThanOrEqual(180);
	});

	it('AC3 failure injection fails /api/ requests with 503 but never /api/auth', async () => {
		a.mockDb.settings = { ...a.mockDb.settings, failureRate: 1 };
		await m.auth.login(EMAILS.admin, DEMO_PASSWORD);
		const err = await failure(a.api.get('/api/users'));
		expect(err.status).toBe(503);
		expect(a.errorMessage(err)).toBe(
			'Simulated outage (failure injection is enabled in Administration → System & mock API).'
		);
	});

	it('AC3 answers are copies: changing one does not change the mock data', async () => {
		await m.auth.login(EMAILS.admin, DEMO_PASSWORD);
		const first = await a.api.get<{ id: string; name: string }[]>('/api/users');
		first[0].name = 'Changed by the page';
		const again = await a.api.get<{ id: string; name: string }[]>('/api/users');
		expect(again[0].name).not.toBe('Changed by the page');
	});

	it('AC3 errorMessage keeps the reference texts', async () => {
		vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
		const offline = await failure(a.api.get(FX_URL));
		expect(offline.status).toBe(0);
		expect(a.errorMessage(offline)).toBe('Network unavailable. Check your connection and try again.');

		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
			new Response('oops', { status: 500, statusText: 'Server Error', headers: { 'content-type': 'text/plain' } })
		);
		const plain = await failure(a.api.get(FX_URL));
		expect(plain.status).toBe(500);
		expect(a.errorMessage(plain)).toBe('Server Error');

		expect(a.errorMessage(new Error('Something specific'))).toBe('Something specific');
		expect(a.errorMessage('a string')).toBe('Something went wrong.');
	});
});
