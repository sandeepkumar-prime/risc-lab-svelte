// RISC-11 AC7, first half: the reference's "initial" bundle budget (angular.json: error above 1.5 MB).
// Every visit starts at the sign-in page, so the initial bundle here is the JavaScript and CSS the
// built app loads for a first visit to /login, counted as decoded bytes, as Angular counted them.
// The second half (no component's styles above 4 kB) is tests/build/RISC-11-AC7-component-styles.test.mjs.
import { expect, test } from '@playwright/test';

const BUDGET_BYTES = 1.5 * 1024 * 1024; // Angular's "mb" is 1024 kB

test('AC7 a first visit to /login loads under 1.5 MB of JavaScript and CSS', async ({ page }) => {
	const sizes = new Map<string, number>();
	const pending: Promise<void>[] = [];
	page.on('response', (response) => {
		const url = new URL(response.url());
		if (!/\.(m?js|css)$/.test(url.pathname)) return;
		pending.push(
			response
				.body()
				.then((b) => void sizes.set(url.href, b.length))
				.catch(() => undefined)
		);
	});

	await page.goto('/login', { waitUntil: 'networkidle' });
	await expect(page.getByRole('heading', { level: 2, name: 'Sign in' })).toBeVisible();
	await Promise.all(pending);

	const total = [...sizes.values()].reduce((sum, n) => sum + n, 0);
	expect(sizes.size, 'JavaScript and CSS files were loaded').toBeGreaterThan(0);
	expect(total, `${sizes.size} files, ${total} bytes`).toBeLessThan(BUDGET_BYTES);
});
