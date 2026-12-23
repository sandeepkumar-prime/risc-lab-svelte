// RISC-69: every navigation ends at the top of the page, as the old app's router did (scrollPositionRestoration 'top',
// risc-lab cba2465, src/app/app-routing.module.ts), and the focus stays where the page put it. Runs in the main
// config's desktop project. Controls are used by script, so that Playwright's own scrolling into view cannot bring the
// window to the top on its own; each test checks that the page can still scroll, so a top reached only because the page
// grew too short does not count.
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

type Persona = 'analyst' | 'admin';

const top = (page: Page) => page.evaluate(() => window.scrollY);

async function toFoot(page: Page): Promise<void> {
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	expect(await top(page), 'the page can scroll').toBeGreaterThan(0);
}

async function expectAtTopOfAScrollablePage(page: Page, what: string): Promise<void> {
	await expect.poll(() => top(page), what).toBe(0);
	const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
	expect(room, 'the page is still tall enough to scroll').toBeGreaterThan(0);
}

/** Focus without scrolling, then press: the control is used where it stands. */
async function press(page: Page, selector: string): Promise<void> {
	await page.locator(selector).first().evaluate((el: HTMLElement) => {
		el.focus({ preventScroll: true });
		el.click();
	});
}

async function choose(page: Page, selector: string, value: string): Promise<void> {
	await page.locator(selector).first().evaluate((el: HTMLSelectElement, v: string) => {
		el.focus({ preventScroll: true });
		el.value = v;
		el.dispatchEvent(new Event('input', { bubbles: true }));
		el.dispatchEvent(new Event('change', { bubbles: true }));
	}, value);
}

async function expectFocusOn(page: Page, selector: string): Promise<void> {
	await expect(page.locator(selector).first()).toBeFocused();
}

const NEXT = 'button[aria-label="Next page"]';
// The range of any page after the first (the lists open at 20 or 25 rows).
const SECOND_PAGE = /^\s*(?!1–)\d+–/;
const SIZE = 'select[aria-label="Rows per page"]';

interface ListPage {
	path: string;
	persona: Persona;
	filter: { selector: string; value: string };
	sort: string;
}

// The four list pages whose Next page, filter, sort and page size kept the scroll before RISC-69.
const lists: ListPage[] = [
	{ path: '/customers', persona: 'analyst', filter: { selector: 'select[aria-label="KYC status"]', value: 'verified' }, sort: 'Customer' },
	{ path: '/alerts', persona: 'analyst', filter: { selector: 'select[aria-label="Status"]', value: 'all' }, sort: 'Customer' },
	// All statuses: the open cases alone fill only 25 rows, and Next page is disabled on the last page.
	{ path: '/cases?status=all', persona: 'analyst', filter: { selector: 'select[aria-label="Status"]', value: 'active' }, sort: 'Subject' },
	{ path: '/transactions', persona: 'analyst', filter: { selector: 'select[aria-label="Direction"]', value: 'out' }, sort: 'Customer' }
];

const sortButton = (name: string) => `th button.sort-header:has-text("${name}")`;

// A window short enough that every list, even 10 rows or a skeleton, can scroll.
const SHORT = { width: 1440, height: 400 };

test.describe('RISC-69 scroll to the top on every navigation', () => {
	for (const list of lists) {
		test.describe(list.path, () => {
			test.beforeEach(async ({ page, app }) => {
				await page.setViewportSize(SHORT);
				await app.open(list.persona, list.path);
				await expect(app.rows().first()).toBeVisible();
				await expect(app.rangeLabel()).toBeVisible();
			});

			test(`AC1 Next page from the foot of ${list.path} ends at the top, focus kept on Next page`, async ({ page, app }) => {
				await toFoot(page);
				await press(page, NEXT);
				await expect(page).toHaveURL(/[?&]page=2/);
				await expect(app.rangeLabel()).toHaveText(SECOND_PAGE);
				await expectFocusOn(page, NEXT);
				await expectAtTopOfAScrollablePage(page, 'after Next page');
			});

			test(`AC1 Previous page from the foot of ${list.path} ends at the top`, async ({ page, app }) => {
				await press(page, NEXT);
				await expect(app.rangeLabel()).toHaveText(SECOND_PAGE);
				await toFoot(page);
				await press(page, 'button[aria-label="Previous page"]');
				// No focus check: Previous page is disabled on the first page, in the old app as in the new.
				await expect(app.rangeLabel()).toHaveText(/^\s*1–/);
				await expectAtTopOfAScrollablePage(page, 'after Previous page');
			});

			test(`AC1 a filter changed low on ${list.path} ends at the top, focus kept on the filter`, async ({ page }) => {
				const before = page.url();
				await toFoot(page);
				await choose(page, list.filter.selector, list.filter.value);
				await expect(page).not.toHaveURL(before);
				await expectFocusOn(page, list.filter.selector);
				await expectAtTopOfAScrollablePage(page, 'after a filter');
			});

			test(`AC1 a sort changed low on ${list.path} ends at the top, focus kept on the column`, async ({ page }) => {
				const before = page.url();
				await toFoot(page);
				await press(page, sortButton(list.sort));
				await expect(page).not.toHaveURL(before);
				await expectFocusOn(page, sortButton(list.sort));
				await expectAtTopOfAScrollablePage(page, 'after a sort');
			});

			test(`AC1 a page size changed at the foot of ${list.path} ends at the top, focus kept on the size`, async ({ page, app }) => {
				await toFoot(page);
				await choose(page, SIZE, '50');
				await expect(page).toHaveURL(/pageSize=50/);
				await expect(app.rangeLabel()).toHaveText(/^\s*1–50 of/);
				await expectFocusOn(page, SIZE);
				await expectAtTopOfAScrollablePage(page, 'after a page size');
			});
		});
	}

	// Lists whose page is kept in the address: Back to the earlier page of the list.
	const backWithin: { path: string; persona: Persona }[] = [
		...lists.map(({ path, persona }) => ({ path, persona })),
		{ path: '/screening/history', persona: 'analyst' },
		{ path: '/admin/audit', persona: 'admin' }
	];

	for (const { path, persona } of backWithin) {
		test(`AC2 Back to the earlier page of ${path} ends at the top`, async ({ page, app }) => {
			await page.setViewportSize(SHORT);
			await app.open(persona, path);
			await expect(app.rangeLabel()).toHaveText(/^\s*1–/);
			await press(page, NEXT);
			await expect(app.rangeLabel()).toHaveText(SECOND_PAGE);
			await toFoot(page);
			await page.goBack();
			await expect(app.rangeLabel()).toHaveText(/^\s*1–/);
			await expectAtTopOfAScrollablePage(page, 'after Back');
		});
	}

	// Every list, watchlists included (its paging is not in the address): Back from another page.
	const backFrom: { path: string; persona: Persona }[] = [...backWithin, { path: '/screening/watchlists', persona: 'analyst' }];

	for (const { path, persona } of backFrom) {
		test(`AC2 Back to ${path} from another page ends at the top`, async ({ page, app }) => {
			await page.setViewportSize(SHORT);
			await app.open(persona, path);
			await expect(app.rows().first()).toBeVisible();
			await toFoot(page);
			// A click by script: Playwright's own click could scroll the page first.
			await app.nav().getByRole('link', { name: 'Dashboard' }).evaluate((link: HTMLElement) => link.click());
			await expect(page).toHaveURL(/\/dashboard$/);
			await page.goBack();
			await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === path);
			await expect(app.rows().first()).toBeVisible();
			await expectAtTopOfAScrollablePage(page, 'after Back');
		});
	}
});

// Back to a list from a page opened by a link reached from one of its rows, the link at the foot of the page. A link
// whose click handler stops the event (transactions' customer link, a link inside a dialog) loads the next page as a new
// document, and Back then loads the list again: SvelteKit puts back the scroll it kept, after the navigation. The
// window must end at the top and stay there, so the check waits past that restore.
interface RowLink {
	path: string;
	persona: Persona;
	link: string;
	/** For a list whose rows open a dialog: the row is clicked first, and the link is in the dialog. */
	inDialog?: boolean;
}

const rowLinks: RowLink[] = [
	{ path: '/customers', persona: 'analyst', link: 'main table tbody a[href^="/customers/C"]' },
	{ path: '/alerts', persona: 'analyst', link: 'main table tbody a[href^="/alerts/AL"]' },
	{ path: '/cases?status=all', persona: 'analyst', link: 'main table tbody a[href^="/cases/CS"]' },
	{ path: '/transactions', persona: 'analyst', link: 'main table tbody a[href^="/customers/C"]' },
	{ path: '/screening/history', persona: 'analyst', link: '[role="dialog"] a:has-text("Re-screen")', inDialog: true },
	{ path: '/screening/watchlists', persona: 'analyst', link: 'main table tbody a:has-text("Test")' },
	{ path: '/admin/audit', persona: 'admin', link: 'main table tbody a[href^="/"]' }
];

/** The window is at the top now and is still there a while later, after any restore SvelteKit does. */
async function expectToStayAtTop(page: Page, what: string): Promise<void> {
	await expectAtTopOfAScrollablePage(page, what);
	await page.waitForTimeout(1500);
	expect(await top(page), `${what}, and stays there`).toBe(0);
}

for (const size of [{ width: 1440, height: 400 }, { width: 1440, height: 700 }]) {
	test.describe(`RISC-69 Back from a row's link, ${size.width}x${size.height}`, () => {
		for (const { path, persona, link, inDialog } of rowLinks) {
			test(`AC2 Back to ${path} from a page opened from a row's link ends at the top (${size.height} px)`, async ({ page, app }) => {
				await page.setViewportSize(size);
				await app.open(persona, path);
				await expect(app.rows().first()).toBeVisible();
				await toFoot(page);
				// Clicks by script: Playwright's own click could scroll the page first.
				if (inDialog) await app.rows().last().evaluate((row: HTMLElement) => row.click());
				const target = page.locator(link).last();
				await expect(target).toBeAttached();
				await target.evaluate((a: HTMLElement) => a.click());
				await expect(page).not.toHaveURL((url) => `${url.pathname}${url.search}` === path);
				await page.goBack();
				await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === path);
				await expect(app.rows().first()).toBeVisible();
				await expectToStayAtTop(page, 'after Back');
			});
		}
	});
}
