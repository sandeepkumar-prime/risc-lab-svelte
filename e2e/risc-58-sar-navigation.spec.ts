// RISC-58 AC4, the two navigation faults of the blind review (send-back of 2026-12-22), in the running app:
// - opening a SAR from the list, by its id link or by its row, stays in the app (the old routerLink and
//   router.navigate): a mark left on window before the click is still there after it, so the app was not loaded again;
// - Enter in the search box writes one history entry, so one Back returns to the list as it was (the old Router
//   ignored the second, identical navigation).
// /sar/<id> is the editor's placeholder until RISC-59. Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

test.describe('RISC-58 SAR list navigation', () => {
	test.beforeEach(async ({ app }) => {
		await app.open('investigator', '/sar');
		await expect(app.heading('SAR filings')).toBeVisible();
		await expect(app.rows().first()).toBeVisible();
	});

	test('AC4 the SAR id link opens the SAR without loading the app again', async ({ page, app }) => {
		await page.evaluate(() => ((window as unknown as { riscMark?: number }).riscMark = 58));
		const link = app.rows().first().locator('a.link-strong');
		const id = (await link.innerText()).trim();
		await link.click();
		await expect(page).toHaveURL(new RegExp(`/sar/${id}$`));
		expect(await page.evaluate(() => (window as unknown as { riscMark?: number }).riscMark)).toBe(58);
	});

	test('AC4 a click on the row opens the SAR without loading the app again', async ({ page, app }) => {
		await page.evaluate(() => ((window as unknown as { riscMark?: number }).riscMark = 58));
		const row = app.rows().first();
		const id = (await row.locator('a.link-strong').innerText()).trim();
		await row.locator('td').nth(1).click();
		await expect(page).toHaveURL(new RegExp(`/sar/${id}$`));
		expect(await page.evaluate(() => (window as unknown as { riscMark?: number }).riscMark)).toBe(58);
	});

	test('AC4 a search with Enter, then one Back, returns to the unfiltered list', async ({ page }) => {
		const box = page.getByRole('searchbox', { name: 'Search SARs' });
		await box.fill('SAR');
		await box.press('Enter');
		await expect(page).toHaveURL(/\/sar\?q=SAR$/);
		await page.goBack();
		await expect(page).toHaveURL(/\/sar$/);
		await expect(box).toHaveValue('');
	});
});

// The guards on /sar, every way in: signed out asks for sign-in (the (app) layout's guard); the three roles the old
// RoleGuard let in see the list; the analyst is sent to the dashboard with an explanation (also in
// shell-navigation.spec.ts, kept here so this card's page has every guard beside it).
test.describe('RISC-58 SAR list guards', () => {
	test('AC2 signed out, /sar asks for sign-in', async ({ page }) => {
		await page.goto('/sar');
		await expect(page).toHaveURL(/\/login/);
	});

	for (const persona of ['investigator', 'officer', 'admin'] as const) {
		test(`AC2 ${persona} deep-linking to /sar sees the SAR filings list`, async ({ page, app }) => {
			await app.open(persona, '/sar');
			await expect(page).toHaveURL(/\/sar$/);
			await expect(app.heading('SAR filings')).toBeVisible();
			await expect(app.rows().first()).toBeVisible();
		});
	}

	test('AC2 analyst deep-linking to /sar is sent to the dashboard with an explanation', async ({ page, app }) => {
		await app.open('analyst', '/sar');
		await expect(page).toHaveURL(/\/dashboard/);
		await expect(app.toast('Access restricted')).toBeVisible();
	});
});

test.describe('RISC-58 SAR list header link', () => {
	test('AC4 "Cases awaiting SAR decision" opens the cases pending review or escalated, in the app', async ({ page, app }) => {
		await app.open('investigator', '/sar');
		await expect(app.heading('SAR filings')).toBeVisible();
		await page.evaluate(() => ((window as unknown as { riscMark?: number }).riscMark = 58));
		await page.getByRole('link', { name: 'Cases awaiting SAR decision' }).click();
		await expect(page).toHaveURL(/\/cases\?status=pending_review(,|%2C)escalated$/);
		expect(await page.evaluate(() => (window as unknown as { riscMark?: number }).riscMark)).toBe(58);
	});
});
