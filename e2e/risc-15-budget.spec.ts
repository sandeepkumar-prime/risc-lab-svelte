// RISC-15 AC6, first half: the reference's "initial" bundle budget (angular.json: error above 1.5 MB)
// for a first signed-in visit: everything of JavaScript and CSS the built app loads from opening
// /login, through signing in, to the dashboard inside the shell, counted as decoded bytes. The second
// half (no component's own styles above 4 kB) is RISC-11's tests/build/RISC-11-AC7-component-styles.test.mjs,
// which measures every .svelte file under src/, this card's shell included.
import { expect, test } from './support/fixtures';

const BUDGET_BYTES = 1.5 * 1024 * 1024; // Angular's "mb" is 1024 kB

test('AC6 a first visit that signs in and opens /dashboard loads under 1.5 MB of JavaScript and CSS', async ({ page, app }) => {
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

	await app.login('admin');
	await expect(app.nav()).toBeVisible();
	await page.waitForLoadState('networkidle');
	await Promise.all(pending);

	const total = [...sizes.values()].reduce((sum, n) => sum + n, 0);
	expect(sizes.size, 'JavaScript and CSS files were loaded').toBeGreaterThan(0);
	expect(total, `${sizes.size} files, ${total} bytes`).toBeLessThan(BUDGET_BYTES);
});
