// RISC-70, added after the answer to RISC-Q159: a click on the link or tab of the page already open leaves the scroll
// where it is, as the old app's router did (it ignored a navigation to the address already open). Any other address,
// the same page with another filter included, still opens at the top.
// Runs in the main config's desktop project; passes against the old app too (BASE_URL). Links are used by script or by
// keyboard, so that Playwright's own scrolling into view cannot move the window.
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function scrollDown(page: Page): Promise<number> {
	await page.evaluate(() => window.scrollTo(0, 150));
	const y = await scrollY(page);
	expect(y, 'the page can scroll').toBeGreaterThan(0);
	return y;
}

async function use(page: Page, link: Locator, by: 'click' | 'Enter'): Promise<void> {
	if (by === 'click') return link.evaluate((a: HTMLElement) => a.click());
	await link.evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
	await page.keyboard.press('Enter');
}

/** Nothing on the page shows that an ignored click is over, so the check waits past any scroll that would follow it. */
async function expectScrollKept(page: Page, y: number): Promise<void> {
	await page.waitForTimeout(600);
	expect(await scrollY(page), 'the window stays where it was').toBe(y);
}

test.beforeEach(async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 400 });
});

for (const by of ['click', 'Enter'] as const) {
	for (const [name, path] of [
		['Alerts', '/alerts'],
		['Customers', '/customers']
	] as const) {
		test(`AC4 ${by} on the sidebar link of the page already open (${path}) keeps the scroll`, async ({ page, app }) => {
			await app.open('admin', path);
			await expect(app.rangeLabel()).toBeVisible();
			const y = await scrollDown(page);
			await use(page, app.nav().getByRole('link', { name }), by);
			await expectScrollKept(page, y);
			expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);
		});
	}

	for (const [name, path] of [
		['Audit trail', '/admin/audit'],
		['Screening history', '/screening/history']
	] as const) {
		test(`AC4 ${by} on the section tab of the page already open (${path}) keeps the scroll`, async ({ page, app }) => {
			await app.open('admin', path);
			await expect(app.rangeLabel()).toBeVisible();
			const y = await scrollDown(page);
			await use(page, page.locator('.tabs').getByRole('link', { name }), by);
			await expectScrollKept(page, y);
		});
	}
}

test('AC4 a notification for the page already open keeps the scroll', async ({ page, app }) => {
	await app.open('analyst', '/customers');
	await expect(app.rangeLabel()).toBeVisible();
	const bell = page.getByRole('button', { name: 'Notifications' });
	const item = page.getByRole('button', { name: /Critical alert/ }).first();
	await bell.click();
	await item.click();
	await expect(page).toHaveURL(/\/alerts\/AL-\d{5}$/);
	await expect(page.getByRole('link', { name: 'Profile' })).toBeVisible();
	const y = await scrollDown(page);
	await use(page, bell, 'click');
	await use(page, item, 'click');
	await expectScrollKept(page, y);
});

// A list keeps its filter in the address without a full navigation: the link's address is then another one.
for (const [name, path] of [
	['Alerts', '/alerts'],
	['Customers', '/customers']
] as const) {
	test(`AC2 the sidebar link of ${path} after a filter still goes to the top`, async ({ page, app }) => {
		await app.open('admin', path);
		await expect(app.rangeLabel()).toBeVisible();
		await page.locator('button[aria-label="Next page"]').evaluate((b: HTMLElement) => b.click());
		await expect(page).toHaveURL(/[?&]page=2/);
		await expect(app.rangeLabel()).toHaveText(/^\s*(?!1–)\d+–/);
		await scrollDown(page);
		await use(page, app.nav().getByRole('link', { name }), 'click');
		await expect(page).toHaveURL((url) => url.pathname + url.search === path);
		await expect.poll(() => scrollY(page), 'after the link').toBe(0);
	});
}

test('AC2 another link after a click on the page already open still goes to the top', async ({ page, app }) => {
	await app.open('admin', '/alerts');
	await expect(app.rangeLabel()).toBeVisible();
	const y = await scrollDown(page);
	await use(page, app.nav().getByRole('link', { name: 'Alerts' }), 'click');
	await expectScrollKept(page, y);
	await use(page, app.nav().getByRole('link', { name: 'Customers', exact: true }), 'click');
	await expect(page).toHaveURL(/\/customers$/);
	await expect.poll(() => scrollY(page), 'after the other link').toBe(0);
});
