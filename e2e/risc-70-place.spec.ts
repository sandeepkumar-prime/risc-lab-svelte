// RISC-70, added after Verify: two parts of AC3 that no test noticed when they broke. After a button opens another
// page, (1) a notification leaves the place in the top bar, so the next Tab is the control after the bell, and
// (2) nothing holds focus: the old app leaves it on the page itself, never on a leftover element.
// Runs in the main config's desktop project; passes against the old app too (BASE_URL).
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

/** What holds focus once the next page has settled: 'body' when nothing does. */
async function focusAfterOpening(page: Page): Promise<string> {
	// The place is put back once the navigation has finished; nothing on the page shows that moment.
	await page.waitForTimeout(400);
	return page.evaluate(() => {
		const e = document.activeElement;
		return !e || e === document.body ? 'body' : `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 40)}"`;
	});
}

for (const [kind, title, url] of [
	['an alert', /Critical alert/, /\/alerts\/AL-\d{5}$/],
	['a case', /Case awaiting review/, /\/cases\/CS-\d{5}$/]
] as const) {
	for (const by of ['click', 'Enter'] as const) {
		test(`AC3 a notification that opens ${kind} (${by}): nothing holds focus, and the next Tab is the account menu`, async ({ page, app }) => {
			await app.open('analyst', '/customers');
			await expect(app.rangeLabel()).toBeVisible();
			await page.getByRole('button', { name: 'Notifications' }).click();
			const item = page.getByRole('button', { name: title }).first();
			if (by === 'click') await item.click();
			else {
				await item.focus();
				await page.keyboard.press('Enter');
			}
			await expect(page).toHaveURL(url);
			expect(await focusAfterOpening(page), 'what holds focus on the new page').toBe('body');
			await page.keyboard.press('Tab');
			await expect(page.getByRole('button', { name: 'Account menu' })).toBeFocused();
		});
	}
}

test('AC3 confirming Escalate on an alert: nothing holds focus on the new page', async ({ page, app }) => {
	await app.open('analyst', '/alerts/AL-00051');
	await page.getByRole('button', { name: 'Escalate to case' }).click();
	const modal = app.dialog('Escalate to investigation');
	await modal.getByLabel('Case title *').fill('Cash deposits above threshold – James Rossi');
	await modal.getByRole('button', { name: 'Escalate', exact: true }).click();
	await expect(page).toHaveURL(/\/cases\/CS-\d{5}$/);
	expect(await focusAfterOpening(page), 'what holds focus on the new page').toBe('body');
});

test('AC3 Draft SAR on a case: nothing holds focus on the new page', async ({ page, app }) => {
	await app.open('investigator', '/cases/CS-02051');
	await page.getByRole('button', { name: 'Draft SAR' }).click();
	await expect(page).toHaveURL(/\/sar\/SAR-\d{5}$/);
	expect(await focusAfterOpening(page), 'what holds focus on the new page').toBe('body');
});

test('AC3 a row of the SAR list: nothing holds focus on the new page', async ({ page, app }) => {
	await app.open('investigator', '/sar');
	await app.rows().nth(2).locator('td').nth(2).click();
	await expect(page).toHaveURL(/\/sar\/SAR-\d{5}$/);
	expect(await focusAfterOpening(page), 'what holds focus on the new page').toBe('body');
});

test('AC3 Open case on a customer: nothing holds focus on the new page', async ({ page, app }) => {
	await app.open('investigator', '/customers/C10063');
	await page.getByRole('button', { name: 'Open case' }).click();
	await expect(page).toHaveURL(/\/cases\/new\?customerId=C10063$/);
	expect(await focusAfterOpening(page), 'what holds focus on the new page').toBe('body');
});
