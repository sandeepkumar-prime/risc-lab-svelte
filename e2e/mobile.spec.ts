import { devices, expect, test } from '@playwright/test';

test('AC5 home page loads on mobile (Pixel 7), en-US, UTC', async ({ page }, testInfo) => {
	await page.goto('/');

	expect(testInfo.project.name).toBe('mobile');
	expect(page.viewportSize()).toEqual(devices['Pixel 7'].viewport);
	expect(await page.evaluate(() => navigator.maxTouchPoints > 0)).toBe(true);
	expect(await page.evaluate(() => navigator.language)).toBe('en-US');
	expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe('UTC');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('RiskGuard');
});
