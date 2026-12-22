// RISC-57 AC3, added after the fifth review: with real keys, only Enter opens the focused row (the old (keydown.enter),
// risc-lab cba2465). Runs in the main config's desktop project; it passes on the old app too (docs/cards/RISC-57.md,
// Build after the fifth review).
import { expect, test } from './support/fixtures';

test.describe('RISC-57 screening history, keys on a row', () => {
	test('AC3 Tab moves from row to row and other keys do nothing, only Enter opens a row', async ({ page, app }) => {
		await app.open('analyst', '/screening/history');
		await expect(app.rows()).toHaveCount(20);
		const row = app.rows().first();
		await row.focus();
		await expect(row).toBeFocused();
		for (const key of ['Space', 'a', 'ArrowDown', 'Escape']) {
			await page.keyboard.press(key);
			// Long enough for a dialog to open.
			await page.waitForTimeout(300);
			await expect(page.getByRole('dialog'), key).toHaveCount(0);
			await expect(row).toBeFocused();
		}
		await page.keyboard.press('Tab');
		await page.waitForTimeout(300);
		await expect(page.getByRole('dialog'), 'Tab').toHaveCount(0);
		await expect(app.rows().nth(1)).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('dialog')).toBeVisible();
	});
});
