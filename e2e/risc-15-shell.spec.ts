// RISC-15 acceptance tests, desktop: what AC2 to AC4 say that the reference's own shell specs
// (e2e/shell-navigation.spec.ts, byte-identical) do not check. Each expectation is read from the
// reference at risc-lab cba2465: src/app/layout/nav.ts, shell.component.ts and .html,
// app-routing.module.ts (docs/cards/RISC-15.md, Test design).
import { expect, Persona, STORAGE_KEYS, test } from './support/fixtures';

const SIDEBAR_KEY = 'riskguard.sidebar';

test.describe('RISC-15 sidebar', () => {
	test('AC2 the links sit under Monitor, Investigate and Govern, and Govern only for officers and admins', async ({ page, app }) => {
		await app.login('analyst');
		const nav = app.nav();
		await expect(nav.getByText('Monitor', { exact: true })).toBeVisible();
		await expect(nav.getByText('Investigate', { exact: true })).toBeVisible();
		await expect(nav.getByText('Govern', { exact: true })).toHaveCount(0);
		await app.logout();

		await app.login('officer');
		for (const section of ['Monitor', 'Investigate', 'Govern']) {
			await expect(app.nav().getByText(section, { exact: true })).toBeVisible();
		}
		// Order within the sections is the reference's.
		const labels = await page.locator('nav[aria-label="Main"] a').allInnerTexts();
		expect(labels.map((l) => l.trim())).toEqual([
			'Dashboard',
			'Alerts',
			'Transactions',
			'Screening',
			'Cases',
			'Customers',
			'SAR filings',
			'Detection rules',
			'Administration'
		]);
	});

	// Each persona's sections and the links in each, per the reference's nav.ts sections and roles
	// (added after Verify: a link moved to another section, or Govern shown to an investigator, must fail).
	const MONITOR = ['Dashboard', 'Alerts', 'Transactions', 'Screening'];
	const SECTIONS_BY_PERSONA: [Persona, [string, string[]][]][] = [
		['analyst', [['Monitor', MONITOR], ['Investigate', ['Cases', 'Customers']]]],
		['investigator', [['Monitor', MONITOR], ['Investigate', ['Cases', 'Customers', 'SAR filings']]]],
		['officer', [['Monitor', MONITOR], ['Investigate', ['Cases', 'Customers', 'SAR filings']], ['Govern', ['Detection rules', 'Administration']]]],
		['admin', [['Monitor', MONITOR], ['Investigate', ['Cases', 'Customers', 'SAR filings']], ['Govern', ['Detection rules', 'Administration']]]]
	];
	for (const [persona, expected] of SECTIONS_BY_PERSONA) {
		test(`AC2 each link sits in the reference's section for the ${persona}`, async ({ page, app }) => {
			await app.login(persona);
			const sections = page.locator('nav[aria-label="Main"] .sidebar__section');
			await expect(sections).toHaveCount(expected.length);
			const actual: [string, string[]][] = [];
			for (let i = 0; i < expected.length; i++) {
				const section = sections.nth(i);
				const title = (await section.locator('.sidebar__section-title').innerText()).trim();
				const links = (await section.locator('a').allInnerTexts()).map((l) => l.trim());
				actual.push([title, links]);
			}
			expect(actual.map(([t, l]) => [t.toLowerCase(), l])).toEqual(expected.map(([t, l]) => [t.toLowerCase(), l]));
		});
	}

	test('AC2 the active link follows navigation', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		const alerts = app.nav().getByRole('link', { name: 'Alerts', exact: true });
		const cases = app.nav().getByRole('link', { name: 'Cases', exact: true });
		await expect(alerts).toHaveClass(/sidebar__link--active/);
		await cases.click();
		await expect(page).toHaveURL(/\/cases/);
		await expect(cases).toHaveClass(/sidebar__link--active/);
		await expect(alerts).not.toHaveClass(/sidebar__link--active/);
	});

	test('AC2 a collapsed sidebar is remembered across visits', async ({ page, app }) => {
		await app.login('analyst');
		await page.getByRole('button', { name: 'Collapse sidebar' }).click();
		expect(await page.evaluate((k) => localStorage.getItem(k), SIDEBAR_KEY)).toBe('collapsed');
		await page.reload();
		await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
		await page.getByRole('button', { name: 'Expand sidebar' }).click();
		expect(await page.evaluate((k) => localStorage.getItem(k), SIDEBAR_KEY)).toBe('expanded');
		await page.reload();
		await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
	});
});

test.describe('RISC-15 top bar', () => {
	test('AC3 search waits for two characters, then lists alerts and opens the one chosen', async ({ page, app }) => {
		await app.login('analyst');
		const search = page.getByRole('searchbox', { name: 'Global search' });
		await search.fill('A');
		await page.waitForTimeout(400); // past the reference's 250 ms wait
		await expect(page.getByText('Searching…')).toHaveCount(0);
		await expect(page.getByText(/No matches for/)).toHaveCount(0);

		await search.fill('AL-00051');
		await expect(page.locator('.dropdown__title', { hasText: 'Alerts' })).toBeVisible();
		await page.getByRole('link', { name: /AL-00051/ }).first().click();
		await expect(page).toHaveURL(/\/alerts\/AL-00051$/);
		await expect(search).toBeVisible();
		await expect(page.locator('.dropdown--search')).toHaveCount(0);
	});

	test('AC3 a customer result shows the name and the customer ID', async ({ page, app }) => {
		await app.login('analyst');
		await page.getByRole('searchbox', { name: 'Global search' }).fill('Arash');
		await expect(page.locator('.dropdown__title', { hasText: 'Customers' })).toBeVisible();
		const result = page.getByRole('link', { name: /Arash Fernandez/ }).first();
		await expect(result).toContainText('C10001');
	});

	test('AC3 the notifications menu closes on a click outside', async ({ page, app }) => {
		await app.login('analyst');
		await page.getByRole('button', { name: 'Notifications' }).click();
		const markAll = page.getByRole('button', { name: 'Mark all read' });
		await expect(markAll).toBeVisible();
		await page.locator('main#main').click({ position: { x: 5, y: 5 } });
		await expect(markAll).toHaveCount(0);
	});

	test('AC3 the account menu shows name, email and team, and closes on navigation', async ({ page, app }) => {
		await app.login('investigator');
		const account = page.getByRole('button', { name: 'Account menu' });
		await expect(account).toContainText('Mei Lin');
		await expect(account).toContainText('Investigator');
		await account.click();
		await expect(page.getByText('mei.lin@riskguard.demo')).toBeVisible();
		await expect(page.getByText('L2 Investigations')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(1);
		await page.getByRole('link', { name: 'My open alerts' }).click();
		await expect(page).toHaveURL(/\/alerts\?.*assignee=me/);
		await expect(page).toHaveURL(/status=open/);
		await expect(page.getByText('mei.lin@riskguard.demo')).toHaveCount(0);
	});

	test('AC3 the progress bar shows while a request runs and goes when it ends', async ({ page, app }) => {
		await app.login('analyst');
		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true }));
		}, STORAGE_KEYS.settings);
		await page.reload();
		await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();
		await expect(page.locator('.progress')).toHaveCount(0, { timeout: 5000 });
		await page.getByRole('searchbox', { name: 'Global search' }).fill('zzqqxx');
		await expect(page.locator('.progress .progress__bar')).toBeVisible();
		await expect(page.getByText('No matches for “zzqqxx”')).toBeVisible({ timeout: 5000 });
		await expect(page.locator('.progress')).toHaveCount(0);
	});
});

test.describe('RISC-15 routing', () => {
	test('AC4 a signed-out visit to / goes to the sign-in page', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/login/);
		await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
	});

	test('AC4 a signed-out visit to a role-guarded address asks for sign-in, not for a role', async ({ page, app }) => {
		await page.goto('/sar');
		await expect(page).toHaveURL(/\/login\?returnUrl=/);
		expect(decodeURIComponent(new URL(page.url()).searchParams.get('returnUrl') ?? '')).toBe('/sar');
		await expect(app.toast('Access restricted')).toHaveCount(0);
	});

	const allowed: [Persona, string[]][] = [
		['investigator', ['/sar', '/sar/SAR-00501']],
		['officer', ['/sar', '/rules', '/rules/R001', '/admin', '/admin/audit']],
		['admin', ['/sar/SAR-00501', '/rules', '/admin/system']]
	];
	for (const [persona, paths] of allowed) {
		test(`AC4 ${persona} reaches ${paths.join(', ')}`, async ({ page, app }) => {
			await app.login(persona);
			for (const path of paths) {
				await page.goto(path);
				await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();
				await expect(page).toHaveURL(new RegExp(`${path}$`));
				await expect(app.toast('Access restricted')).toHaveCount(0);
			}
		});
	}

	test('AC4 every reference route has its document title', async ({ page, app }) => {
		await app.login('admin');
		const titles: [string, string][] = [
			['/dashboard', 'Dashboard · RiskGuard'],
			['/alerts', 'Alerts · RiskGuard'],
			['/cases', 'Cases · RiskGuard'],
			['/customers', 'Customers · RiskGuard'],
			['/transactions', 'Transactions · RiskGuard'],
			['/screening', 'Screening · RiskGuard'],
			['/sar', 'SAR filings · RiskGuard'],
			['/rules', 'Detection rules · RiskGuard'],
			['/admin', 'Administration · RiskGuard']
		];
		for (const [path, title] of titles) {
			await page.goto(path);
			await expect(page).toHaveTitle(title);
		}
	});

	test('AC4 feature addresses without a page yet show a placeholder inside the shell, not the not-found page', async ({ page, app }) => {
		await app.login('admin');
		for (const path of ['/alerts', '/alerts/AL-00051', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/transactions', '/screening', '/sar', '/rules', '/admin', '/admin/audit']) {
			await page.goto(path);
			await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();
			await expect(page.locator('main#main')).not.toBeEmpty();
			await expect(page.getByText('Page not found')).toHaveCount(0);
		}
	});
});
