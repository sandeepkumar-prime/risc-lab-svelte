// RISC-58 AC4, two guards of the third blind review (send-back of 2026-12-22, head 3bb063c) in the running app:
// - opened at /sar?status=draft, Clear reaches /sar and the list is unfiltered (the empty address a shallow
//   navigation reached wins over the one the page was opened at);
// - a column clicked twice sorts descending, then ascending, and its header is the one marked.
// Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

test.describe('RISC-58 SAR list, a deep-linked filter cleared and a column sorted twice', () => {
	test('AC4 opened at /sar?status=draft, Clear shows every SAR on /sar', async ({ page, app }) => {
		await app.open('investigator', '/sar');
		await expect(app.rows().first()).toBeVisible();
		const all = await app.rows().count();
		await page.goto('/sar?status=draft');
		const draft = page.locator('.status-strip__item').filter({ hasText: 'Draft' });
		await expect(draft).toHaveClass(/is-active/);
		await expect(app.rows().first()).toBeVisible();
		const drafts = await app.rows().count();
		expect(drafts).toBeLessThan(all);
		await page.getByRole('button', { name: 'Clear' }).click();
		await expect(page).toHaveURL(/\/sar$/);
		await expect(draft).not.toHaveClass(/is-active/);
		await expect(app.rows()).toHaveCount(all);
		await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0);
	});

	test('AC4 a column clicked twice sorts descending, then ascending, and its header is marked', async ({ page, app }) => {
		await app.open('investigator', '/sar');
		await expect(app.rows().first()).toBeVisible();
		const amount = page.locator('thead th').filter({ hasText: 'Amount' });
		const updated = page.locator('thead th').filter({ hasText: 'Updated' });
		await expect(updated).toHaveAttribute('aria-sort', 'descending');
		await amount.getByRole('button').click();
		await expect(page).toHaveURL(/\/sar\?sort=amount$/);
		await expect(amount).toHaveAttribute('aria-sort', 'descending');
		await expect(updated).toHaveAttribute('aria-sort', 'none');
		await amount.getByRole('button').click();
		await expect(page).toHaveURL(/\/sar\?sort=amount&dir=asc$/);
		await expect(amount).toHaveAttribute('aria-sort', 'ascending');
	});
});
