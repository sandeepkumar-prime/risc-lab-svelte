// RISC-58 AC4, two guards of the second blind review (send-back of 2026-12-22, head 670dd4a) in the running app:
// - a filter, Back, then the same filter again filters again (the address asked for is forgotten once reached);
// - filters changed faster than the list loads show the last one's rows and no error from the loads cancelled.
// Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

test.describe('RISC-58 SAR list, filters again and in a hurry', () => {
	test.beforeEach(async ({ app }) => {
		await app.open('investigator', '/sar');
		await expect(app.heading('SAR filings')).toBeVisible();
		await expect(app.rows().first()).toBeVisible();
	});

	test('AC4 a filter, Back, then the same filter again filters again', async ({ page }) => {
		const filed = page.locator('.status-strip__item').filter({ hasText: 'Filed' });
		await filed.click();
		await expect(page).toHaveURL(/\/sar\?status=filed$/);
		await expect(filed).toHaveClass(/is-active/);
		await page.goBack();
		await expect(page).toHaveURL(/\/sar$/);
		await expect(filed).not.toHaveClass(/is-active/);
		await filed.click();
		await expect(page).toHaveURL(/\/sar\?status=filed$/);
		await expect(filed).toHaveClass(/is-active/);
	});

	test('AC4 statuses clicked in a hurry show the last one, and no error', async ({ page, app }) => {
		const strip = page.locator('.status-strip__item');
		// In one task, so each load is cancelled by the next before it can answer.
		await strip.evaluateAll((items) => items.forEach((b) => (b as HTMLButtonElement).click()));
		await expect(strip.last()).toHaveClass(/is-active/);
		await expect(page.locator('.table-wrap.is-loading')).toHaveCount(0);
		await expect(page.locator('app-skeleton')).toHaveCount(0);
		await expect(page.getByRole('alert')).toHaveCount(0);
		const count = Number(await strip.last().locator('strong').innerText());
		if (count > 0) await expect(app.rows()).toHaveCount(Math.min(count, 20));
		else await expect(page.getByText('No SARs match')).toBeVisible();
	});
});
