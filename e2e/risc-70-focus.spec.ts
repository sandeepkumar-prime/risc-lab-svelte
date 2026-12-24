// RISC-70 acceptance tests: keyboard focus after a link or a button opens another page in the signed-in app.
// The old app (risc-lab cba2465) never moved focus on navigation and always went to the top (Angular router,
// scrollPositionRestoration 'top'); measured side by side in docs/cards/RISC-70-sbs. These tests pass against the old
// build (BASE_URL pointed at it, docs/cards/RISC-70.md, Test design) and state the person's criteria AC1 to AC3.
// Runs in the main config's desktop project; the phone test sets a phone's screen itself.
import { devices, type Locator, type Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

const main = (page: Page) => page.locator('main');

/** Where focus is, described for a failure message. */
function describe(page: Page): Promise<string> {
	return page.evaluate(() => {
		const e = document.activeElement;
		if (!e || e === document.body) return 'body';
		const label = e.getAttribute('aria-label');
		return `${e.tagName.toLowerCase()}${label ? `[${label}]` : ''} "${(e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`;
	});
}

/**
 * Presses Tab and checks that focus goes on from where the person was, not from the top of the page: the element it
 * lands on is not in the sidebar and, when `after` is given, comes after that element in the page.
 */
async function expectTabGoesOnFrom(page: Page, after?: Locator): Promise<void> {
	await page.keyboard.press('Tab');
	const where = await describe(page);
	const inSidebar = await page.evaluate(() => !!document.activeElement?.closest('nav[aria-label="Main"]'));
	expect(inSidebar, `the next Tab must not start again from the top of the page (it landed on ${where})`).toBe(false);
	expect(where, 'the next Tab lands on a control').not.toBe('body');
	if (after) {
		const follows = await after.evaluate(
			(a) => !!document.activeElement && !!(a.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING)
		);
		expect(follows, `the next Tab goes on after the control the person used (it landed on ${where})`).toBe(true);
	}
}

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Scrolls the window down and checks that it did, so that a later "back at the top" means something. */
async function scrollDown(page: Page): Promise<void> {
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	expect(await scrollY(page), 'the page can scroll').toBeGreaterThan(0);
}

/** Focuses a control without scrolling to it, as a keyboard user who tabbed there would have it, and presses Enter. */
async function enterOn(page: Page, control: Locator): Promise<void> {
	await control.evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
	await expect(control).toBeFocused();
	await page.keyboard.press('Enter');
}

// Sidebar links that open a page with no field of its own taking focus (Screening's search field takes it, in both apps).
const SIDEBAR = ['Dashboard', 'Alerts', 'Transactions', 'Cases', 'Customers', 'SAR filings', 'Detection rules'];

test.describe('RISC-70 focus after a link opens another page', () => {
	test('AC1 a click on a sidebar link leaves focus on the link, and Tab goes on to the next link', async ({ page, app }) => {
		await app.open('admin', '/dashboard');
		const links = app.nav().getByRole('link');
		for (const name of SIDEBAR) {
			const link = app.nav().getByRole('link', { name, exact: true });
			const href = (await link.getAttribute('href'))!;
			await link.click();
			await expect(page).toHaveURL(new RegExp(`${href}$`));
			await expect(link, `after clicking ${name}`).toBeFocused();
			const all = await links.allTextContents();
			const next = all[all.findIndex((t) => t.trim() === name) + 1]!.trim();
			await page.keyboard.press('Tab');
			await expect(app.nav().getByRole('link', { name: next, exact: true }), `Tab after clicking ${name}`).toBeFocused();
		}
	});

	test('AC1 Enter on a sidebar link leaves focus on the link, and Tab goes on to the next link', async ({ page, app }) => {
		await app.open('admin', '/dashboard');
		await expect(app.nav().getByRole('link', { name: 'Administration' })).toBeVisible();
		const all = (await app.nav().getByRole('link').allTextContents()).map((t) => t.trim());
		for (const name of [...SIDEBAR].reverse()) {
			const link = app.nav().getByRole('link', { name, exact: true });
			const href = (await link.getAttribute('href'))!;
			await link.focus();
			await page.keyboard.press('Enter');
			await expect(page).toHaveURL(new RegExp(`${href}$`));
			await expect(link, `after Enter on ${name}`).toBeFocused();
			await page.keyboard.press('Tab');
			const next = all[all.indexOf(name) + 1]!;
			await expect(app.nav().getByRole('link', { name: next, exact: true }), `Tab after Enter on ${name}`).toBeFocused();
		}
	});

	for (const [area, tabs] of [
		['/screening/history', ['Watchlists', 'Screening history']],
		['/admin', ['Audit trail', 'System & mock API', 'Users & roles']]
	] as const) {
		test(`AC1 a click, or Enter, on a section tab of ${area} leaves focus on the tab, and Tab goes on into the page`, async ({ page, app }) => {
			await app.open('admin', area);
			for (const name of tabs) {
				const tab = page.getByRole('link', { name, exact: true });
				const href = (await tab.getAttribute('href'))!;
				await tab.click();
				await expect(page).toHaveURL(new RegExp(`${href}$`));
				await expect(tab, `after clicking ${name}`).toBeFocused();
				await expectTabGoesOnFrom(page, tab);
				await enterOn(page, tab);
				await expect(tab, `after Enter on ${name}`).toBeFocused();
			}
		});
	}

	test('AC1 after a link in the account menu, Tab goes on from the account menu, not from the top', async ({ page, app }) => {
		await app.open('admin', '/dashboard');
		const menu = page.getByRole('button', { name: 'Account menu' });
		for (const [name, url] of [
			['My open alerts', /\/alerts\?/],
			['My active cases', /\/cases\?/]
		] as const) {
			await menu.click();
			await page.getByRole('link', { name }).click();
			await expect(page).toHaveURL(url);
			await expectTabGoesOnFrom(page, menu);
		}
	});

	test('AC1 after a global search result, Tab goes on from the search box, not from the top', async ({ page, app }) => {
		await app.open('admin', '/dashboard');
		const search = page.getByLabel('Global search');
		await search.fill('C10051');
		await page.locator('.dropdown--search a').first().click();
		await expect(page).toHaveURL(/\/customers\/C10051$/);
		await expectTabGoesOnFrom(page, search);
	});

	test('AC1 after a link in the page, Tab goes on inside the page, not from the top', async ({ page, app }) => {
		await app.open('admin', '/dashboard');
		const link = main(page).locator('a[href^="/alerts?"]').first();
		await link.click();
		await expect(page).toHaveURL(/\/alerts\?/);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});

	test.describe('on a phone', () => {
		const { defaultBrowserType: _browser, ...pixel } = devices['Pixel 7'];
		test.use(pixel);

		test('AC1 a sidebar link chosen from the menu leaves focus on the link, and the menu closes', async ({ page, app }) => {
			await app.open('admin', '/dashboard');
			for (const name of ['Alerts', 'Cases']) {
				await page.getByRole('button', { name: 'Open menu' }).click();
				const link = app.nav().getByRole('link', { name, exact: true });
				await link.click();
				await expect(page).toHaveURL(new RegExp(`/${name.toLowerCase()}$`));
				await expect(link, `after choosing ${name}`).toBeFocused();
				await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
			}
		});
	});
});

test.describe('RISC-70 the window still goes to the top', () => {
	test.use({ viewport: { width: 1440, height: 400 } });

	test('AC2 a click on a sidebar link from a scrolled page opens the next page at the top', async ({ page, app }) => {
		await app.open('admin', '/alerts');
		await expect(app.rangeLabel()).toBeVisible();
		await scrollDown(page);
		await app.nav().getByRole('link', { name: 'Cases', exact: true }).click();
		await expect(page).toHaveURL(/\/cases$/);
		await expect(app.rangeLabel()).toBeVisible();
		await expect.poll(() => scrollY(page)).toBe(0);
	});

	test('AC2 Enter on a sidebar link from a scrolled page opens the next page at the top', async ({ page, app }) => {
		await app.open('admin', '/cases');
		await expect(app.rangeLabel()).toBeVisible();
		await scrollDown(page);
		await enterOn(page, app.nav().getByRole('link', { name: 'Alerts', exact: true }));
		await expect(page).toHaveURL(/\/alerts$/);
		await expect(app.rangeLabel()).toBeVisible();
		await expect.poll(() => scrollY(page)).toBe(0);
	});

	test('AC2 a section tab from a scrolled page opens the next page at the top', async ({ page, app }) => {
		await app.open('admin', '/admin/audit');
		await expect(app.rangeLabel()).toBeVisible();
		await scrollDown(page);
		await enterOn(page, page.getByRole('link', { name: 'Users & roles', exact: true }));
		await expect(page).toHaveURL(/\/admin$/);
		await expect.poll(() => scrollY(page)).toBe(0);
	});
});

test.describe('RISC-70 buttons that open another page', () => {
	// A short window, so that each button is pressed from a scrolled page and AC2's "back at the top" means something.
	test.use({ viewport: { width: 1440, height: 400 } });

	test('AC3 a notification opens its page at the top, and Tab goes on from the notifications', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		await expect(app.rangeLabel()).toBeVisible();
		await scrollDown(page);
		const bell = page.getByRole('button', { name: 'Notifications' });
		await bell.click();
		await page.getByRole('button', { name: /Case awaiting review/ }).first().click();
		await expect(page).toHaveURL(/\/cases\/CS-\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, bell);
	});

	test('AC3 confirming Escalate on an alert opens the case at the top, and Tab goes on from where the person was', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading(/AL-00051/)).toBeVisible();
		await expect(page.getByRole('button', { name: 'Escalate to case' })).toBeVisible();
		await scrollDown(page);
		await enterOn(page, page.getByRole('button', { name: 'Escalate to case' }));
		const modal = app.dialog('Escalate to investigation');
		await modal.getByLabel('Case title *').fill('Cash deposits above threshold – James Rossi');
		await enterOn(page, modal.getByRole('button', { name: 'Escalate', exact: true }));
		await expect(page).toHaveURL(/\/cases\/CS-\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page);
	});

	test('AC3 Draft SAR on a case opens the draft at the top, and Tab goes on inside the page', async ({ page, app }) => {
		await app.open('investigator', '/cases/CS-02051');
		await expect(app.heading('CS-02051')).toBeVisible();
		await scrollDown(page);
		await enterOn(page, page.getByRole('button', { name: 'Draft SAR' }));
		await expect(page).toHaveURL(/\/sar\/SAR-\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});

	test('AC3 a row of the SAR list opens the filing at the top, and Tab goes on inside the page', async ({ page, app }) => {
		await app.open('investigator', '/sar');
		await expect(app.rangeLabel()).toBeVisible();
		const row = app.rows().nth(8);
		await row.scrollIntoViewIfNeeded();
		expect(await scrollY(page), 'the page can scroll').toBeGreaterThan(0);
		await row.locator('td').nth(2).click();
		await expect(page).toHaveURL(/\/sar\/SAR-\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});

	test('AC3 Open case on a customer opens the new-case form at the top, and Tab goes on inside the page', async ({ page, app }) => {
		await app.open('investigator', '/customers/C10063');
		await expect(app.heading(/James Rossi/)).toBeVisible();
		await scrollDown(page);
		await enterOn(page, page.getByRole('button', { name: 'Open case' }));
		await expect(page).toHaveURL(/\/cases\/new\?customerId=C10063$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});

	test('AC3 Create case opens the new case at the top, and Tab goes on inside the page', async ({ page, app }) => {
		await app.open('investigator', '/cases/new');
		await page.getByPlaceholder('Search by name or customer ID…').fill('C10063');
		await page.getByRole('button', { name: /James Rossi/ }).click();
		await page.getByLabel('Title *').fill('Repeated large cash deposits');
		await page.getByLabel('Summary of concern *').fill('Customer deposited cash above reporting thresholds on several occasions.');
		await scrollDown(page);
		await enterOn(page, page.getByRole('button', { name: 'Create case' }));
		await expect(page).toHaveURL(/\/cases\/CS-\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});

	test('AC3 View customer profile after onboarding opens the profile at the top, and Tab goes on inside the page', async ({ page, app }) => {
		await app.open('analyst', '/customers/onboard');
		await page.getByLabel('Full legal name *').fill('Hannah Whitcombe');
		await page.getByLabel('Date of birth *').fill('1986-04-12');
		await page.getByLabel('Country of residence *').selectOption('US');
		await page.getByLabel('Email *').fill('hannah.whitcombe@example.org');
		await page.getByLabel('Phone *').fill('+1 415 555 0100');
		await page.getByLabel('Residential address *').fill('500 Market Street, San Francisco, CA');
		await page.getByRole('button', { name: 'Continue' }).click();
		await page.getByLabel('Employer industry *').selectOption('Software');
		await page.getByLabel('Occupation *').selectOption('Software Engineer');
		await page.getByRole('button', { name: 'Continue' }).click();
		await page.getByRole('checkbox', { name: 'Passport or national ID' }).check();
		await page.getByRole('checkbox', { name: 'Proof of address (≤ 3 months)' }).check();
		await page.getByRole('checkbox', { name: /Customer consents to screening/ }).check();
		await page.getByRole('button', { name: 'Continue' }).click();
		await page.getByRole('button', { name: 'Screen & onboard' }).click();
		await expect(page.getByRole('heading', { name: 'Customer onboarded' })).toBeVisible();
		await scrollDown(page);
		await enterOn(page, page.getByRole('button', { name: /View customer profile/ }));
		await expect(page).toHaveURL(/\/customers\/C\d{5}$/);
		await expect.poll(() => scrollY(page)).toBe(0);
		await expectTabGoesOnFrom(page, page.getByRole('button', { name: 'Account menu' }));
	});
});
