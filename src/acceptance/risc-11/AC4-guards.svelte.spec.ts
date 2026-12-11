// RISC-11 AC4: a user without a route's role is sent to /dashboard with the "Access restricted"
// toast; leaving a page with unsaved edits asks "Discard unsaved changes?" first. Also the sign-in
// guard the old AuthGuard was: the (app) route group's load sends a signed-out visit to
// /login?returnUrl=<path and query>. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
import { goto } from '$app/navigation';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import {
	API_PATH,
	APP_LAYOUT_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	EMAILS,
	GUARDS_PATH,
	SESSION_KEY,
	load,
	type ApiModule,
	type AppLayoutModule,
	type AuthModule,
	type GuardsModule
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

/** Runs fn and returns the redirect's location, or null when it let the user through. */
async function redirectOf(fn: () => unknown): Promise<string | null> {
	try {
		await fn();
		return null;
	} catch (e) {
		if (isRedirect(e)) return e.location;
		throw e;
	}
}

describe('AC4 guards', () => {
	let a: ApiModule;
	let m: AuthModule;
	let g: GuardsModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		g = await load<GuardsModule>(GUARDS_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		toast.toasts = [];
		confirm.resolve(false);
		vi.mocked(goto).mockClear();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('AC4 hasRole is true only for the signed-in user\'s own role', async () => {
		expect(m.auth.hasRole('analyst')).toBe(false);
		await m.auth.login(EMAILS.officer, DEMO_PASSWORD);
		expect(m.auth.hasRole('compliance_officer')).toBe(true);
		expect(m.auth.hasRole('analyst', 'admin')).toBe(false);
		expect(m.auth.hasRole('admin', 'compliance_officer')).toBe(true);
	});

	it('AC4 a user without the role is sent to /dashboard with the "Access restricted" toast', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		const to = await redirectOf(() => g.requireRole(['compliance_officer', 'admin']));
		expect(to).toBe('/dashboard');
		expect(toast.toasts).toHaveLength(1);
		expect(toast.toasts[0]).toMatchObject({
			kind: 'error',
			title: 'Access restricted',
			message: 'Your role does not have access to that area.'
		});
	});

	it('AC4 a user with one of the roles is let through, with no toast', async () => {
		await m.auth.login(EMAILS.officer, DEMO_PASSWORD);
		expect(await redirectOf(() => g.requireRole(['compliance_officer', 'admin']))).toBeNull();
		expect(toast.toasts).toEqual([]);
	});

	it('AC4 leaving with unsaved edits asks "Discard unsaved changes?" and stays when cancelled', async () => {
		const leaving = g.canLeave(() => true);
		await expect.poll(() => confirm.pending).not.toBeNull();
		expect(confirm.pending?.options).toEqual({
			title: 'Discard unsaved changes?',
			message: 'You have edits that have not been saved. Leaving this page will discard them.',
			confirmLabel: 'Discard changes',
			danger: true
		});
		confirm.resolve(false);
		expect(await leaving).toBe(false);
	});

	it('AC4 leaving with unsaved edits goes on when the user discards them', async () => {
		const leaving = g.canLeave(() => true);
		await expect.poll(() => confirm.pending).not.toBeNull();
		confirm.resolve(true);
		expect(await leaving).toBe(true);
	});

	it('AC4 leaving with nothing unsaved asks nothing', async () => {
		expect(await g.canLeave(() => false)).toBe(true);
		expect(confirm.pending).toBeNull();
	});
});

describe('AC4 sign-in guard on the (app) route group', () => {
	let a: ApiModule;
	let m: AuthModule;
	let layout: AppLayoutModule;

	beforeEach(async () => {
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		layout = await load<AppLayoutModule>(APP_LAYOUT_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	const visit = (path: string) => () => layout.load({ url: new URL(path, location.origin) });

	it('AC4 a signed-out visit is sent to /login with the path and query as returnUrl', async () => {
		const to = await redirectOf(visit('/cases?status=escalated'));
		expect(to).not.toBeNull();
		const target = new URL(to!, location.origin);
		expect(target.pathname).toBe('/login');
		expect(target.searchParams.get('returnUrl')).toBe('/cases?status=escalated');
		expect(target.searchParams.has('expired')).toBe(false);
	});

	it('AC4 a signed-in visit is let through', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		expect(await redirectOf(visit('/alerts/AL-00051'))).toBeNull();
	});

	it('AC4 a visit after the session\'s expiresAt is sent to /login', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(Date.now() + 9 * 3_600_000);
		const to = await redirectOf(visit('/alerts'));
		expect(new URL(to ?? '/', location.origin).pathname).toBe('/login');
	});
});
