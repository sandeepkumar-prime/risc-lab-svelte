// RISC-11 AC2: the session uses the reference's storage key and format (riskguard.session: token,
// user, expiresAt), is dropped once expiresAt has passed, and survives a reload. A reload is a new
// AuthService reading localStorage, as the old service did in its constructor. In Chromium, for a
// real localStorage.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import {
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	EMAILS,
	SESSION_KEY,
	load,
	type ApiModule,
	type AuthModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const user = { id: 'U001', name: 'Priya Sharma', email: EMAILS.analyst, role: 'analyst', team: 'L1 Alert Review', active: true };

function store(expiresAt: string, token = 'mock-token.U001.1') {
	localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user, expiresAt }));
}

const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString();

describe('AC2 session', () => {
	let m: AuthModule;
	let a: ApiModule;

	beforeEach(async () => {
		m = await load<AuthModule>(AUTH_PATH);
		a = await load<ApiModule>(API_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		vi.mocked(goto).mockClear();
	});

	afterEach(() => {
		vi.useRealTimers();
		localStorage.removeItem(SESSION_KEY);
	});

	it('AC2 a stored session whose expiresAt is in the future is restored on start (a reload)', () => {
		store(inOneHour());
		const s = new m.AuthService();
		expect(s.isAuthenticated).toBe(true);
		expect(s.token).toBe('mock-token.U001.1');
		expect(s.user?.id).toBe('U001');
		expect(s.hasRole('analyst')).toBe(true);
	});

	it('AC2 a stored session whose expiresAt has passed is not restored', () => {
		store('2000-01-01T00:00:00.000Z');
		const s = new m.AuthService();
		expect(s.isAuthenticated).toBe(false);
		expect(s.token).toBeNull();
		expect(s.user).toBeNull();
	});

	it('AC2 an unreadable stored session is ignored, not thrown', () => {
		localStorage.setItem(SESSION_KEY, '{not json');
		const s = new m.AuthService();
		expect(s.isAuthenticated).toBe(false);
		expect(s.user).toBeNull();
	});

	it('AC2 signing in stores token, user and expiresAt under riskguard.session, and a reload restores it', async () => {
		const session = await m.auth.login(EMAILS.officer, DEMO_PASSWORD);
		expect(session.user.id).toBe('U007');
		expect(m.auth.isAuthenticated).toBe(true);

		const raw = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
		expect(Object.keys(raw).sort()).toEqual(['expiresAt', 'token', 'user']);
		expect(raw.token).toMatch(/^mock-token\.U007\./);
		expect(raw.user.id).toBe('U007');
		expect(Date.parse(raw.expiresAt)).toBeGreaterThan(Date.now());

		const reloaded = new m.AuthService();
		expect(reloaded.isAuthenticated).toBe(true);
		expect(reloaded.user?.id).toBe('U007');
		expect(reloaded.token).toBe(raw.token);
	});

	it('AC2 a session stops counting as signed in once expiresAt passes, without a reload', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		expect(m.auth.isAuthenticated).toBe(true);
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(Date.now() + 9 * 3_600_000); // the mock's sessions last 8 hours
		expect(m.auth.isAuthenticated).toBe(false);
	});

	it('AC2 a failed sign-in stores nothing', async () => {
		await expect(m.auth.login(EMAILS.analyst, 'wrong-password')).rejects.toMatchObject({ status: 401 });
		expect(localStorage.getItem(SESSION_KEY)).toBeNull();
		expect(m.auth.isAuthenticated).toBe(false);
	});

	it('AC2 signing out removes riskguard.session and opens /login', async () => {
		await m.auth.login(EMAILS.investigator, DEMO_PASSWORD);
		m.auth.logout();
		expect(localStorage.getItem(SESSION_KEY)).toBeNull();
		expect(m.auth.isAuthenticated).toBe(false);
		expect(m.auth.user).toBeNull();
		expect(vi.mocked(goto)).toHaveBeenCalledWith('/login');
	});

	it('AC2 signing out without a redirect stays on the page', async () => {
		await m.auth.login(EMAILS.investigator, DEMO_PASSWORD);
		m.auth.logout(false);
		expect(localStorage.getItem(SESSION_KEY)).toBeNull();
		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});
});
