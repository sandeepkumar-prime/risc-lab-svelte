// RISC-11 AC5: the sign-in and not-found pages keep the reference's texts, field labels, persona
// buttons and page titles (risc-lab cba2465: features/auth/login.component.html,
// not-found.component.ts, app-routing.module.ts). Uses the reference's own e2e helpers, so a page
// that throws or logs an error fails too.
import { expect, PASSWORD, STORAGE_KEYS, test, USERS } from './support/fixtures';

const PERSONAS = [
	{ name: 'Priya Sharma', role: 'L1 Analyst', blurb: 'Triage alerts, screen names, escalate to cases' },
	{ name: 'Mei Lin', role: 'Investigator', blurb: 'Work cases, gather evidence, draft SARs' },
	{ name: 'Sarah Whitfield', role: 'Compliance Officer', blurb: 'Approve & file SARs, tune detection rules' },
	{ name: 'Arjun Mehta', role: 'Administrator', blurb: 'Manage users, audit trail and mock backend' }
];

test.describe('RISC-11 sign-in and not-found pages', () => {
	test('AC5 the sign-in page keeps the reference title, texts and field labels', async ({ page }) => {
		await page.goto('/login');
		await expect(page).toHaveTitle('Sign in · RiskGuard');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Financial crime compliance, in one workspace.');
		await expect(page.getByRole('heading', { level: 2, name: 'Sign in' })).toBeVisible();
		for (const text of [
			'Transaction monitoring, case investigation, KYC risk profiling, sanctions screening and regulatory reporting – unified for AML teams.',
			'Rule-driven transaction monitoring with alert triage',
			'Case management with four-eyes review workflow',
			'Fuzzy watchlist screening (OFAC, UN, EU, HMT, PEP)',
			'SAR drafting, approval and e-filing',
			'Demo environment · all customers, transactions and watchlist entries are synthetic.',
			'or continue as'
		]) {
			await expect(page.getByText(text, { exact: true })).toBeVisible();
		}
		await expect(page.locator('.login__card .muted')).toHaveText(
			'Use one of the demo personas below, or sign in manually with password demo123.'
		);
		await expect(page.getByLabel('Work email')).toHaveAttribute('type', 'email');
		await expect(page.getByLabel('Work email')).toHaveAttribute('placeholder', 'name@riskguard.demo');
		await expect(page.getByLabel('Work email')).toHaveAttribute('autocomplete', 'username');
		await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password');
		await expect(page.getByLabel('Password')).toHaveAttribute('autocomplete', 'current-password');
		await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
		await expect(page.getByText('Your session expired. Please sign in again.')).toHaveCount(0);
	});

	test('AC5 the four persona buttons show name, role and what the persona does', async ({ page }) => {
		await page.goto('/login');
		const buttons = page.locator('.login__personas button.persona');
		await expect(buttons).toHaveCount(4);
		for (const [i, p] of PERSONAS.entries()) {
			const b = buttons.nth(i);
			await expect(b.locator('strong')).toHaveText(p.name);
			await expect(b.locator('.persona__role')).toHaveText(p.role);
			await expect(b.locator('small')).toHaveText(p.blurb);
		}
	});

	test('AC5 ?expired=1 shows "Your session expired. Please sign in again."', async ({ page }) => {
		await page.goto('/login?returnUrl=%2Falerts&expired=1');
		await expect(page.locator('.banner--warning')).toHaveText('Your session expired. Please sign in again.');
	});

	test('AC5 the button reads "Signing in…" and the form is locked while signing in', async ({ page }) => {
		await page.addInitScript((key) => {
			localStorage.setItem(key, JSON.stringify({ minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true }));
		}, STORAGE_KEYS.settings);
		await page.goto('/login');
		await page.getByLabel('Work email').fill(USERS.analyst.email);
		await page.getByLabel('Password').fill(PASSWORD);
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
		await expect(page.locator('.login__personas button.persona').first()).toBeDisabled();
		await expect(page).toHaveURL(/\/dashboard/);
	});

	test('AC5 after sign-in the page opens the return address', async ({ page }) => {
		await page.goto('/cases?status=escalated');
		await expect(page).toHaveURL(/\/login\?returnUrl=/);
		await page.getByLabel('Work email').fill(USERS.officer.email);
		await page.getByLabel('Password').fill(PASSWORD);
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await expect(page).toHaveURL(/\/cases\?status=escalated$/);
		const session = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), STORAGE_KEYS.session);
		expect(session?.user?.id).toBe(USERS.officer.id);
	});

	test('AC5 a signed-in user opening /login is sent to /dashboard', async ({ page }) => {
		await page.goto('/login');
		await page.getByRole('button', { name: /Arjun Mehta/ }).click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/login');
		await expect(page).toHaveURL(/\/dashboard$/);
	});

	test('AC5 an unknown address shows the reference not-found page and title', async ({ page }) => {
		await page.goto('/login');
		await page.getByRole('button', { name: /Priya Sharma/ }).click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/no-such-page');
		await expect(page).toHaveTitle('Not found · RiskGuard');
		await expect(page.getByText('Page not found', { exact: true })).toBeVisible();
		await expect(
			page.getByText('The page you are looking for does not exist or you do not have access to it.', { exact: true })
		).toBeVisible();
		const back = page.getByRole('link', { name: 'Back to dashboard' });
		await expect(back).toHaveAttribute('href', '/dashboard');
		await expect(back).toHaveClass(/btn--primary/);
	});
});
