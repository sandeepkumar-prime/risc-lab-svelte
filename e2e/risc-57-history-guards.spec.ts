// RISC-57 AC3, added after the third review: in the real router and with real keys, a filter can be chosen again after
// Back, and Enter with a modifier held does not open a row (the old (keydown.enter), risc-lab cba2465). Runs in the
// main config's desktop project; it passes on the old app too (docs/cards/RISC-57.md, Build after the third review).
import { expect, test } from './support/fixtures';

test.describe('RISC-57 screening history, guards', () => {
	test('AC3 a decision chosen, undone by Back and chosen again filters again', async ({ page, app }) => {
		await app.open('analyst', '/screening/history');
		await expect(app.rows()).toHaveCount(20);
		const decision = page.getByRole('combobox', { name: 'Decision' });
		await decision.selectOption('pending');
		await expect(page).toHaveURL(/\/screening\/history\?decision=pending$/);
		await expect(app.rangeLabel()).toHaveText(/of 11$/);
		await page.goBack();
		await expect(page).toHaveURL(/\/screening\/history$/);
		await expect(decision).toHaveValue('');
		await expect(app.rows()).toHaveCount(20);
		await decision.selectOption('pending');
		await expect(page).toHaveURL(/\/screening\/history\?decision=pending$/);
		await expect(app.rangeLabel()).toHaveText(/of 11$/);
	});

	test('AC3 Enter with Shift, Alt, Meta or Control held does not open a row, a plain Enter does', async ({ page, app }) => {
		await app.open('analyst', '/screening/history');
		await expect(app.rows()).toHaveCount(20);
		const row = app.rows().first();
		await row.focus();
		await expect(row).toBeFocused();
		for (const modifier of ['Shift', 'Alt', 'Meta', 'Control']) {
			await page.keyboard.press(`${modifier}+Enter`);
			// Long enough for a dialog to open.
			await page.waitForTimeout(300);
			await expect(page.getByRole('dialog'), `${modifier}+Enter`).toHaveCount(0);
		}
		await page.keyboard.press('Enter');
		await expect(page.getByRole('dialog')).toBeVisible();
	});
});
