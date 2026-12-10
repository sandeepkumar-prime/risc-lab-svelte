// RISC-11 AC4, added in Build after the blind review: the sign-in page only ever sends the user on to a
// path on this site. The reference's navigateByUrl could not leave the app; SvelteKit's redirect and
// goto can, so a hostile returnUrl ("//evil.example", a backslash, a control character, a full URL)
// must fall back to /dashboard. The existing AC4 tests are unchanged; this file adds to them.
import { beforeEach, describe, expect, it } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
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

interface ReturnUrlModule {
	DEFAULT_RETURN_URL: string;
	safeReturnUrl(raw: string | null | undefined): string;
}
interface LoginPageModule {
	load(event: { url: URL }): { returnUrl: string; expired: boolean } | undefined;
}

const pages = import.meta.glob(['/src/lib/core/guards/return-url.ts', '/src/routes/login/+page.ts']);
async function loadPage<T>(path: string): Promise<T> {
	const importer = pages[path];
	if (!importer) throw new Error(`${path} is missing`);
	return (await importer()) as T;
}

const HOSTILE = [
	'//evil.example',
	'//evil.example/dashboard',
	'/\\evil.example',
	'\\\\evil.example',
	'/\t/evil.example',
	'/\n/evil.example',
	'/\u0000/evil.example',
	'/\u007f/evil.example',
	'https://evil.example/dashboard',
	'javascript:alert(1)',
	'evil.example',
	'dashboard',
	''
];

/** Runs fn and returns the redirect's location, or null when it let the user through. */
function redirectOf(fn: () => unknown): string | null {
	try {
		fn();
		return null;
	} catch (e) {
		if (isRedirect(e)) return e.location;
		throw e;
	}
}

describe('AC4 sign-in return address', () => {
	let r: ReturnUrlModule;
	let page: LoginPageModule;
	let a: ApiModule;
	let m: AuthModule;

	beforeEach(async () => {
		r = await loadPage<ReturnUrlModule>('/src/lib/core/guards/return-url.ts');
		page = await loadPage<LoginPageModule>('/src/routes/login/+page.ts');
		a = await load<ApiModule>(API_PATH);
		m = await load<AuthModule>(AUTH_PATH);
		a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		a.mockDb.reset();
		m.auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
	});

	const login = (returnUrl: string | null) => {
		const url = new URL('/login', location.origin);
		if (returnUrl !== null) url.searchParams.set('returnUrl', returnUrl);
		return () => page.load({ url });
	};

	it('AC4 a path on this site is kept as the return address, query included', () => {
		expect(r.safeReturnUrl('/cases?status=escalated')).toBe('/cases?status=escalated');
		expect(r.safeReturnUrl('/alerts/AL-00051')).toBe('/alerts/AL-00051');
		expect(r.DEFAULT_RETURN_URL).toBe('/dashboard');
		expect(r.safeReturnUrl(null)).toBe('/dashboard');
		expect(r.safeReturnUrl(undefined)).toBe('/dashboard');
	});

	it('AC4 a return address that could leave the site falls back to /dashboard', () => {
		for (const raw of HOSTILE) expect(r.safeReturnUrl(raw), JSON.stringify(raw)).toBe('/dashboard');
	});

	it('AC4 the sign-in page hands a hostile returnUrl to the form as /dashboard', () => {
		for (const raw of HOSTILE) {
			const data = login(raw)();
			expect(data?.returnUrl, JSON.stringify(raw)).toBe('/dashboard');
		}
		expect(login('/cases?status=escalated')()?.returnUrl).toBe('/cases?status=escalated');
		expect(login(null)()?.returnUrl).toBe('/dashboard');
	});

	it('AC4 a signed-in user opening /login with a hostile returnUrl is sent to /dashboard, not off the site', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		for (const raw of HOSTILE) {
			const to = redirectOf(login(raw));
			expect(to, JSON.stringify(raw)).toBe('/dashboard');
		}
		expect(redirectOf(login('/alerts?status=new'))).toBe('/alerts?status=new');
	});
});
