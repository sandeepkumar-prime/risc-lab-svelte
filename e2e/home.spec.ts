import { expect, test } from '@playwright/test';

const expectedOrigin = (process.env['BASE_URL'] ?? 'http://localhost:4317').replace(/\/$/, '');

test('AC5 home page loads with the title and heading RiskGuard', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle(/RiskGuard/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('RiskGuard');
});

test('AC5 desktop runs at 1440x900, en-US, UTC, on port 4317 or BASE_URL', async ({ page }, testInfo) => {
	await page.goto('/');

	expect(testInfo.project.name).toBe('desktop');
	expect(page.viewportSize()).toEqual({ width: 1440, height: 900 });
	expect(await page.evaluate(() => navigator.language)).toBe('en-US');
	expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe('UTC');
	expect(page.url().startsWith(expectedOrigin)).toBe(true);
});
