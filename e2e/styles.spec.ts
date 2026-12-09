// RISC-14 AC2: the root layout loads the old global stylesheet once for every page, on desktop and mobile,
// with the light and dark themes, and the saved theme applied before the page first paints.
import { expect, test, type Page } from '@playwright/test';

const LIGHT = { background: 'rgb(244, 246, 251)', color: 'rgb(15, 23, 42)', fontSize: '14px' };
const DARK = { background: 'rgb(10, 15, 30)', color: 'rgb(230, 235, 245)', fontSize: '14px' };

async function bodyStyle(page: Page) {
	return page.evaluate(() => {
		const s = getComputedStyle(document.body);
		return { background: s.backgroundColor, color: s.color, fontSize: s.fontSize };
	});
}

test('AC2 the body has the old light theme', async ({ page }) => {
	await page.goto('/');
	await expect.poll(() => bodyStyle(page)).toEqual(LIGHT);
});

test('AC2 data-theme="dark" on the html element switches to the old dark theme', async ({ page }) => {
	await page.goto('/');
	await expect.poll(() => bodyStyle(page)).toEqual(LIGHT);
	await page.evaluate(() => {
		document.documentElement.dataset['theme'] = 'dark';
	});
	await expect.poll(() => bodyStyle(page)).toEqual(DARK);
});

test('AC2 the stylesheet is loaded once', async ({ page }) => {
	await page.goto('/');
	await expect.poll(() => bodyStyle(page)).toEqual(LIGHT);
	const roots = await page.evaluate(() => {
		let count = 0;
		for (const sheet of Array.from(document.styleSheets)) {
			for (const rule of Array.from(sheet.cssRules)) {
				if (rule instanceof CSSStyleRule && rule.selectorText === ':root' && rule.style.getPropertyValue('--bg').trim()) count++;
			}
		}
		return count;
	});
	expect(roots).toBe(1);
});

// "Before the first paint": the theme must be set by the page's own HTML, not by the app's scripts,
// so these two tests block every JavaScript file the app loads and look at the html element.
test('AC2 a saved dark theme is applied before the app starts', async ({ page }) => {
	await page.route('**/*.js', (route) => route.abort());
	await page.addInitScript(() => localStorage.setItem('riskguard.theme', 'dark'));
	await page.goto('/');
	expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
});

test('AC2 a saved dark theme shows the old dark theme', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('riskguard.theme', 'dark'));
	await page.goto('/');
	await expect.poll(() => bodyStyle(page)).toEqual(DARK);
});

test('AC2 with no saved theme the light theme is set before the app starts', async ({ page }) => {
	await page.route('**/*.js', (route) => route.abort());
	await page.goto('/');
	expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('light');
});
