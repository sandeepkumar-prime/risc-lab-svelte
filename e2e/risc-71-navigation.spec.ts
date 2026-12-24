// RISC-71 AC1 to AC4 in the running app, with the real router: links on Transactions and in the details windows open in
// the app (a mark left on window is still there, so the app was not loaded again), and a search with Enter adds one step
// to the browser's history, a repeated one none. As the old app did (docs/cards/RISC-71.md, side by side).
// Runs in the main config's desktop project.
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

type Marked = { riscMark?: number };
const mark = (page: Page) => page.evaluate(() => void ((window as unknown as Marked).riscMark = 71));
const marked = (page: Page) => page.evaluate(() => (window as unknown as Marked).riscMark === 71);
const steps = (page: Page) => page.evaluate(() => history.length);
/** Time for a second, unwanted navigation to land: there is nothing to wait for when none comes. */
const quiet = (page: Page) => page.waitForTimeout(300);
const pathAndSearch = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).search;

test.describe('RISC-71 Transactions, the customer link in a row', () => {
	for (const how of ['click', 'Enter'] as const) {
		test(`AC1 ${how} on the link opens the customer in the app, and one Back returns to the filtered list`, async ({ page, app }) => {
			await app.open('investigator', '/transactions?direction=in');
			const link = app.rows().first().locator('a[href^="/customers/"]');
			const href = await link.getAttribute('href');
			await mark(page);
			const before = await steps(page);
			if (how === 'click') await link.click();
			else await link.press('Enter');
			await expect.poll(() => pathAndSearch(page)).toBe(href);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			expect(await marked(page), 'the app was not loaded again').toBe(true);
			expect(await steps(page)).toBe(before + 1);
			await page.goBack();
			await expect.poll(() => pathAndSearch(page)).toBe('/transactions?direction=in');
			await expect(page.getByRole('combobox', { name: 'Direction' })).toHaveValue('in');
			await expect(app.rows().first()).toBeVisible();
			expect(await marked(page), 'nor by Back').toBe(true);
		});
	}

	test('AC1 a click on the link does not open the details; a click elsewhere in the row does', async ({ page, app }) => {
		await app.open('investigator', '/transactions');
		const row = app.rows().first();
		await expect(row).toBeVisible();
		// The page stays where it is, so that a details window, if one opened, would be seen.
		await page.evaluate(() => window.addEventListener('click', (e) => e.preventDefault(), { capture: true, once: true }));
		await row.locator('a[href^="/customers/"]').click();
		await quiet(page);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await row.locator('td').first().click();
		await expect(app.dialog(/^Transaction /)).toBeVisible();
	});
});

test.describe('RISC-71 the details windows', () => {
	for (const name of ['the customer', 'Related alerts', 'Screen counterparty', 'All activity for customer']) {
		test(`AC2 Transactions, the link "${name}" opens its page in the app and closes the window`, async ({ page, app }) => {
			// Only a flagged transaction has "Related alerts".
			await app.open('investigator', '/transactions?flagged=true');
			await app.rows().first().locator('td').first().click();
			const dialog = app.dialog(/^Transaction /);
			const link = name === 'the customer' ? dialog.locator('dl a[href^="/customers/"]') : dialog.getByRole('link', { name });
			const href = (await link.getAttribute('href'))!;
			await mark(page);
			await link.click();
			await expect.poll(() => page.url()).toBe(new URL(href, page.url()).href);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			expect(await marked(page), 'the app was not loaded again').toBe(true);
		});
	}

	test('AC2 Screening history, the link "Re-screen" opens Screening in the app', async ({ page, app }) => {
		await app.open('investigator', '/screening/history');
		await app.rows().first().locator('td').first().click();
		const link = app.dialog(/^Screening /).getByRole('link', { name: 'Re-screen' });
		const href = (await link.getAttribute('href'))!;
		await mark(page);
		await link.click();
		await expect.poll(() => page.url()).toBe(new URL(href, page.url()).href);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await marked(page), 'the app was not loaded again').toBe(true);
	});

	for (const [path, title] of [
		['/transactions', /^Transaction /],
		['/screening/history', /^Screening /]
	] as const) {
		test(`AC2 ${path}, a click inside the window leaves it open, a click outside closes it`, async ({ page, app }) => {
			await app.open('investigator', path);
			await app.rows().first().locator('td').first().click();
			const dialog = app.dialog(title);
			await dialog.getByRole('heading', { level: 2 }).click();
			// The dialog's own edge: the click lands on the dialog itself and on nothing in it.
			await dialog.evaluate((d) => void d.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
			await quiet(page);
			await expect(dialog).toBeVisible();
			await page.locator('.modal-backdrop').click({ position: { x: 5, y: 5 } });
			await expect(dialog).toHaveCount(0);
		});
	}
});

const LISTS = [
	['AC3', '/cases', 'a'],
	['AC3', '/cases?view=board', 'a'],
	['AC3', '/cases?status=closed', 'a'],
	['AC4', '/alerts', 'a'],
	['AC4', '/transactions', 'a'],
	['AC4', '/transactions', "o'b"],
	['AC4', '/customers', 'a'],
	['AC4', '/customers', "o'b"]
] as const;

test.describe('RISC-71 the search box and the browser history', () => {
	for (const [ac, start, text] of LISTS) {
		test(`${ac} ${start}: Enter with "${text}" adds one step, Enter again none, and one Back undoes it`, async ({ page, app }) => {
			await app.open('investigator', start);
			const box = page.locator('form.toolbar').getByRole('searchbox');
			await expect(box).toBeVisible();
			await expect(page.locator('app-skeleton')).toHaveCount(0);
			const before = await steps(page);
			await box.fill(text);
			await box.press('Enter');
			await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe(text);
			await quiet(page);
			expect(await steps(page), 'after one Enter').toBe(before + 1);
			await box.press('Enter');
			await quiet(page);
			expect(await steps(page), 'after Enter again').toBe(before + 1);
			await page.goBack();
			await expect.poll(() => pathAndSearch(page)).toBe(start);
			await expect(box).toHaveValue('');
		});
	}

	for (const [label, start] of [
		['Table', '/cases'],
		['Board', '/cases?view=board']
	] as const) {
		test(`AC3 ${label} pressed while on that view adds no step`, async ({ page, app }) => {
			await app.open('investigator', start);
			const button = page.getByRole('group', { name: 'View' }).getByRole('button', { name: label });
			await expect(button).toHaveClass(/is-active/);
			const before = await steps(page);
			await button.click();
			await quiet(page);
			expect(await steps(page)).toBe(before);
			expect(pathAndSearch(page)).toBe(start);
		});
	}
});
