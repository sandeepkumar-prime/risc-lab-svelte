// RISC-15, added in Build after the blind review: AC4 says every route matches the reference, so an
// address below a feature area answers only where the reference's feature module has a child route
// (risc-lab cba2465, src/app/features/*/*.module.ts); any other address falls to the not-found page,
// as the reference's '**' route does. Read with docs/cards/RISC-15.md, Build (after review).
import { expect, test } from './support/fixtures';

test.describe('RISC-15 routes below each feature area', () => {
	test('AC4 an address below a feature area that the reference has no route for shows the not-found page', async ({ page, app }) => {
		await app.login('admin');
		for (const path of [
			'/dashboard/x',
			'/transactions/anything',
			'/alerts/AL-00051/x',
			'/cases/CS-02051/x',
			'/customers/C10001/x',
			'/screening/foo',
			'/sar/SAR-00501/x',
			'/rules/R001/x',
			'/admin/foo'
		]) {
			await page.goto(path);
			await expect(page.getByText('Page not found'), path).toBeVisible();
			await expect(page, path).toHaveTitle('Not found · RiskGuard');
		}
	});

	test("AC4 the reference's child routes open inside the shell with the reference's titles", async ({ page, app }) => {
		await app.login('admin');
		const titles: [string, string][] = [
			['/alerts/AL-00051', 'Alerts · RiskGuard'],
			['/cases/new', 'New case · RiskGuard'],
			['/cases/CS-02051', 'Cases · RiskGuard'],
			['/customers/onboard', 'Onboard customer · RiskGuard'],
			['/customers/C10001', 'Customers · RiskGuard'],
			['/screening/history', 'Screening history · RiskGuard'],
			['/screening/watchlists', 'Watchlists · RiskGuard'],
			['/sar/SAR-00501', 'SAR'],
			['/rules/R001', 'Rule'],
			['/admin/audit', 'Audit trail · RiskGuard'],
			['/admin/system', 'System · RiskGuard']
		];
		for (const [path, title] of titles) {
			await page.goto(path);
			await expect(page.getByRole('button', { name: 'Account menu' }), path).toBeVisible();
			await expect(page, path).toHaveTitle(title);
			await expect(page.getByText('Page not found'), path).toHaveCount(0);
		}
	});

	test('AC4 an analyst deep-linking to /cases/new is sent to the dashboard with an explanation', async ({ page, app }) => {
		await app.open('analyst', '/cases/new');
		await expect(page).toHaveURL(/\/dashboard/);
		await expect(app.toast('Access restricted')).toBeVisible();
	});

	test('AC4 an investigator deep-linking to /cases/new stays there', async ({ page, app }) => {
		await app.open('investigator', '/cases/new');
		await expect(page).toHaveURL(/\/cases\/new$/);
		await expect(app.toast('Access restricted')).toHaveCount(0);
	});
});
