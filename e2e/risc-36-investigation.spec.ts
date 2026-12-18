// RISC-36 acceptance tests, desktop: what AC2 and AC3 say about the alert investigation page (/alerts/:id) that
// the reference's own specs (byte-identical, run by playwright.alert-detail.config.ts) do not check. Each
// expectation is read from the reference at risc-lab cba2465, features/alerts/alert-detail.component.ts and .html
// (docs/cards/RISC-36.md, Test design). Expected values come from the mock database the app keeps in localStorage,
// so no seed value is written here; the alerts used are picked from it by what they must show. Dates are in UTC
// and en-US, the e2e projects' time zone and locale, as the old date pipe wrote them.
import type { Locator, Page } from '@playwright/test';
import { COUNTRIES } from '../src/lib/core/mock/reference-data';
import { expect, STORAGE_KEYS, test } from './support/fixtures';

type StoredTransaction = {
	id: string;
	date: string;
	amount: number;
	direction: 'in' | 'out';
	channel: string;
	counterparty: string;
	counterpartyCountry: string;
	description: string;
};
type StoredAlert = {
	id: string;
	ruleId: string;
	ruleCode: string;
	ruleName: string;
	scenario: string;
	customerId: string;
	customerName: string;
	createdAt: string;
	dueAt: string;
	score: number;
	priority: string;
	status: string;
	assigneeId?: string;
	transactionIds: string[];
	amount: number;
	disposition?: string;
	caseId?: string;
	notes: { text: string }[];
	timeline: unknown[];
};
type StoredCustomer = {
	id: string;
	name: string;
	type: string;
	segment: string;
	country: string;
	industry: string;
	onboardedAt: string;
	riskScore: number;
	riskLevel: string;
	kycStatus: string;
	pep: boolean;
	sanctionsHit: boolean;
	expectedMonthlyVolume: number;
};
type StoredRule = { id: string; code: string; name: string; description: string; params: { label: string; value: number; unit: string }[] };
type StoredCase = { id: string; title: string; customerId: string; status: string; summary: string; assigneeId?: string; alertIds: string[] };
type StoredUser = { id: string; name: string; team: string; role: string; active: boolean };
type StoredDb = {
	alerts: StoredAlert[];
	customers: StoredCustomer[];
	rules: StoredRule[];
	transactions: StoredTransaction[];
	cases: StoredCase[];
	users: StoredUser[];
};

const DAY = 86_400_000;
const ACTIVE_CASE = ['open', 'investigating', 'pending_review', 'escalated']; // the mock's "active"
const isOpen = (a: StoredAlert) => a.status === 'new' || a.status === 'in_review';

// The old pipes, written out from risc-lab cba2465 src/app/shared/pipes/pipes.ts and Angular's date pipe in UTC.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n: number) => String(n).padStart(2, '0');
const utc = (iso: string) => new Date(iso);
/** 'MMM d, y, HH:mm' */
const dateTime = (iso: string) => {
	const d = utc(iso);
	return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
};
/** 'MMM d, y' */
const mmmDY = (iso: string) => `${MONTHS[utc(iso).getUTCMonth()]} ${utc(iso).getUTCDate()}, ${utc(iso).getUTCFullYear()}`;
/** 'MMM d, HH:mm' */
const mmmDHm = (iso: string) => `${MONTHS[utc(iso).getUTCMonth()]} ${utc(iso).getUTCDate()}, ${p2(utc(iso).getUTCHours())}:${p2(utc(iso).getUTCMinutes())}`;
/** 'MMM y' */
const mmmY = (iso: string) => `${MONTHS[utc(iso).getUTCMonth()]} ${utc(iso).getUTCFullYear()}`;
/** MoneyPipe: en-US currency, whole dollars. */
const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
/** Angular's number pipe, default '1.0-3', en-US. */
const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
/** StatusLabelPipe, 'plain' kind. */
const label = (v: string) => (/^(sar|kyc|pep|edd|ach|ubo)$/i.test(v) ? v.toUpperCase() : v.charAt(0).toUpperCase() + v.slice(1).replace(/_/g, ' '));
const SCENARIO_LABEL: Record<string, string> = {
	large_cash: 'Large cash',
	structuring: 'Structuring',
	velocity: 'Velocity',
	high_risk_geo: 'High-risk geography',
	round_amount: 'Round amounts',
	rapid_movement: 'Rapid movement'
};
const flag = (code: string) => String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
const countryName = (code: string) => COUNTRIES.find((c) => c.code === code)?.name ?? code;

// The old component's close reasons (alert-detail.component.ts:13-20).
const FP_REASONS = [
	'Activity consistent with customer profile',
	'Documented business rationale provided',
	'Known counterparty / internal transfer',
	'Duplicate of previously reviewed alert',
	'Data quality issue'
];
const TP_REASONS = ['Confirmed suspicious; reported via existing case', 'Customer exited per policy', 'Referred to fraud team'];

const readDb = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEYS.db) as Promise<StoredDb | null>;

/** The mock database as stored. The mock saves 300 ms after a change, so this waits for the first save. */
async function db(page: Page): Promise<StoredDb> {
	await expect.poll(() => readDb(page), { message: 'the mock database is in localStorage' }).not.toBeNull();
	return (await readDb(page))!;
}

/** Waits until the stored database (saved 300 ms after a change) satisfies `check`, and returns it. */
async function dbWhen(page: Page, what: string, check: (d: StoredDb) => boolean): Promise<StoredDb> {
	await expect.poll(async () => { const d = await readDb(page); return !!d && check(d); }, { message: what }).toBe(true);
	return (await readDb(page))!;
}

/** The alert's transactions as GET /api/alerts/:id answers them: in the database's order. */
const transactionsOf = (d: StoredDb, a: StoredAlert) => d.transactions.filter((t) => a.transactionIds.includes(t.id));
const customerOf = (d: StoredDb, a: StoredAlert) => d.customers.find((c) => c.id === a.customerId)!;
const activeCasesOf = (d: StoredDb, customerId: string) => d.cases.filter((c) => c.customerId === customerId && ACTIVE_CASE.includes(c.status));

function pick(d: StoredDb, what: string, test: (a: StoredAlert) => boolean): StoredAlert {
	const found = d.alerts.find(test);
	expect(found, `an alert that ${what}`).toBeDefined();
	return found!;
}

/** Signs in as the analyst, reads the database and opens the alert `choose` picks from it. */
async function openPicked(page: Page, app: { login(p: 'analyst'): Promise<void>; heading(n: string): Locator }, what: string, choose: (a: StoredAlert, d: StoredDb) => boolean) {
	await app.login('analyst');
	const d = await db(page);
	const alert = pick(d, what, (a) => choose(a, d));
	await page.goto(`/alerts/${alert.id}`);
	await expect(app.heading(alert.id)).toBeVisible();
	return { d, alert };
}

/** The value cell of the overview's key-value grid whose label reads `name`. */
const kv = (page: Page, name: string) => page.locator('.kv-grid > div').filter({ has: page.locator('span', { hasText: new RegExp(`^${name}$`) }) });

const customerCard = (page: Page) => page.locator('section.card').filter({ has: page.getByRole('heading', { name: 'Customer', exact: true }) });
const dd = (card: Locator, term: string) => card.locator('dt', { hasText: new RegExp(`^${term}$`) }).locator('xpath=following-sibling::dd[1]');

test.describe('RISC-36 alert investigation', () => {
	test('AC2 the overview shows the score as "N / 100", the priority, scenario, amount, generated time and SLA due', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const a = (await db(page)).alerts.find((x) => x.id === 'AL-00051')!;
		await expect(kv(page, 'Alert score').locator('strong')).toHaveText(`${a.score} / 100`);
		await expect(kv(page, 'Priority').locator('.badge')).toHaveText(label(a.priority));
		await expect(kv(page, 'Scenario').locator('strong')).toHaveText(SCENARIO_LABEL[a.scenario]);
		await expect(kv(page, 'Amount involved').locator('strong')).toHaveText(money(a.amount));
		await expect(kv(page, 'Generated').locator('strong')).toHaveText(dateTime(a.createdAt));
		await expect(kv(page, 'SLA due').locator('strong')).toHaveText(mmmDY(a.dueAt));
		await expect(page.getByText(`${a.ruleName} · ${a.customerName}`)).toBeVisible();
	});

	test('AC2 SLA due is red for an open alert past its due date, and not for one not yet due or a closed one', async ({ page, app }) => {
		const now = Date.now();
		const { d, alert } = await openPicked(page, app, 'is open and a day past due', (a) => isOpen(a) && Date.parse(a.dueAt) < now - DAY);
		const due = kv(page, 'SLA due').locator('strong');
		await expect(due).toHaveText(mmmDY(alert.dueAt));
		await expect(due).toHaveClass(/\btext-danger\b/);

		const notYet = pick(d, 'is open and due in more than a day', (a) => isOpen(a) && Date.parse(a.dueAt) > now + DAY);
		await page.goto(`/alerts/${notYet.id}`);
		await expect(app.heading(notYet.id)).toBeVisible();
		await expect(kv(page, 'SLA due').locator('strong')).toHaveText(mmmDY(notYet.dueAt));
		await expect(kv(page, 'SLA due').locator('strong')).not.toHaveClass(/\btext-danger\b/);

		const closed = pick(d, 'is closed and a day past due', (a) => a.status.startsWith('closed') && Date.parse(a.dueAt) < now - DAY);
		await page.goto(`/alerts/${closed.id}`);
		await expect(app.heading(closed.id)).toBeVisible();
		await expect(kv(page, 'SLA due').locator('strong')).toHaveText(mmmDY(closed.dueAt));
		await expect(kv(page, 'SLA due').locator('strong')).not.toHaveClass(/\btext-danger\b/);
	});

	test("AC2 why this alert fired names the rule, describes it and lists each parameter with its value and unit", async ({ page, app }) => {
		const { d, alert } = await openPicked(page, app, 'comes from a rule with three or more parameters', (a, x) => (x.rules.find((r) => r.id === a.ruleId)?.params.length ?? 0) >= 3);
		const rule = d.rules.find((r) => r.id === alert.ruleId)!;
		await expect(page.getByRole('heading', { name: 'Why this alert fired' })).toBeVisible();
		const callout = page.locator('.callout');
		await expect(callout.locator('strong').first()).toHaveText(`${rule.code} · ${rule.name}`);
		await expect(callout.locator('p')).toHaveText(rule.description);
		await expect(callout.locator('.chip')).toHaveText(rule.params.map((p) => `${p.label}: ${number(p.value)} ${p.unit}`));
	});

	test('AC2 the activity summary totals inflow and outflow and lists the counterparty countries in first-seen order', async ({ page, app }) => {
		const { d, alert } = await openPicked(page, app, 'has incoming and outgoing transactions in two or more countries', (a, x) => {
			const t = transactionsOf(x, a);
			return t.some((y) => y.direction === 'in') && t.some((y) => y.direction === 'out') && new Set(t.map((y) => y.counterpartyCountry)).size >= 2;
		});
		const tx = transactionsOf(d, alert);
		const inflow = tx.filter((t) => t.direction === 'in').reduce((s, t) => s + t.amount, 0);
		const outflow = tx.filter((t) => t.direction === 'out').reduce((s, t) => s + t.amount, 0);
		const countries = [...new Set(tx.map((t) => t.counterpartyCountry))];
		await expect(page.getByRole('heading', { name: 'Activity summary' })).toBeVisible();
		await expect(kv(page, 'Inflow').locator('strong')).toHaveText(money(inflow));
		await expect(kv(page, 'Inflow').locator('strong')).toHaveClass(/\btext-success\b/);
		await expect(kv(page, 'Outflow').locator('strong')).toHaveText(money(outflow));
		await expect(kv(page, 'Outflow').locator('strong')).toHaveClass(/\btext-danger\b/);
		const flags = kv(page, 'Counterparty countries').locator('.flag');
		await expect(flags).toHaveText(countries.map((c) => `${flag(c)} ${c}`));
		for (let i = 0; i < countries.length; i++) await expect(flags.nth(i)).toHaveAttribute('title', countryName(countries[i]));
	});

	test('AC2 the counterparty countries cell reads as the old one, a space after each country so one never touches the next flag', async ({ page, app }) => {
		// Verify's send-back (docs/cards/RISC-36.md, Verify, group A): the old template draws each chip as
		// "{{ c | flag }} {{ c }} " (alert-detail.component.html:47), so the cell's whole text is "🇧🇾 BY 🇩🇪 DE ".
		const { d, alert } = await openPicked(page, app, 'has transactions in two or more counterparty countries', (a, x) => new Set(transactionsOf(x, a).map((t) => t.counterpartyCountry)).size >= 2);
		const countries = [...new Set(transactionsOf(d, alert).map((t) => t.counterpartyCountry))];
		const cell = kv(page, 'Counterparty countries').locator('strong');
		await expect(cell.locator('.flag')).toHaveCount(countries.length);
		expect(await cell.evaluate((el) => el.textContent)).toBe(countries.map((c) => `${flag(c)} ${c} `).join(''));
	});

	test('AC2 a closed alert shows its disposition; an alert without one shows none', async ({ page, app }) => {
		const { alert } = await openPicked(page, app, 'is closed with a disposition', (a) => a.status.startsWith('closed') && !!a.disposition);
		await expect(page.locator('.banner').filter({ hasText: 'Disposition:' })).toHaveText(`Disposition: ${alert.disposition}`);
		await page.goto('/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		await expect(page.getByText(/Disposition:/)).toHaveCount(0);
	});

	test('AC2 the tabs carry the counts of transactions, notes and history events', async ({ page, app }) => {
		const { alert } = await openPicked(page, app, 'has notes and two or more transactions', (a) => a.notes.length > 0 && a.transactionIds.length >= 2);
		await expect(page.getByRole('tab')).toHaveText([
			/^Overview$/,
			new RegExp(`^Transactions\\s*${alert.transactionIds.length}$`),
			new RegExp(`^Notes\\s*${alert.notes.length}$`),
			new RegExp(`^History\\s*${alert.timeline.length}$`)
		]);
		await expect(page.getByRole('tab', { name: /^Overview/ })).toHaveAttribute('aria-selected', 'true');
	});

	test("AC2 the transactions tab lists each transaction's date, id and description, channel, counterparty with country, and signed amount", async ({ page, app }) => {
		const { d, alert } = await openPicked(page, app, 'has incoming and outgoing transactions', (a, x) => {
			const t = transactionsOf(x, a);
			return t.some((y) => y.direction === 'in') && t.some((y) => y.direction === 'out');
		});
		const tx = transactionsOf(d, alert);
		await page.getByRole('tab', { name: /^Transactions/ }).click();
		await expect(page.locator('table thead th')).toHaveText(['Date', 'Transaction', 'Channel', 'Counterparty', 'Amount']);
		const rows = app.rows();
		await expect(rows).toHaveCount(tx.length);
		for (let i = 0; i < tx.length; i++) {
			const t = tx[i];
			const cells = rows.nth(i).locator('td');
			await expect(cells.nth(0)).toHaveText(mmmDHm(t.date));
			await expect(cells.nth(1).locator('.mono')).toHaveText(t.id);
			await expect(cells.nth(1).locator('.muted')).toHaveText(t.description);
			await expect(cells.nth(2)).toHaveText(t.channel.toUpperCase());
			await expect(cells.nth(3)).toHaveText(`${t.counterparty} ${flag(t.counterpartyCountry)} ${t.counterpartyCountry}`);
			// A credit is signed "+", a debit "−" (U+2212), as the old template wrote them.
			await expect(cells.nth(4)).toHaveText(`${t.direction === 'in' ? '+' : '−'}${money(t.amount)}`);
			await expect(cells.nth(4)).toHaveClass(t.direction === 'in' ? /\btext-success\b/ : /\btext-danger\b/);
		}
	});

	test("AC2 the customer card shows the customer's score, name, id, type, segment, risk, country, industry, volume, KYC and since, and links to the profile and screening", async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const d = await db(page);
		const c = customerOf(d, d.alerts.find((x) => x.id === 'AL-00051')!);
		const card = customerCard(page);
		await expect(card.locator('.risk-gauge__value')).toHaveText(String(c.riskScore));
		await expect(card.locator('.risk-gauge')).toHaveAttribute('style', /width: 56px/);
		await expect(card.locator('.profile-mini strong').first()).toHaveText(c.name);
		await expect(card.locator('.profile-mini .muted.small')).toHaveText(`${c.id} · ${label(c.type)} · ${label(c.segment)}`);
		await expect(card.locator('.profile-mini .badge').first()).toHaveText(`${label(c.riskLevel)} risk`);
		await expect(dd(card, 'Country')).toHaveText(`${flag(c.country)} ${countryName(c.country)}`);
		await expect(dd(card, 'Industry')).toHaveText(c.industry);
		await expect(dd(card, 'Expected volume')).toHaveText(`${money(c.expectedMonthlyVolume)}/mo`);
		await expect(dd(card, 'KYC status')).toHaveText(label(c.kycStatus));
		await expect(dd(card, 'Customer since')).toHaveText(mmmY(c.onboardedAt));
		await expect(card.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', `/customers/${c.id}`);
		const screen = await card.getByRole('link', { name: 'Screen against watchlists' }).getAttribute('href');
		const url = new URL(screen ?? '', 'http://localhost');
		expect(url.pathname).toBe('/screening');
		expect(url.searchParams.get('name')).toBe(c.name);
		expect(url.searchParams.get('country')).toBe(c.country);
	});

	test('AC2 the customer card shows a PEP badge for a PEP and a "Sanctions hit" badge for a sanctions hit, and neither otherwise', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const d = await db(page);
		const plain = customerOf(d, d.alerts.find((x) => x.id === 'AL-00051')!);
		expect(plain.pep || plain.sanctionsHit).toBe(false);
		const card = customerCard(page);
		await expect(card.locator('.badge', { hasText: /^(PEP|Sanctions hit)$/ })).toHaveCount(0);

		const pep = pick(d, "belongs to a PEP", (a) => customerOf(d, a).pep);
		await page.goto(`/alerts/${pep.id}`);
		await expect(app.heading(pep.id)).toBeVisible();
		await expect(card.locator('.badge', { hasText: /^PEP$/ })).toHaveCount(1);
		await expect(card.locator('.badge', { hasText: /^Sanctions hit$/ })).toHaveCount(customerOf(d, pep).sanctionsHit ? 1 : 0);

		const hit = pick(d, 'belongs to a customer with a sanctions hit', (a) => customerOf(d, a).sanctionsHit);
		await page.goto(`/alerts/${hit.id}`);
		await expect(app.heading(hit.id)).toBeVisible();
		await expect(card.locator('.badge', { hasText: /^Sanctions hit$/ })).toHaveCount(1);
		await expect(card.locator('.badge', { hasText: /^PEP$/ })).toHaveCount(customerOf(d, hit).pep ? 1 : 0);
	});

	test('AC3 the assignment list offers "Unassigned" and every active user but admins; choosing "Unassigned" unassigns', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const d = await db(page);
		const users = d.users.filter((u) => u.active && u.role !== 'admin');
		const select = page.getByRole('combobox', { name: 'Assignee' });
		await expect(select.locator('option')).toHaveText(['Unassigned', ...users.map((u) => u.name)]);
		expect(await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value))).toEqual(['', ...users.map((u) => u.id)]);
		await expect(select).toHaveValue('');

		await select.selectOption('U002');
		await expect(app.toast('Assignment updated')).toBeVisible();
		await expect(select).toHaveValue('U002');
		await page.reload();
		await expect(select).toHaveValue('U002');
		await select.selectOption('');
		await expect(app.toast('Assignment updated')).toBeVisible();
		await page.reload();
		await expect(select).toHaveValue('');
		await dbWhen(page, 'AL-00051 is stored unassigned', (d) => d.alerts.find((a) => a.id === 'AL-00051')?.assigneeId === undefined);
	});

	test('AC3 "Assign to me" is not offered on an open alert already assigned to me; the other actions are', async ({ page, app }) => {
		await openPicked(page, app, 'is open and assigned to the analyst', (a) => isOpen(a) && a.assigneeId === 'U001');
		await expect(page.getByRole('combobox', { name: 'Assignee' })).toHaveValue('U001');
		await expect(page.getByRole('button', { name: 'Assign to me' })).toHaveCount(0);
		for (const name of ['Close as false positive', 'Close as true positive', 'Escalate to case']) await expect(page.getByRole('button', { name })).toBeEnabled();
	});

	test('AC3 the close dialogs offer the old reasons, first chosen, and closing records "reason – rationale"', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await page.getByRole('button', { name: 'Close as true positive' }).click();
		const tp = app.dialog('Close as true positive');
		await expect(tp.getByLabel('Disposition reason *').locator('option')).toHaveText(TP_REASONS);
		await expect(tp.getByLabel('Disposition reason *')).toHaveValue(TP_REASONS[0]);
		await tp.getByRole('button', { name: 'Cancel' }).click();
		await expect(tp).toHaveCount(0);

		await page.getByRole('button', { name: 'Close as false positive' }).click();
		const fp = app.dialog('Close as false positive');
		const reason = fp.getByLabel('Disposition reason *');
		await expect(reason.locator('option')).toHaveText(FP_REASONS);
		await expect(reason).toHaveValue(FP_REASONS[0]);
		await expect(fp.getByLabel('Rationale (recommended)')).toHaveAttribute('placeholder', 'Explain what you reviewed and why the activity is or is not suspicious.');
		await expect(fp.getByLabel('Rationale (recommended)')).toHaveValue('');
		await reason.selectOption(FP_REASONS[2]);
		await fp.getByLabel('Rationale (recommended)').fill('  Transfer between own accounts.  ');
		await fp.getByRole('button', { name: 'Close alert' }).click();
		const disposition = `${FP_REASONS[2]} – Transfer between own accounts.`;
		await expect(app.toast('Alert closed')).toBeVisible();
		await expect(app.toast(disposition)).toBeVisible();
		await expect(fp).toHaveCount(0);
		await expect(app.heading('AL-00051')).toContainText('Closed – false positive');
		await expect(page.locator('.banner').filter({ hasText: 'Disposition:' })).toHaveText(`Disposition: ${disposition}`);
		const stored = (await dbWhen(page, 'AL-00051 is stored closed', (d) => d.alerts.find((a) => a.id === 'AL-00051')?.status !== 'new')).alerts.find((a) => a.id === 'AL-00051')!;
		expect([stored.status, stored.disposition]).toEqual(['closed_fp', disposition]);
	});

	test('AC3 escalating opens on "Create new case" when the customer has no active case: "Add to existing case (0)" is disabled, the title and summary are filled', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const d = await db(page);
		const a = d.alerts.find((x) => x.id === 'AL-00051')!;
		expect(activeCasesOf(d, a.customerId)).toHaveLength(0);
		await page.getByRole('button', { name: 'Escalate to case' }).click();
		const modal = app.dialog('Escalate to investigation');
		await expect(modal.getByRole('button', { name: 'Create new case' })).toHaveClass(/\bis-active\b/);
		await expect(modal.getByRole('button', { name: 'Add to existing case (0)' })).toBeDisabled();
		await expect(modal.getByLabel('Case title *')).toHaveValue(`${a.customerName} – ${a.ruleName}`);
		const total = Math.round(a.amount).toLocaleString('en-US');
		await expect(modal.getByLabel('Summary')).toHaveValue(`${a.ruleName} triggered on ${a.transactionIds.length} transaction(s) totalling $${total}.`);
		await expect(modal.getByLabel('Assign investigator')).toHaveValue('');
	});

	test('AC3 the investigator list offers "Leave in team queue" and the active users who are neither admins nor analysts, as "name · team"', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		const d = await db(page);
		const investigators = d.users.filter((u) => u.active && u.role !== 'admin' && u.role !== 'analyst');
		expect(investigators.length).toBeGreaterThan(0);
		await page.getByRole('button', { name: 'Escalate to case' }).click();
		const select = app.dialog('Escalate to investigation').getByLabel('Assign investigator');
		await expect(select.locator('option')).toHaveText(['Leave in team queue', ...investigators.map((u) => `${u.name} · ${u.team}`)]);
		expect(await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value))).toEqual(['', ...investigators.map((u) => u.id)]);
	});

	test('AC3 escalating to a new case with an investigator creates the case with that title, summary and investigator, toasts and opens it', async ({ page, app }) => {
		await app.open('analyst', '/alerts/AL-00051');
		await expect(app.heading('AL-00051')).toBeVisible();
		await page.getByRole('button', { name: 'Escalate to case' }).click();
		const modal = app.dialog('Escalate to investigation');
		await modal.getByLabel('Case title *').fill('Cash deposit above threshold');
		const summary = await modal.getByLabel('Summary').inputValue();
		await modal.getByLabel('Assign investigator').selectOption('U004');
		await modal.getByRole('button', { name: 'Escalate', exact: true }).click();
		await expect(page).toHaveURL(/\/cases\/CS-\d+$/);
		const caseId = /\/cases\/(CS-\d+)$/.exec(page.url())![1];
		await expect(app.toast('Alert escalated')).toBeVisible();
		await expect(app.toast(`Linked to case ${caseId}`)).toBeVisible();
		const d = await dbWhen(page, `case ${caseId} is stored`, (x) => x.cases.some((c) => c.id === caseId));
		const created = d.cases.find((c) => c.id === caseId)!;
		expect(created).toMatchObject({ title: 'Cash deposit above threshold', summary, assigneeId: 'U004', alertIds: ['AL-00051'] });
		expect(d.alerts.find((a) => a.id === 'AL-00051')).toMatchObject({ status: 'escalated', caseId });
	});

	test("AC3 an alert whose customer has an active case escalates to it from \"Add to existing case\", toasts, opens the case and then links to it", async ({ page, app }) => {
		const { d, alert } = await openPicked(page, app, "is open and whose customer has an active case", (a, x) => isOpen(a) && activeCasesOf(x, a.customerId).length > 0);
		const cases = activeCasesOf(d, alert.customerId);
		await page.getByRole('button', { name: 'Escalate to case' }).click();
		const modal = app.dialog('Escalate to investigation');
		const existing = modal.getByRole('button', { name: `Add to existing case (${cases.length})` });
		await expect(existing).toBeEnabled();
		await expect(existing).toHaveClass(/\bis-active\b/);
		const select = modal.getByLabel('Active cases for this customer');
		const options = await select.locator('option').allTextContents();
		expect(options.map((o) => o.trim()).sort()).toEqual(cases.map((c) => `${c.id} · ${c.title}`).sort());
		const chosen = await select.inputValue();
		expect(options[0].trim().startsWith(`${chosen} `)).toBe(true);
		await expect(modal.getByLabel('Case title *')).toHaveCount(0);

		await modal.getByRole('button', { name: 'Escalate', exact: true }).click();
		await expect(page).toHaveURL(new RegExp(`/cases/${chosen}$`));
		await expect(app.toast('Alert escalated')).toBeVisible();
		await expect(app.toast(`Linked to case ${chosen}`)).toBeVisible();
		const after = await dbWhen(page, `${alert.id} is stored escalated`, (x) => x.alerts.find((a) => a.id === alert.id)?.status === 'escalated');
		expect(after.cases.find((c) => c.id === chosen)?.alertIds).toContain(alert.id);
		expect(after.alerts.find((a) => a.id === alert.id)).toMatchObject({ status: 'escalated', caseId: chosen });

		await page.goto(`/alerts/${alert.id}`);
		await expect(app.heading(alert.id)).toContainText('Escalated');
		await expect(page.getByRole('link', { name: `Open case ${chosen}` })).toHaveAttribute('href', `/cases/${chosen}`);
		for (const name of ['Assign to me', 'Close as false positive', 'Close as true positive', 'Escalate to case']) await expect(page.getByRole('button', { name })).toHaveCount(0);
	});

	test('AC3 a closed alert offers no triage actions, its assignment is locked and its notes are read-only', async ({ page, app }) => {
		const { alert } = await openPicked(page, app, 'is closed and has notes', (a) => a.status.startsWith('closed') && a.notes.length > 0);
		await expect(app.heading(alert.id)).toContainText(alert.status === 'closed_fp' ? 'Closed – false positive' : 'Closed – true positive');
		for (const name of ['Assign to me', 'Close as false positive', 'Close as true positive', 'Escalate to case']) await expect(page.getByRole('button', { name })).toHaveCount(0);
		await expect(page.getByRole('combobox', { name: 'Assignee' })).toBeDisabled();
		await page.getByRole('tab', { name: /^Notes/ }).click();
		await expect(page.getByText(alert.notes[0].text)).toBeVisible();
		await expect(page.locator('app-notes textarea')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Add note' })).toHaveCount(0);
	});
});
