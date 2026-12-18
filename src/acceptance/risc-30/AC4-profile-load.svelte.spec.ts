// RISC-30 AC4: the profile is loaded before the page shows, as the old CustomerProfileResolver did (risc-lab
// cba2465, features/customers/customers.module.ts); a profile that cannot be loaded shows the toast "Could not
// open customer" with the old error text (errorMessage of the failure) and returns to /customers, either as a
// SvelteKit redirect or through goto. The document title "Customers · RiskGuard" is checked end to end by
// e2e/risc-15-routes.spec.ts on /customers/C10001 (unchanged, AC7). In Chromium, over the mock back end.
import { isRedirect } from '@sveltejs/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYST,
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	LOAD_PATH,
	SESSION_KEY,
	TOAST_PATH,
	load,
	type ApiModule,
	type AuthModule,
	type LoadModule,
	type ToastModule
} from './modules';

const goto = vi.hoisted(() => vi.fn((_url: string) => Promise.resolve()));
vi.mock('$app/navigation', () => ({ goto, beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

let a: ApiModule;
let m: AuthModule;
let t: ToastModule['toast'];
let pageLoad: NonNullable<LoadModule['load']>;

function event(id: string) {
	return { params: { id }, url: new URL(`/customers/${id}`, location.origin), route: { id: '/(app)/customers/[id]' } };
}

beforeEach(async () => {
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	t = (await load<ToastModule>(TOAST_PATH)).toast;
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
	await m.auth.login(ANALYST, DEMO_PASSWORD);
	const mod = await load<LoadModule>(LOAD_PATH);
	if (typeof mod.load !== 'function') throw new Error('load is not exported yet (RISC-30 is not built yet)');
	pageLoad = mod.load;
	goto.mockClear();
});

afterEach(() => {
	vi.restoreAllMocks();
	for (const x of [...t.toasts]) t.dismiss((x as unknown as { id: number }).id);
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

describe('AC4 the profile load, as the old resolver', () => {
	it('AC4 a known customer gives { profile } with the mock back end\'s answer', async () => {
		const result = await pageLoad(event('C10001'));
		expect(result).toEqual({ profile: await a.api.get('/api/customers/C10001') });
	});

	it('AC4 an unknown customer shows "Could not open customer" with the old error text and returns to /customers', async () => {
		let expected = '';
		try {
			await a.api.get('/api/customers/C99999');
			expect.unreachable('the mock back end knows no C99999');
		} catch (err) {
			expected = a.errorMessage(err);
		}
		expect(expected).not.toBe('');

		let thrown: unknown = undefined;
		try {
			await pageLoad(event('C99999'));
		} catch (err) {
			thrown = err;
		}
		const viaRedirect = thrown !== undefined && isRedirect(thrown) && new URL(thrown.location, location.origin).pathname === '/customers';
		const viaGoto = goto.mock.calls.some(([url]) => new URL(String(url), location.origin).pathname === '/customers');
		expect(viaRedirect || viaGoto, 'returns to /customers').toBe(true);
		expect(t.toasts.filter((x) => x.kind === 'error')).toEqual([expect.objectContaining({ title: 'Could not open customer', message: expected })]);
	});
});
