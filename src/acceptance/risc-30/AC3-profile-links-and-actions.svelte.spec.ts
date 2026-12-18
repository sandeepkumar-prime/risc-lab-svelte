// RISC-30 AC3: the profile's shortcuts and actions do what the old ones did (risc-lab cba2465,
// features/customers/customer-detail.component.{ts,html}): Screen opens /screening?name=<name>&country=<code>,
// Transactions opens /transactions?customerId=<id>, Open case opens /cases/new?customerId=<id>, alert and case
// rows open /alerts/<id> and /cases/<id>; completing a review, overriding the rating and freezing or unfreezing an
// account ask the old confirm question and send the old request; Cancel sends none. The page gets a real profile
// from the mock back end; each write is watched on RISC-11's `api` and answered by a stand-in. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import {
	API_PATH,
	AUTH_PATH,
	CONFIRM_PATH,
	DEMO_PASSWORD,
	OFFICER,
	PAGE_PATH,
	SESSION_KEY,
	TOAST_PATH,
	load,
	type ApiModule,
	type AuthModule,
	type ConfirmModule,
	type PageModule,
	type ToastModule
} from './modules';

const goto = vi.hoisted(() => vi.fn((_url: string) => Promise.resolve()));
vi.mock('$app/navigation', () => ({ goto, beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

interface Account { id: string; number: string; status: string }
interface Profile {
	customer: { id: string; name: string; country: string; riskLevel: string; nextReviewAt: string; accounts: Account[] };
	alerts: { id: string }[];
	cases: { id: string }[];
}

let a: ApiModule;
let m: AuthModule;
let c: ConfirmModule['confirm'];
let t: ToastModule['toast'];
let Page: PageModule['default'];

beforeEach(async () => {
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	c = (await load<ConfirmModule>(CONFIRM_PATH)).confirm;
	t = (await load<ToastModule>(TOAST_PATH)).toast;
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
	await m.auth.login(OFFICER, DEMO_PASSWORD);
	Page = (await load<PageModule>(PAGE_PATH)).default;
	goto.mockClear();
});

afterEach(() => {
	vi.restoreAllMocks();
	c.resolve(false);
	for (const x of [...t.toasts]) t.dismiss((x as unknown as { id: number }).id);
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

async function open(id: string, change?: (p: Profile) => void): Promise<Profile> {
	const profile = structuredClone(await a.api.get<Profile>(`/api/customers/${id}`));
	change?.(profile);
	render(Page, { data: { profile } });
	await expect.element(page.getByRole('heading', { level: 1, name: profile.customer.name, exact: false })).toBeInTheDocument();
	return profile;
}

function parts(href: string | null): { path: string; query: [string, string][] } {
	const u = new URL(String(href), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

/** Where a control goes: a link's address, or the address a button passes to goto. */
async function destination(name: string): Promise<{ path: string; query: [string, string][] }> {
	const link = page.getByRole('link', { name, exact: true });
	if (link.elements().length) return parts(link.element().getAttribute('href'));
	await page.getByRole('button', { name, exact: true }).click();
	await vi.waitFor(() => expect(goto).toHaveBeenCalledTimes(1));
	return parts(goto.mock.calls[0][0]);
}

async function tab(name: string): Promise<void> {
	await page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
}

function watchPatch(answer: unknown) {
	return vi.spyOn(a.api, 'patch').mockResolvedValue(answer as never);
}

describe('AC3 the profile shortcuts open the old addresses', () => {
	it('AC3 Screen opens /screening with the name and country, Transactions opens /transactions with the customer id', async () => {
		const p = await open('C10001');
		expect(await destination('Screen')).toEqual({ path: '/screening', query: [['name', p.customer.name], ['country', p.customer.country]] });
		expect(await destination('Transactions')).toEqual({ path: '/transactions', query: [['customerId', 'C10001']] });
	});

	it('AC3 Open case opens /cases/new with the customer id', async () => {
		await open('C10001');
		expect(await destination('Open case')).toEqual({ path: '/cases/new', query: [['customerId', 'C10001']] });
	});

	it('AC3 alert rows open /alerts/<id> and case rows open /cases/<id>', async () => {
		const p = await open('C10020');
		expect(p.alerts.length).toBeGreaterThan(0);
		expect(p.cases.length).toBeGreaterThan(0);
		await tab('Alerts');
		for (const al of p.alerts) {
			const link = page.getByRole('link', { name: new RegExp(`${al.id} `) });
			expect(parts(link.element().getAttribute('href'))).toEqual({ path: `/alerts/${al.id}`, query: [] });
		}
		await tab('Cases');
		for (const cs of p.cases) {
			const link = page.getByRole('link', { name: new RegExp(`${cs.id}`) });
			expect(parts(link.element().getAttribute('href'))).toEqual({ path: `/cases/${cs.id}`, query: [] });
		}
	});
});

describe('AC3 the profile actions send the old requests', () => {
	it('AC3 Complete KYC review asks the old question, then PATCHes {"action":"complete_review"} and shows the next review month', async () => {
		const p = await open('C10001');
		const answer = { ...p.customer, nextReviewAt: '2029-03-15T12:00:00.000Z' };
		const patch = watchPatch(answer);
		await page.getByRole('button', { name: 'Complete KYC review' }).click();
		await vi.waitFor(() => expect(c.pending).not.toBeNull());
		expect(c.pending!.options).toMatchObject({
			title: 'Complete periodic KYC review',
			message: `Confirm that ${p.customer.name}'s identity, ownership and source of funds have been re-verified. The next review date will be reset based on the risk rating.`,
			confirmLabel: 'Complete review'
		});
		c.resolve(true);
		await vi.waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
		expect(patch.mock.calls[0][0]).toBe('/api/customers/C10001');
		expect(JSON.stringify(patch.mock.calls[0][1])).toBe('{"action":"complete_review"}');
		const month = new Date(answer.nextReviewAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
		await vi.waitFor(() => expect(t.toasts).toContainEqual(expect.objectContaining({ kind: 'success', title: 'KYC review completed', message: `Next review ${month}` })));
	});

	it('AC3 Cancel on the review question sends no request', async () => {
		await open('C10001');
		const patch = watchPatch({});
		await page.getByRole('button', { name: 'Complete KYC review' }).click();
		await vi.waitFor(() => expect(c.pending).not.toBeNull());
		c.resolve(false);
		await new Promise((r) => setTimeout(r, 50));
		expect(patch).not.toHaveBeenCalled();
	});

	it('AC3 Override rating needs a 10-character justification, then PATCHes {riskOverride, reason}', async () => {
		const p = await open('C10001');
		const patch = watchPatch({ ...p.customer, riskLevel: 'critical' });
		await tab('Risk assessment');
		await page.getByRole('button', { name: 'Override rating' }).click();
		const dialog = page.getByRole('dialog', { name: 'Override risk rating' });
		await expect.element(dialog).toBeInTheDocument();
		await dialog.getByRole('combobox').selectOptions('critical');
		const save = dialog.getByRole('button', { name: 'Save override' });
		await dialog.getByRole('textbox').fill('  too short  ');
		await expect.element(save).toBeDisabled();
		await dialog.getByRole('textbox').fill('Adverse media, see case CS-02051');
		await expect.element(save).toBeEnabled();
		await save.click();
		await vi.waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
		expect(patch.mock.calls[0][0]).toBe('/api/customers/C10001');
		expect(JSON.stringify(patch.mock.calls[0][1])).toBe('{"riskOverride":"critical","reason":"Adverse media, see case CS-02051"}');
		await vi.waitFor(() => expect(t.toasts).toContainEqual(expect.objectContaining({ kind: 'success', title: 'Risk rating overridden', message: `${p.customer.name} is now critical risk.` })));
	});

	it('AC3 Freeze asks for a required reason, then PATCHes {accountId, accountStatus: "frozen"}', async () => {
		const p = await open('C10001');
		const acct = p.customer.accounts.find((x) => x.status === 'active')!;
		expect(acct).toBeTruthy();
		const patch = watchPatch(p.customer);
		await tab('Accounts');
		await page.getByRole('row').filter({ hasText: acct.number }).getByRole('button', { name: 'Freeze' }).click();
		await vi.waitFor(() => expect(c.pending).not.toBeNull());
		expect(c.pending!.options).toMatchObject({
			title: 'Freeze account?',
			message: `All debits on ${acct.number} will be blocked until the account is unfrozen.`,
			confirmLabel: 'Freeze account',
			danger: true,
			commentLabel: 'Reason',
			commentRequired: true
		});
		c.resolve(true, 'Suspicious structuring');
		await vi.waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
		expect(patch.mock.calls[0][0]).toBe('/api/customers/C10001');
		expect(JSON.stringify(patch.mock.calls[0][1])).toBe(`{"accountId":"${acct.id}","accountStatus":"frozen"}`);
		await vi.waitFor(() => expect(t.toasts).toContainEqual(expect.objectContaining({ kind: 'success', title: 'Account frozen', message: acct.number })));
	});

	it('AC3 Unfreeze asks without a required reason, then PATCHes {accountId, accountStatus: "active"}; Cancel sends none', async () => {
		let acct!: Account;
		const p = await open('C10001', (x) => {
			acct = x.customer.accounts[0];
			acct.status = 'frozen';
		});
		const patch = watchPatch(p.customer);
		await tab('Accounts');
		const button = page.getByRole('row').filter({ hasText: acct.number }).getByRole('button', { name: 'Unfreeze' });

		await button.click();
		await vi.waitFor(() => expect(c.pending).not.toBeNull());
		c.resolve(false);
		await new Promise((r) => setTimeout(r, 50));
		expect(patch).not.toHaveBeenCalled();

		await button.click();
		await vi.waitFor(() => expect(c.pending).not.toBeNull());
		expect(c.pending!.options).toMatchObject({
			title: 'Unfreeze account?',
			message: `${acct.number} will return to active status.`,
			confirmLabel: 'Unfreeze',
			danger: false,
			commentLabel: 'Reason',
			commentRequired: false
		});
		c.resolve(true);
		await vi.waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
		expect(JSON.stringify(patch.mock.calls[0][1])).toBe(`{"accountId":"${acct.id}","accountStatus":"active"}`);
		await vi.waitFor(() => expect(t.toasts).toContainEqual(expect.objectContaining({ kind: 'success', title: 'Account unfrozen', message: acct.number })));
	});
});
