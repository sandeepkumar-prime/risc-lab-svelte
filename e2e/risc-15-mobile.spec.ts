// RISC-15 acceptance tests, mobile (Pixel 7): what AC2 says of the phone layout that the reference's
// own mobile spec (e2e/ref-mobile.spec.ts, byte-identical) does not check. The reference closes the
// open menu on navigation and on a tap on the scrim (shell.component.html, .sidebar-scrim).
import { expect, test } from './support/fixtures';

test.describe('RISC-15 phone menu', () => {
	test('AC2 on a phone the open menu closes when the scrim beside it is tapped', async ({ page, app }) => {
		await app.login('analyst');
		const alertsLink = app.nav().getByRole('link', { name: 'Alerts', exact: true });
		await page.getByRole('button', { name: 'Open menu' }).click();
		await expect(alertsLink).toBeInViewport();
		const viewport = page.viewportSize();
		expect(viewport).not.toBeNull();
		await page.mouse.click((viewport?.width ?? 0) - 8, (viewport?.height ?? 0) / 2);
		await expect(alertsLink).not.toBeInViewport();
		await expect(page).toHaveURL(/\/dashboard/);
	});
});
