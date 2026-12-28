// RISC-70, added after the blind review: a page with unsaved edits holds the navigation and asks "Discard unsaved
// changes?". Once the person discards, the page opens and the place is lost exactly as in the old app (the person's
// answer to RISC-Q158): nothing holds focus and the Tab starting point is the end of the document, where the question
// was, so the first Tab leaves the page and the second lands on its first link. Runs in the main config's desktop
// project; passes against the old app too (BASE_URL).
import type { Page } from '@playwright/test';
import { type App, expect, test } from './support/fixtures';

const nothingFocused = (page: Page) => page.evaluate(() => document.activeElement === document.body);

test('AC2 a link from a scrolled form, then Discard, opens the next page at the top', async ({ page, app }) => {
	await page.setViewportSize({ width: 1440, height: 400 });
	await app.open('investigator', '/cases/new');
	await page.getByLabel('Title *').fill('Something worth keeping');
	await page.evaluate(() => window.scrollTo(0, 200));
	expect(await page.evaluate(() => window.scrollY), 'the form is scrolled').toBeGreaterThan(0);
	// Without the scroll into view that a mouse click would bring.
	await app.nav().getByRole('link', { name: 'Customers', exact: true }).evaluate((a: HTMLElement) => a.click());
	await app.confirmDialog('Discard unsaved changes?').getByRole('button', { name: 'Discard changes' }).click();
	await expect(page).toHaveURL(/\/customers$/);
	await expect(app.rangeLabel()).toBeVisible();
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

for (const by of ['click', 'Enter'] as const) {
	const discard = async (page: Page, app: App) => {
		const button = app.confirmDialog('Discard unsaved changes?').getByRole('button', { name: 'Discard changes' });
		if (by === 'click') return button.click();
		await button.focus();
		await page.keyboard.press('Enter');
	};

	/** The old app's place after Discard: past the end of the page. */
	const expectPlaceLost = async (page: Page, app: App) => {
		await expect(app.confirmDialog('Discard unsaved changes?')).toBeHidden();
		await expect.poll(() => nothingFocused(page), { message: 'nothing holds focus after Discard' }).toBe(true);
		// The place is set once the navigation has finished; nothing on the page shows that moment.
		await page.waitForTimeout(400);
		await page.keyboard.press('Tab');
		expect(await nothingFocused(page), 'the first Tab leaves the page').toBe(true);
		await page.keyboard.press('Tab');
		await expect(app.nav().getByRole('link', { name: 'Dashboard', exact: true })).toBeFocused();
	};

	test(`AC4 a sidebar link, then Discard (${by}): the place is lost as in the old app`, async ({ page, app }) => {
		await app.open('investigator', '/cases/new');
		await page.getByLabel('Title *').fill('Something worth keeping');
		await app.nav().getByRole('link', { name: 'Customers', exact: true }).click();
		await discard(page, app);
		await expect(page).toHaveURL(/\/customers$/);
		await expectPlaceLost(page, app);
	});

	test(`AC4 a link in the page, then Discard (${by}): the place is lost as in the old app`, async ({ page, app }) => {
		await app.open('investigator', '/cases/new');
		await page.getByLabel('Title *').fill('Something worth keeping');
		await page.locator('main').getByRole('link', { name: 'Cases', exact: true }).click();
		await discard(page, app);
		await expect(page).toHaveURL(/\/cases$/);
		await expectPlaceLost(page, app);
	});

	test(`AC4 a notification, then Discard (${by}): the place is lost as in the old app`, async ({ page, app }) => {
		await app.open('analyst', '/customers/onboard');
		await page.getByLabel('Full legal name *').fill('Hannah Whitcombe');
		await page.getByRole('button', { name: 'Notifications' }).click();
		await page.getByRole('button', { name: /Case awaiting review/ }).first().click();
		await discard(page, app);
		await expect(page).toHaveURL(/\/cases\/CS-\d{5}$/);
		await expectPlaceLost(page, app);
	});

	test(`AC4 Back, then Discard (${by}): the place is lost as in the old app`, async ({ page, app }) => {
		await app.open('investigator', '/cases');
		await page.getByRole('link', { name: 'New case' }).click();
		await page.getByLabel('Title *').fill('Something worth keeping');
		await page.goBack();
		await discard(page, app);
		await expect(page).toHaveURL(/\/cases$/);
		await expectPlaceLost(page, app);
	});
}
