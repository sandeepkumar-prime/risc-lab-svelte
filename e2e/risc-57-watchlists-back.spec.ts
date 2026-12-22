// RISC-57 AC5, added after the second review: in the real router, Back to the watchlists page lands at its top, as in
// the old app (scrollPositionRestoration 'top', risc-lab cba2465, app-routing.module.ts). SvelteKit on its own puts
// back the scroll it remembers. Runs in the main config's desktop project; each test sets its own window size.
import { expect, test } from './support/fixtures';

// Windows short enough that the page can scroll while its skeleton still stands in for the list.
const windows = [
	{ name: 'a short desktop window', size: { width: 1440, height: 400 }, leave: /^Alerts/, to: /\/alerts$/ },
	{ name: 'a phone-sized window', size: { width: 412, height: 839 }, leave: /^Test$/, to: /\/screening\?/ }
];

test.describe('RISC-57 watchlists, scroll', () => {
	for (const { name, size, leave, to } of windows) {
		test(`AC5 Back from another page returns to the top of the watchlists, in ${name}`, async ({ page, app }) => {
			await page.setViewportSize(size);
			await app.open('analyst', '/screening/watchlists');
			await expect(app.rows()).toHaveCount(20);
			await page.evaluate(() => window.scrollTo(0, 600));
			expect(await page.evaluate(() => window.scrollY), 'the page can scroll').toBe(600);
			// A click by script: Playwright's own click could scroll the page first.
			await page.getByRole('link', { name: leave }).first().evaluate((link: HTMLElement) => link.click());
			await expect(page).toHaveURL(to);
			await expect(page.getByLabel('Search watchlist')).toHaveCount(0);
			await page.goBack();
			await expect(page).toHaveURL(/\/screening\/watchlists$/);
			// The list comes 200 ms after arrival, by when any restored scroll is in place.
			await expect(app.rows()).toHaveCount(20);
			await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
		});
	}
});
