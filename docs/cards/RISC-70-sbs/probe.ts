// RISC-70 Assess: where keyboard focus and the window's scroll are after each kind of navigation, old app against new.
// Each scenario writes one JSON line to out/<project>.jsonl; compare.mjs diffs the two files.
import { appendFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Page } from '@playwright/test';
import { test } from '../../../e2e/support/fixtures';

const OUT = join(__dirname, 'out');
mkdirSync(OUT, { recursive: true });

async function where(page: Page) {
	return page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		const d = (e: Element | null) =>
			!e
				? 'null'
				: e === document.body
					? 'body'
					: `${e.tagName.toLowerCase()}${e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : ''} "${(e.textContent ?? '').replace(/\s+/g, ' ').trim()}"${e.getAttribute('href') ? ` ${e.getAttribute('href')}` : ''}`;
		return { focus: d(el), url: location.pathname + location.search, scrollY: Math.round(window.scrollY) };
	});
}

async function afterTab(page: Page) {
	await page.keyboard.press('Tab');
	return (await where(page)).focus;
}

function record(project: string, name: string, data: unknown) {
	appendFileSync(join(OUT, `${project}.jsonl`), JSON.stringify({ name, ...(data as object) }) + '\n');
}

const settle = (page: Page) => page.waitForTimeout(400);

const SIDEBAR = ['Dashboard', 'Alerts', 'Cases', 'Customers', 'Transactions', 'Screening', 'SAR', 'Rules', 'Admin'];

test.describe.configure({ mode: 'serial' });

test.describe('focus after navigation', () => {
	test('sidebar links, mouse click', async ({ page, app }, info) => {
		await app.open('admin', '/dashboard');
		await settle(page);
		const links = app.nav().getByRole('link');
		const n = await links.count();
		for (let i = 0; i < n; i++) {
			const link = links.nth(i);
			const label = (await link.textContent())?.trim();
			await link.click();
			await settle(page);
			const w = await where(page);
			record(info.project.name, `sidebar click ${label}`, { ...w, nextTab: await afterTab(page) });
		}
	});

	test('sidebar links, keyboard Enter', async ({ page, app }, info) => {
		await app.open('admin', '/dashboard');
		await settle(page);
		const links = app.nav().getByRole('link');
		const n = await links.count();
		for (let i = n - 1; i >= 0; i--) {
			const link = links.nth(i);
			const label = (await link.textContent())?.trim();
			await link.focus();
			await page.keyboard.press('Enter');
			await settle(page);
			record(info.project.name, `sidebar Enter ${label}`, { ...(await where(page)), nextTab: await afterTab(page) });
		}
	});

	for (const [area, tabs] of [
		['/screening', ['Screening history', 'Watchlists', 'Screen a name']],
		['/admin', ['Audit trail', 'System & mock API', 'Users & roles']]
	] as const) {
		test(`section tabs ${area}`, async ({ page, app }, info) => {
			await app.open('admin', area);
			await settle(page);
			for (const t of tabs) {
				await page.getByRole('link', { name: t }).click();
				await settle(page);
				record(info.project.name, `tab click ${area} ${t}`, { ...(await where(page)), nextTab: await afterTab(page) });
				await page.getByRole('link', { name: t }).focus();
				await page.keyboard.press('Enter');
				await settle(page);
				record(info.project.name, `tab Enter again ${area} ${t}`, await where(page));
			}
		});
	}

	test('account menu links', async ({ page, app }, info) => {
		await app.open('admin', '/dashboard');
		await settle(page);
		for (const name of ['My open alerts', 'My active cases']) {
			await page.getByRole('button', { name: 'Account menu' }).click();
			await page.getByRole('link', { name }).click();
			await settle(page);
			record(info.project.name, `account menu ${name}`, { ...(await where(page)), nextTab: await afterTab(page) });
		}
	});

	test('global search result link', async ({ page, app }, info) => {
		await app.open('admin', '/dashboard');
		await settle(page);
		await page.getByLabel('Global search').fill('ALT');
		await page.waitForTimeout(800);
		await page.locator('.dropdown--search a').first().click();
		await settle(page);
		record(info.project.name, 'global search result', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('scroll after a sidebar click from a scrolled page, and Back', async ({ page, app }, info) => {
		await page.setViewportSize({ width: 1440, height: 500 });
		await app.open('admin', '/alerts');
		await settle(page);
		await page.evaluate(() => window.scrollTo(0, 300));
		const before = await where(page);
		await app.nav().getByRole('link', { name: 'Cases' }).evaluate((a: HTMLElement) => a.click());
		await settle(page);
		record(info.project.name, 'scrolled alerts, click Cases', { before: before.scrollY, ...(await where(page)) });
		await page.goBack();
		await settle(page);
		record(info.project.name, 'then Back to alerts', await where(page));
		await page.goForward();
		await settle(page);
		record(info.project.name, 'then Forward to cases', await where(page));
	});

	test('a link in the page body', async ({ page, app }, info) => {
		await app.open('admin', '/dashboard');
		await settle(page);
		const link = page.locator('main a[href^="/"]').first();
		const href = await link.getAttribute('href');
		await link.click();
		await settle(page);
		record(info.project.name, `body link ${href}`, { ...(await where(page)), nextTab: await afterTab(page) });
	});
});

// RISC-70 Test design: the buttons of AC3 and the phone menu, added for AC4.
test.describe('focus after a button opens another page (AC3)', () => {
	test('notification', async ({ page, app }, info) => {
		await app.open('analyst', '/alerts');
		await settle(page);
		await page.getByRole('button', { name: 'Notifications' }).click();
		await page.getByRole('button', { name: /Case awaiting review/ }).first().click();
		await settle(page);
		record(info.project.name, 'AC3 notification', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('escalate', async ({ page, app }, info) => {
		await app.open('analyst', '/alerts/AL-00051');
		await settle(page);
		await page.getByRole('button', { name: 'Escalate to case' }).click();
		const modal = app.dialog('Escalate to investigation');
		await modal.getByLabel('Case title *').fill('Cash deposits above threshold – James Rossi');
		await modal.getByRole('button', { name: 'Escalate', exact: true }).focus();
		await page.keyboard.press('Enter');
		await settle(page);
		record(info.project.name, 'AC3 escalate', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('draft SAR', async ({ page, app }, info) => {
		await app.open('investigator', '/cases/CS-02051');
		await settle(page);
		await page.getByRole('button', { name: 'Draft SAR' }).click();
		await settle(page);
		record(info.project.name, 'AC3 draft SAR', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('SAR row', async ({ page, app }, info) => {
		await app.open('investigator', '/sar');
		await settle(page);
		await app.rows().nth(2).locator('td').nth(2).click();
		await settle(page);
		record(info.project.name, 'AC3 SAR row', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('open case on a customer', async ({ page, app }, info) => {
		await app.open('investigator', '/customers/C10063');
		await settle(page);
		await page.getByRole('button', { name: 'Open case' }).click();
		await settle(page);
		record(info.project.name, 'AC3 open case', { ...(await where(page)), nextTab: await afterTab(page) });
	});

	test('phone menu link', async ({ page, app }, info) => {
		await page.setViewportSize({ width: 412, height: 839 });
		await app.open('admin', '/dashboard');
		await settle(page);
		await page.getByRole('button', { name: 'Open menu' }).click();
		await app.nav().getByRole('link', { name: 'Cases', exact: true }).click();
		await settle(page);
		record(info.project.name, 'phone menu Cases', { ...(await where(page)), nextTab: await afterTab(page) });
	});
});

// Added after the blind review: leaving a page with unsaved edits and choosing Discard, which repeats the navigation.
test.describe('focus after Discard on a page with unsaved edits', () => {
	const how = { click: 'click', Enter: 'Enter' } as const;
	for (const by of Object.values(how)) {
		const discard = async (page: Page) => {
			const button = page.getByRole('alertdialog').getByRole('button', { name: 'Discard changes' });
			if (by === 'click') return button.click();
			await button.focus();
			await page.keyboard.press('Enter');
		};
		const state = async (page: Page) => {
			await settle(page);
			return { ...(await where(page)), nextTab: await afterTab(page), secondTab: await afterTab(page) };
		};

		test(`sidebar link from new case, ${by}`, async ({ page, app }, info) => {
			await app.open('investigator', '/cases/new');
			await settle(page);
			await page.getByLabel('Title *').fill('Something worth keeping');
			await app.nav().getByRole('link', { name: 'Customers', exact: true }).click();
			await discard(page);
			record(info.project.name, `discard ${by}, sidebar link`, await state(page));
		});

		test(`link in the page from new case, ${by}`, async ({ page, app }, info) => {
			await app.open('investigator', '/cases/new');
			await settle(page);
			await page.getByLabel('Title *').fill('Something worth keeping');
			await page.locator('main').getByRole('link', { name: 'Cases', exact: true }).click();
			await discard(page);
			record(info.project.name, `discard ${by}, link in the page`, await state(page));
		});

		test(`account menu link from new case, ${by}`, async ({ page, app }, info) => {
			await app.open('investigator', '/cases/new');
			await settle(page);
			await page.getByLabel('Title *').fill('Something worth keeping');
			await page.getByRole('button', { name: 'Account menu' }).click();
			await page.getByRole('link', { name: 'My active cases' }).click();
			await discard(page);
			record(info.project.name, `discard ${by}, account menu link`, await state(page));
		});

		test(`notification from onboarding, ${by}`, async ({ page, app }, info) => {
			await app.open('analyst', '/customers/onboard');
			await settle(page);
			await page.getByLabel('Full legal name *').fill('Hannah Whitcombe');
			await page.getByRole('button', { name: 'Notifications' }).click();
			await page.getByRole('button', { name: /Case awaiting review/ }).first().click();
			await discard(page);
			record(info.project.name, `discard ${by}, notification`, await state(page));
		});

		test(`Back from new case, ${by}`, async ({ page, app }, info) => {
			await app.open('investigator', '/cases');
			await settle(page);
			await page.getByRole('link', { name: 'New case' }).click();
			await settle(page);
			await page.getByLabel('Title *').fill('Something worth keeping');
			await page.goBack();
			await discard(page);
			record(info.project.name, `discard ${by}, Back`, await state(page));
		});
	}

	// While the question is open, and after staying on the page.
	test('question open and Cancel, sidebar link and notification', async ({ page, app }, info) => {
		await app.open('analyst', '/customers/onboard');
		await settle(page);
		await page.getByLabel('Full legal name *').fill('Hannah Whitcombe');
		for (const from of ['sidebar link', 'notification']) {
			if (from === 'sidebar link') await app.nav().getByRole('link', { name: 'Customers', exact: true }).click();
			else {
				await page.getByRole('button', { name: 'Notifications' }).click();
				await page.getByRole('button', { name: /Case awaiting review/ }).first().click();
			}
			await settle(page);
			record(info.project.name, `question open, ${from}`, { ...(await where(page)), nextTab: await afterTab(page) });
			await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
			await settle(page);
			record(info.project.name, `question cancelled, ${from}`, { ...(await where(page)), nextTab: await afterTab(page), secondTab: await afterTab(page) });
		}
	});
});

// Added after the answer to RISC-Q159: the link, tab or notification of the page already open, from a scrolled page.
test.describe('scroll and focus after the link of the page already open', () => {
	for (const [name, path, area] of [
		['Alerts', '/alerts', '.sidebar, nav'],
		['Customers', '/customers', '.sidebar, nav'],
		['Users & roles', '/admin', '.tabs'],
		['Audit trail', '/admin/audit', '.tabs'],
		['Screen a name', '/screening', '.tabs'],
		['Screening history', '/screening/history', '.tabs']
	] as const) {
		test(`same page ${path}`, async ({ page, app }, info) => {
			await page.setViewportSize({ width: 1440, height: 400 });
			await app.open('admin', path);
			await settle(page);
			const link = page.locator(area).getByRole('link', { name }).first();
			for (const by of ['click', 'Enter']) {
				await page.evaluate(() => window.scrollTo(0, 150));
				const before = (await where(page)).scrollY;
				await link.evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
				if (by === 'click') await link.evaluate((a: HTMLElement) => a.click());
				else await page.keyboard.press('Enter');
				await settle(page);
				record(info.project.name, `same page ${path}, ${by}`, { before, ...(await where(page)), nextTab: await afterTab(page) });
			}
		});
	}

	test('same page, account menu link', async ({ page, app }, info) => {
		await page.setViewportSize({ width: 1440, height: 400 });
		await app.open('admin', '/dashboard');
		await settle(page);
		for (const name of ['My open alerts', 'My active cases']) {
			for (const time of ['first', 'second']) {
				await page.evaluate(() => window.scrollTo(0, 150));
				const link = page.getByRole('link', { name });
				if (!(await link.isVisible())) await page.getByRole('button', { name: 'Account menu' }).evaluate((b: HTMLElement) => b.click());
				await link.evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
				await page.keyboard.press('Enter');
				await settle(page);
				const menuOpen = await link.isVisible();
				record(info.project.name, `same page, account menu ${name}, ${time}`, { menuOpen, ...(await where(page)), nextTab: await afterTab(page) });
			}
		}
	});

	test('same page, phone menu', async ({ page, app }, info) => {
		await page.setViewportSize({ width: 412, height: 839 });
		await app.open('admin', '/alerts');
		await settle(page);
		await page.getByRole('button', { name: 'Open menu' }).click();
		for (const name of ['Alerts', 'Cases']) {
			await app.nav().getByRole('link', { name, exact: name === 'Cases' }).click();
			await settle(page);
			const menuOpen = await page.locator('.shell--menu-open').count();
			record(info.project.name, `same page, phone menu, then ${name}`, { menuOpen, ...(await where(page)), nextTab: await afterTab(page) });
		}
	});

	test('same page, notification', async ({ page, app }, info) => {
		await page.setViewportSize({ width: 1440, height: 400 });
		await app.open('analyst', '/customers');
		await settle(page);
		const item = page.getByRole('button', { name: /Critical alert/ }).first();
		await page.getByRole('button', { name: 'Notifications' }).click();
		await item.click();
		await settle(page);
		await page.evaluate(() => window.scrollTo(0, 150));
		const before = (await where(page)).scrollY;
		// By script, so that Playwright does not scroll; focused first, as a person's click does.
		for (const control of [page.getByRole('button', { name: 'Notifications' }), item]) {
			await control.evaluate((b: HTMLElement) => {
				b.focus({ preventScroll: true });
				b.click();
			});
		}
		await settle(page);
		record(info.project.name, 'same page, notification', { before, ...(await where(page)), nextTab: await afterTab(page) });
	});
});

void SIDEBAR;
