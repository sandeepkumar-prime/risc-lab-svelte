// RISC-11 AC4, added in Build after the blind review: the sign-in page only ever sends the user on to a
// path on this site. The reference's navigateByUrl could not leave the app; SvelteKit's redirect and
// goto can, so a hostile returnUrl ("//evil.example", a backslash, a control character, a full URL)
// must stay on this site. Changed after Verify (RISC-Q35): such an address no longer falls back to
// /dashboard but opens a path on this site, as in the reference. The AC4 tests in AC4-guards are unchanged.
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

// Each odd or hostile return address and the path on this site it opens. The person ruled
// (RISC-Q35, 2026-12-10) that these must not fall back silently to /dashboard, and that
// "/..//evil.example" must be rejected; so, as the reference's navigateByUrl did, each becomes a
// path on this site (mostly the not-found page). Where the reference's own result is a path on this
// site it is matched; side-by-side .prime/tmp/RISC-11/verifier-1/sbs/ref.jsonl, P4.
const ODD: [string, string][] = [
	['//evil.example', '/evil.example'],
	['//evil.example/dashboard', '/evil.example/dashboard'],
	['/\\evil.example', '/%5Cevil.example'],
	['\\\\evil.example', '/%5C%5Cevil.example'],
	['/\t/evil.example', '/%09/evil.example'],
	['/\n/evil.example', '/%0A/evil.example'],
	['/\u0000/evil.example', '/%00/evil.example'],
	['/\u007f/evil.example', '/%7F/evil.example'],
	[' /cases', '/%20/cases'],
	['https://evil.example/dashboard', '/https:/evil.example/dashboard'],
	['javascript:alert(1)', '/javascript:alert(1)'],
	['evil.example', '/evil.example'],
	['cases', '/cases'],
	['/..//evil.example', '/evil.example'],
	['/a/..//evil.example', '/evil.example'],
	['/%2F%2Fevil.example', '/%2F%2Fevil.example']
];

/** True when goto or redirect to this address stays on this site. */
function onThisSite(to: string): boolean {
	return to.startsWith('/') && !to.startsWith('//') && new URL(to, location.origin).origin === location.origin;
}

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

	it('AC4 an odd or hostile return address becomes a path on this site, not /dashboard', () => {
		for (const [raw, to] of ODD) {
			const got = r.safeReturnUrl(raw);
			expect(got, JSON.stringify(raw)).toBe(to);
			expect(onThisSite(got), JSON.stringify(raw)).toBe(true);
		}
		expect(r.safeReturnUrl('')).toBe('/dashboard');
	});

	it('AC4 "/..//evil.example" is rejected: it never opens a "//" address', () => {
		for (const raw of ['/..//evil.example', '/../..//evil.example', '/./..//evil.example', '/x/../..//evil.example']) {
			const got = r.safeReturnUrl(raw);
			expect(got.startsWith('//'), JSON.stringify(raw)).toBe(false);
			expect(got, JSON.stringify(raw)).toBe('/evil.example');
		}
	});

	it('AC4 the sign-in page hands an odd returnUrl to the form as a path on this site', () => {
		for (const [raw, to] of ODD) {
			const data = login(raw)();
			expect(data?.returnUrl, JSON.stringify(raw)).toBe(to);
		}
		expect(login('/cases?status=escalated')()?.returnUrl).toBe('/cases?status=escalated');
		expect(login(null)()?.returnUrl).toBe('/dashboard');
		expect(login('')()?.returnUrl).toBe('/dashboard');
	});

	it('AC4 a signed-in user opening /login with an odd returnUrl is sent to that path on this site', async () => {
		await m.auth.login(EMAILS.analyst, DEMO_PASSWORD);
		for (const [raw, to] of ODD) {
			const got = redirectOf(login(raw));
			expect(got, JSON.stringify(raw)).toBe(to);
			expect(onThisSite(got ?? ''), JSON.stringify(raw)).toBe(true);
		}
		expect(redirectOf(login('/alerts?status=new'))).toBe('/alerts?status=new');
	});
});
