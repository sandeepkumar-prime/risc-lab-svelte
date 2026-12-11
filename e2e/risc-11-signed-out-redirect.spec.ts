// RISC-11, added after Verify sent the card back. AC1: the reference's helper App.login reads
// page.url() once, right after page.goto; so a signed-out deep link must already be at
// /login?returnUrl=… when the page has loaded, as in the reference, or the deferred reference spec
// "returns to the originally requested page after sign-in" loses its return address. AC4: an odd or
// hostile return address opens a path on this site (the person's ruling, RISC-Q35), not /dashboard.
import { expect, PASSWORD, STORAGE_KEYS, test, USERS } from './support/fixtures';

const DEEP_LINKS = ['/alerts/AL-00051', '/dashboard', '/cases?status=escalated', '/admin/users'];

test.describe('RISC-11 signed-out redirect and return address', () => {
	test('AC1 a signed-out deep link is at /login with its return address once the page has loaded', async ({ page }) => {
		for (const path of DEEP_LINKS) {
			await page.goto(path);
			const url = new URL(page.url());
			expect(url.pathname, path).toBe('/login');
			expect(url.searchParams.get('returnUrl'), path).toBe(path);
		}
	});

	test('AC1 an expired or unreadable session is sent to /login before the page has loaded too', async ({ page }) => {
		for (const stored of [
			JSON.stringify({ token: 't', user: { id: 'u' }, expiresAt: new Date(Date.now() - 60_000).toISOString() }),
			'not json'
		]) {
			await page.goto('/login');
			await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEYS.session, stored]);
			await page.goto('/alerts/AL-00051');
			expect(new URL(page.url()).pathname, stored).toBe('/login');
		}
	});

	test('AC1 a signed-in deep link stays where it was asked for', async ({ page }) => {
		await page.goto('/login');
		await page.getByRole('button', { name: /Priya Sharma/ }).click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/cases?status=escalated');
		expect(new URL(page.url()).pathname).toBe('/cases');
		await expect(page).toHaveTitle('Not found · RiskGuard');
	});

	test('AC4 signing in with a hostile return address opens a page on this site, not /dashboard', async ({ page }) => {
		await page.goto('/login?returnUrl=' + encodeURIComponent('/..//evil.example'));
		const origin = new URL(page.url()).origin;
		await page.getByLabel('Work email').fill(USERS.analyst.email);
		await page.getByLabel('Password').fill(PASSWORD);
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await expect(page).toHaveURL((u) => u.pathname === '/evil.example');
		expect(new URL(page.url()).origin).toBe(origin);
		await expect(page.getByText('Page not found', { exact: true })).toBeVisible();
	});
});
