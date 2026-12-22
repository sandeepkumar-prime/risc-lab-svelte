// RISC-57 AC3: in the real router, Enter in the history page's search box adds one entry to the browser's history
// (the box fires a submit and a search event; the old router ignored the second navigation to the same address), so
// one Back returns to the unsearched list. Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

test.describe('RISC-57 screening history', () => {
	test('AC3 Enter in the search box writes the URL once, and one Back restores the list', async ({ page, app }) => {
		await app.open('analyst', '/screening/history?decision=pending');
		await expect(app.rangeLabel()).toHaveText(/of 11$/);
		const box = page.getByRole('searchbox', { name: 'Search screenings' });
		await box.fill('zz-nothing-zz');
		await box.press('Enter');
		await expect(page.getByText('No screenings found')).toBeVisible();
		await expect(page).toHaveURL(/\/screening\/history\?q=zz-nothing-zz&decision=pending$/);
		await page.goBack();
		await expect(page).toHaveURL(/\/screening\/history\?decision=pending$/);
		await expect(app.rangeLabel()).toHaveText(/of 11$/);
	});
});
