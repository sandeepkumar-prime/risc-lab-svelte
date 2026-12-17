// RISC-16 acceptance tests, desktop: what AC2 and AC3 say about the alert queue that the reference's own
// e2e/alerts.spec.ts (byte-identical) does not check. Each expectation is read from the reference at risc-lab
// cba2465: features/alerts/alert-list.component.ts and .html (docs/cards/RISC-16.md, Test design). Expected
// row values come from the mock database the app keeps in localStorage, so no seed value is written here.
// Failures are injected through the mock's own failure rate, with Math.random held so the test decides
// which request fails.
import type { Page } from '@playwright/test';
import { expect, STORAGE_KEYS, test } from './support/fixtures';

type StoredAlert = {
	id: string;
	status: string;
	priority: string;
	scenario: string;
	ruleCode: string;
	customerId: string;
	customerName: string;
	customerRisk: string;
	createdAt: string;
	dueAt: string;
	score: number;
	assigneeId?: string;
	assigneeName?: string;
};
type StoredUser = { id: string; name: string; team: string; role: string; active: boolean };
type StoredDb = { alerts: StoredAlert[]; users: StoredUser[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
/** The old `date` pipe in UTC (the e2e time zone): 'MMM d'. */
const mmmD = (iso: string) => {
	const d = new Date(iso);
	return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
/** The old `date` pipe in UTC: 'medium', that is 'MMM d, y, h:mm:ss a'. */
const medium = (iso: string) => {
	const d = new Date(iso);
	const h = d.getUTCHours() % 12 || 12;
	const p = (n: number) => String(n).padStart(2, '0');
	return `${mmmD(iso)}, ${d.getUTCFullYear()}, ${h}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${d.getUTCHours() < 12 ? 'AM' : 'PM'}`;
};
const isOpen = (a: StoredAlert) => a.status === 'new' || a.status === 'in_review';

async function db(page: Page): Promise<StoredDb> {
	const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEYS.db);
	expect(state, 'the mock database is in localStorage').not.toBeNull();
	return state as StoredDb;
}

/** Holds Math.random at the value in sessionStorage 'risc16.random' (default 0.99, so nothing fails). */
async function holdRandom(page: Page, failureRate: number, minLatency = 0): Promise<void> {
	await page.addInitScript(
		([key, rate, latency]) => {
			localStorage.setItem(key as string, JSON.stringify({ minLatency: latency, maxLatency: latency, failureRate: rate, persist: true }));
			Math.random = () => Number(sessionStorage.getItem('risc16.random') ?? '0.99');
		},
		[STORAGE_KEYS.settings, failureRate, minLatency] as const
	);
}
const failNext = (page: Page) => page.evaluate(() => sessionStorage.setItem('risc16.random', '0'));
const succeedNext = (page: Page) => page.evaluate(() => sessionStorage.setItem('risc16.random', '0.99'));

test.describe('RISC-16 alert queue', () => {
	test('AC2 the page is titled "Alerts · RiskGuard"', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		await expect(app.heading('Alerts')).toBeVisible();
		await expect(page).toHaveTitle('Alerts · RiskGuard');
	});

	test('AC2 rows show the reference columns: ID and score, customer and risk, rule and scenario, priority, status, assignee, created and due', async ({ page, app }) => {
		await app.open('analyst', '/alerts?status=all');
		await expect(app.rangeLabel()).toHaveText(/of 249$/);
		const { alerts } = await db(page);
		const scenarios = Object.fromEntries(
			await page.getByRole('combobox', { name: 'Scenario' }).locator('option').evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent?.trim() ?? '']))
		);
		const rows = app.rows();
		await expect(rows).toHaveCount(20);
		const now = Date.now();
		for (let i = 0; i < 20; i++) {
			const row = rows.nth(i);
			const id = (await row.getByRole('link').first().innerText()).trim();
			const a = alerts.find((x) => x.id === id);
			expect(a, `${id} is in the mock database`).toBeDefined();
			if (!a) continue;
			await expect(row.getByRole('link', { name: id, exact: true })).toHaveAttribute('href', new RegExp(`/alerts/${id}$`));
			await expect(row).toContainText(`Score ${a.score}`);
			await expect(row.getByRole('link', { name: a.customerName })).toHaveAttribute('href', new RegExp(`/customers/${a.customerId}$`));
			await expect(row).toContainText(`${cap(a.customerRisk)} risk`);
			await expect(row).toContainText(a.ruleCode);
			await expect(row).toContainText(scenarios[a.scenario]);
			await expect(row).toContainText(cap(a.priority));
			await expect(row).toContainText(a.assigneeName ?? 'Unassigned');
			const cells = row.locator('td');
			await expect(cells.nth(8)).toHaveAttribute('title', medium(a.createdAt));
			const overdue = isOpen(a) && Date.parse(a.dueAt) < now;
			await expect(cells.nth(9)).toHaveText(overdue ? 'Overdue' : mmmD(a.dueAt));
			if (overdue) await expect(cells.nth(9)).toHaveClass(/text-danger/);
		}
	});

	test('AC2 the assignee filter offers anyone, me, unassigned, then the active users who are not admins', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		await expect(app.rangeLabel()).toHaveText(/of 108$/);
		const { users } = await db(page);
		const expected = ['Anyone', 'Assigned to me', 'Unassigned', ...users.filter((u) => u.active && u.role !== 'admin').map((u) => u.name)];
		await expect(page.getByRole('combobox', { name: 'Assignee' }).locator('option')).toHaveText(expected);
	});

	test('AC2 an address with filters is kept as it was opened', async ({ page, app }) => {
		await app.open('analyst', '/alerts?status=open&assignee=me');
		await expect(app.rangeLabel()).toHaveText(/of 14$/);
		expect(new URL(page.url()).search).toBe('?status=open&assignee=me');
	});

	test('AC2 "Clear (n)" counts the filters set and returns to the bare address, sort and page included', async ({ page, app }) => {
		await app.open('analyst', '/alerts?q=Rossi&status=all&priority=high&sort=amount&dir=asc&page=1&pageSize=50');
		await expect(page.getByRole('button', { name: 'Clear (3)' })).toBeVisible();
		await page.getByRole('button', { name: 'Clear (3)' }).click();
		await expect(page).toHaveURL(/\/alerts$/);
		await expect(app.rangeLabel()).toHaveText(/1–20 of 108/);
		await expect(page.getByRole('button', { name: /^Clear \(\d\)$/ })).toHaveCount(0);
	});

	test('AC2 the search box\'s own search event (Enter or its clear button) updates the search', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		const box = page.getByRole('searchbox', { name: 'Search alerts' });
		await box.fill('AL-00051');
		await box.dispatchEvent('search');
		await expect(page).toHaveURL(/q=AL-00051/);
		await expect(app.rows()).toHaveCount(1);
	});

	test('AC2 a skeleton shows on the first load, and the old rows stay, marked loading, on the next', async ({ page, app }) => {
		await holdRandom(page, 0, 1500);
		await app.open('analyst', '/alerts');
		await expect(page.locator('.skeleton').first()).toBeVisible();
		await expect(app.rangeLabel()).toHaveText(/of 108$/, { timeout: 15_000 });
		await expect(page.locator('.skeleton')).toHaveCount(0);
		await page.getByRole('combobox', { name: 'Priority' }).selectOption('critical');
		await expect(page.locator('.table-wrap.is-loading')).toBeVisible();
		await expect(app.rows()).toHaveCount(20);
		await expect(page.locator('.skeleton')).toHaveCount(0);
		await expect(app.rangeLabel()).toHaveText(/of 53$/, { timeout: 15_000 });
		await expect(page.locator('.table-wrap.is-loading')).toHaveCount(0);
	});

	test('AC2 Refresh loads the list again without changing the address', async ({ page, app }) => {
		await holdRandom(page, 0, 1500);
		await app.open('analyst', '/alerts?priority=high');
		await expect(app.rangeLabel()).toHaveText(/of 47$/, { timeout: 15_000 });
		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect(page.locator('.table-wrap.is-loading')).toBeVisible();
		await expect(page.locator('.table-wrap.is-loading')).toHaveCount(0, { timeout: 15_000 });
		expect(new URL(page.url()).search).toBe('?priority=high');
	});

	test.describe('with failures', () => {
		test.use({ allowConsoleErrors: true });

		test('AC2 a failed load shows its message and "Try again", which loads the list once the API answers', async ({ page, app }) => {
			await holdRandom(page, 0.5);
			await app.login('analyst');
			await failNext(page);
			await page.goto('/alerts?priority=high');
			const error = page.getByRole('alert').filter({ has: page.getByRole('button', { name: 'Try again' }) });
			await expect(error).toBeVisible();
			await expect(error).toContainText('Simulated outage');
			await expect(app.rows()).toHaveCount(0);
			await succeedNext(page);
			await page.getByRole('button', { name: 'Try again' }).click();
			await expect(app.rangeLabel()).toHaveText(/of 47$/);
			await expect(error).toHaveCount(0);
			expect(new URL(page.url()).search).toBe('?priority=high');
		});

		test('AC3 a failed bulk assign keeps the selection and the dialog as they were', async ({ page, app }) => {
			await holdRandom(page, 0.5);
			await app.open('analyst', '/alerts');
			await expect(app.rangeLabel()).toHaveText(/of 108$/);
			await page.getByRole('checkbox', { name: 'Select AL-00051' }).check();
			await page.getByRole('button', { name: 'Assign…' }).click();
			const modal = app.dialog('Assign selected alerts');
			await modal.getByRole('combobox', { name: 'Assignee' }).selectOption('U003');
			await failNext(page);
			await modal.getByRole('button', { name: 'Assign', exact: true }).click();
			await expect(app.toast('Action failed')).toBeVisible();
			await expect(modal).toBeVisible();
			await expect(modal.getByRole('button', { name: 'Assign', exact: true })).toBeEnabled();
			await expect(modal.getByRole('combobox', { name: 'Assignee' })).toHaveValue('U003');
			await expect(page.getByText('1 selected')).toBeVisible();
			await expect(page.getByRole('checkbox', { name: 'Select AL-00051' })).toBeChecked();
		});
	});

	test('AC3 closed and escalated alerts cannot be selected, and select-all takes only the open ones on the page', async ({ page, app }) => {
		await app.open('analyst', '/alerts?status=all&page=5');
		await expect(app.rangeLabel()).toHaveText(/of 249$/);
		const { alerts } = await db(page);
		const ids = (await app.rows().locator('td:nth-child(2) a').allInnerTexts()).map((t) => t.trim());
		const open = ids.filter((id) => isOpen(alerts.find((a) => a.id === id)!));
		expect(open.length).toBeGreaterThan(0);
		expect(open.length).toBeLessThan(ids.length);
		for (const id of ids) {
			const box = page.getByRole('checkbox', { name: `Select ${id}` });
			if (open.includes(id)) await expect(box).toBeEnabled();
			else await expect(box).toBeDisabled();
		}
		await page.getByRole('checkbox', { name: 'Select all open alerts' }).check();
		await expect(page.getByText(`${open.length} selected`)).toBeVisible();
		await page.getByRole('checkbox', { name: 'Select all open alerts' }).uncheck();
		await expect(page.getByText(/\d+ selected/)).toHaveCount(0);
	});

	test('AC3 a selection drops the alerts that are no longer on the page after a load', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		await page.getByRole('checkbox', { name: 'Select AL-00051' }).check();
		await expect(page.getByText('1 selected')).toBeVisible();
		await page.getByRole('button', { name: 'Next page' }).click();
		await expect(app.rangeLabel()).toHaveText(/21–40 of 108/);
		await expect(page.getByText(/\d+ selected/)).toHaveCount(0);
	});

	test('AC3 bulk assign offers "— Unassign —" and the users as "name · team", and toasts the count', async ({ page, app }) => {
		await app.open('analyst', '/alerts');
		await expect(app.rangeLabel()).toHaveText(/of 108$/);
		const { users } = await db(page);
		await page.getByRole('checkbox', { name: 'Select AL-00051' }).check();
		await page.getByRole('checkbox', { name: 'Select AL-00084' }).check();
		await page.getByRole('button', { name: 'Assign…' }).click();
		const modal = app.dialog('Assign selected alerts');
		await expect(modal).toContainText('Assign 2 alert(s) to:');
		const expected = ['— Unassign —', ...users.filter((u) => u.active && u.role !== 'admin').map((u) => `${u.name} · ${u.team}`)];
		await expect(modal.getByRole('combobox', { name: 'Assignee' }).locator('option')).toHaveText(expected);
		await modal.getByRole('combobox', { name: 'Assignee' }).selectOption('U003');
		await modal.getByRole('button', { name: 'Assign', exact: true }).click();
		await expect(app.toast('Alerts reassigned')).toBeVisible();
		await expect(app.toast('2 alert(s) updated.')).toBeVisible();
		await expect(modal).toHaveCount(0);
		await expect(page.getByText(/\d+ selected/)).toHaveCount(0);
	});

	test('AC3 bulk assign with "— Unassign —" leaves the chosen alerts unassigned', async ({ page, app }) => {
		await app.open('analyst', '/alerts?assignee=me');
		await expect(app.rangeLabel()).toHaveText(/of 14$/);
		const first = (await app.rows().first().locator('td:nth-child(2) a').innerText()).trim();
		await page.getByRole('checkbox', { name: `Select ${first}` }).check();
		await page.getByRole('button', { name: 'Assign…' }).click();
		const modal = app.dialog('Assign selected alerts');
		await modal.getByRole('combobox', { name: 'Assignee' }).selectOption('');
		await modal.getByRole('button', { name: 'Assign', exact: true }).click();
		await expect(app.toast('1 alert(s) updated.')).toBeVisible();
		await expect(app.rangeLabel()).toHaveText(/of 13$/);
		await page.getByRole('combobox', { name: 'Assignee' }).first().selectOption('unassigned');
		await expect(app.row(first)).toContainText('Unassigned');
	});
});
