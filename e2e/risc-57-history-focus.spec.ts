// RISC-57 AC3, added after review: in the real router, a change of the history page's filters keeps the focus on the
// control that made it and brings the window back to the top. The old app did both: its router left focus alone and
// was set to scrollPositionRestoration 'top' (risc-lab cba2465, app-routing.module.ts), measured on the running old
// app (docs/cards/RISC-57.md, Build after review). Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

test.describe('RISC-57 screening history, focus and scroll', () => {
	test('AC3 choosing a decision keeps the focus on the filter and scrolls to the top', async ({ page, app }) => {
		await app.open('analyst', '/screening/history');
		await expect(app.rows()).toHaveCount(20);
		const decision = page.getByRole('combobox', { name: 'Decision' });
		await decision.focus();
		await page.evaluate(() => window.scrollTo(0, 60));
		expect(await page.evaluate(() => window.scrollY), 'the page can scroll').toBe(60);
		await decision.selectOption('pending');
		await expect(page).toHaveURL(/\/screening\/history\?decision=pending$/);
		await expect(app.rangeLabel()).toHaveText(/of 11$/);
		await expect(decision).toBeFocused();
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
	});

	test('AC3 Next page, and then Back, from the foot of the list scroll to the top', async ({ page, app }) => {
		await app.open('analyst', '/screening/history?pageSize=10');
		await expect(app.rows()).toHaveCount(10);
		const toFoot = async () => {
			await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
			expect(await page.evaluate(() => window.scrollY), 'the page can scroll').toBeGreaterThan(0);
		};
		await toFoot();
		await page.getByRole('button', { name: 'Next page' }).click();
		await expect(page).toHaveURL(/\/screening\/history\?page=2&pageSize=10$/);
		await expect(app.rangeLabel()).toHaveText(/^\s*11–20 of/);
		await expect.poll(() => page.evaluate(() => window.scrollY), 'after Next page').toBe(0);

		await toFoot();
		await page.goBack();
		await expect(page).toHaveURL(/\/screening\/history\?pageSize=10$/);
		await expect(app.rangeLabel()).toHaveText(/^\s*1–10 of/);
		await expect.poll(() => page.evaluate(() => window.scrollY), 'after Back').toBe(0);
	});

	test('AC3 Back from another page returns to the top of the list', async ({ page, app }) => {
		// A short window, so that the page can scroll while its skeleton still stands in for the list.
		await page.setViewportSize({ width: 1440, height: 400 });
		await app.open('analyst', '/screening/history');
		await expect(app.rows()).toHaveCount(20);
		await page.evaluate(() => window.scrollTo(0, 60));
		expect(await page.evaluate(() => window.scrollY), 'the page can scroll').toBe(60);
		// A click by script: Playwright's own click could scroll the page first.
		await app.nav().getByRole('link', { name: 'Alerts' }).evaluate((link: HTMLElement) => link.click());
		await expect(page).toHaveURL(/\/alerts$/);
		await expect(app.rangeLabel()).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(/\/screening\/history$/);
		await expect(app.rows().first()).toContainText('SCR-');
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
	});
});
