// RISC-54 AC2: the old app's "details link to screening the counterparty" (e2e/transactions.spec.ts, risc-lab
// cba2465) passes up to the URL /screening?name=. Its steps are copied verbatim up to that line; its last line (the
// Screening page's "Results for" heading) is outside the agreed inputs (RISC-Q109 item 2), because /screening is not
// built yet. One check is added: the URL carries the first flagged row's counterparty and country, as the old
// [queryParams]="{ name: selected.counterparty, country: selected.counterpartyCountry }" did. Runs in the main
// config's desktop project (docs/cards/RISC-54.md, Plan, fresh-read finding 1).
import { expect, test } from './support/fixtures';

test.describe('RISC-54 transaction details', () => {
	// The old describe's beforeEach, verbatim: signed in as the analyst, on the explorer.
	test.beforeEach(async ({ app }) => {
		await app.open('analyst', '/transactions');
		await expect(app.heading('Transactions')).toBeVisible();
	});

	test('AC2 details link to screening the counterparty, up to the URL /screening?name=', async ({ page, app }) => {
		await page.goto('/transactions?flagged=true');
		await app.rows().first().click();
		const modal = app.dialog(/^Transaction T\d+/);
		await expect(modal).toContainText('Flagged by monitoring');
		const counterparty = (await modal.locator('dt', { hasText: /^Counterparty$/ }).locator('xpath=following-sibling::dd[1]').innerText()).trim();
		await modal.getByRole('link', { name: 'Screen counterparty' }).click();
		await expect(page).toHaveURL(/\/screening\?name=/);
		const url = new URL(page.url());
		expect(url.searchParams.get('name')).toBe(counterparty);
		expect(url.searchParams.get('country')).toMatch(/^[A-Z]{2}$/);
	});
});
