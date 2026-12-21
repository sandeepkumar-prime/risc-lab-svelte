// RISC-52 AC4, the page part, in Chromium: choosing a customer (search or ?customerId=), its open alerts, "Change",
// the investigator choices, the linked count and amount, when each message shows, and the search's timing (old
// case-create.component.ts lines 48-98 and html 1-56). The services are stubs (harness.ts); the search timing runs
// on fake timers (setTimeout and clearTimeout only), with input events dispatched by hand.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { countryName, money } from '../../lib/format';
import { alert, customer, user } from './modules';
import { paged, reset, searchBox, settle, stub, suggestionButtons, type } from './harness';

vi.mock('$app/navigation', async () => (await import('./harness')).services.navigation);
vi.mock('$app/state', async () => (await import('./harness')).services.state);
vi.mock('../../lib/core/services/customer', async () => ({ customers: (await import('./harness')).services.customers }));
vi.mock('../../lib/core/services/alerts', async () => ({ alerts: (await import('./harness')).services.alerts }));
vi.mock('../../lib/core/services/cases', async () => ({ cases: (await import('./harness')).services.cases }));
vi.mock('../../lib/core/reference', async (importOriginal) => ({
	...(await importOriginal<object>()),
	referenceData: (await import('./harness')).services.referenceData
}));

import Page from '../../routes/(app)/cases/new/+page.svelte';

const CUSTOMER_MSG = 'Select the customer under investigation.';
const TITLE_MSG = 'Title must be 8–120 characters.';
const SUMMARY_MSG = 'Provide at least 20 characters describing the concern.';

beforeEach(() => reset());
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

async function search(text: string) {
	const before = stub.searches.length;
	await page.getByPlaceholder('Search by name or customer ID…').fill(text);
	await expect.poll(() => stub.searches.length).toBeGreaterThan(before);
	return stub.searches[stub.searches.length - 1]!;
}

async function choose(c = customer(), alerts = [alert('AL-00051', 1200), alert('AL-00052', 300.4)]) {
	(await search(c.id)).resolve(paged([c]));
	const loads = stub.alertLoads.length;
	await page.getByRole('button', { name: new RegExp(c.name) }).click();
	await expect.poll(() => stub.alertLoads.length).toBeGreaterThan(loads);
	stub.alertLoads[stub.alertLoads.length - 1]!.resolve(paged(alerts));
	await settle();
}

describe('AC4 choosing a customer', () => {
	it('AC4 sets priority and type, prefills the title, shows the customer and loads its open alerts (up to 50)', async () => {
		await render(Page);
		await choose(customer({ riskLevel: 'critical', sanctionsHit: true }));
		expect(stub.alertLoads[0]!.query).toEqual({ customerId: 'C10063', status: 'open', pageSize: 50 });
		await expect.element(page.getByLabelText('Priority', { exact: false })).toHaveValue('critical');
		await expect.element(page.getByLabelText('Case type', { exact: false })).toHaveValue('sanctions');
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('James Rossi – ');
		await expect.element(page.getByText(`C10063 · Retail · ${countryName('IT')}`)).toBeInTheDocument();
		await expect.element(page.getByRole('checkbox', { name: /AL-00051/ })).not.toBeChecked();
		await expect.element(page.getByRole('checkbox', { name: /AL-00052/ })).toBeInTheDocument();
		await expect.element(page.getByText(`Link open alerts (0 selected · ${money(0)})`)).toBeInTheDocument();
		expect(searchBox()).toBeNull();
	});

	it('AC4 a typed title is kept when a customer is chosen', async () => {
		await render(Page);
		await page.getByLabelText('Title *', { exact: false }).fill('My own title here');
		await choose();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('My own title here');
	});

	it('AC4 the linked count and amount follow the ticks', async () => {
		await render(Page);
		await choose();
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await page.getByRole('checkbox', { name: /AL-00052/ }).click();
		await expect.element(page.getByText(`Link open alerts (2 selected · ${money(1500.4)})`)).toBeInTheDocument();
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await expect.element(page.getByText(`Link open alerts (1 selected · ${money(300.4)})`)).toBeInTheDocument();
	});

	it('AC4 a customer with no open alerts, and a failed alert load, show "This customer has no open alerts."', async () => {
		await render(Page);
		await choose(customer(), []);
		await expect.element(page.getByText('This customer has no open alerts.')).toBeInTheDocument();
		await page.getByRole('button', { name: 'Change' }).click();
		(await search('C10064')).resolve(paged([customer({ id: 'C10064', name: 'Maria Lopez' })]));
		await page.getByRole('button', { name: /Maria Lopez/ }).click();
		await expect.poll(() => stub.alertLoads.length).toBe(2);
		stub.alertLoads[1]!.reject(new Error('down'));
		await expect.element(page.getByText('This customer has no open alerts.')).toBeInTheDocument();
	});

	it('AC4 "Change" clears the customer and its alerts and brings back an empty search', async () => {
		await render(Page);
		await choose();
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await page.getByRole('button', { name: 'Change' }).click();
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toHaveValue('');
		await expect.element(page.getByRole('checkbox', { name: /AL-00051/ })).not.toBeInTheDocument();
		await expect.element(page.getByText(/Link open alerts/)).not.toBeInTheDocument();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('James Rossi – ');
	});

	it('AC4 ?customerId= preselects that customer', async () => {
		stub.url = new URL('http://localhost/cases/new?customerId=C10001');
		await render(Page);
		await expect.poll(() => stub.profiles.length).toBe(1);
		expect(stub.profiles[0]!.query).toBe('C10001');
		stub.profiles[0]!.resolve({ customer: customer({ id: 'C10001', name: 'Arash Fernandez', riskLevel: 'low' }) });
		await expect.element(page.getByText('Arash Fernandez', { exact: true })).toBeInTheDocument();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('Arash Fernandez – ');
		await expect.element(page.getByLabelText('Priority', { exact: false })).toHaveValue('low');
		await expect.poll(() => stub.alertLoads.length).toBe(1);
		expect(stub.alertLoads[0]!.query).toEqual({ customerId: 'C10001', status: 'open', pageSize: 50 });
	});

	it('AC4 a failed preset read leaves the empty form', async () => {
		stub.url = new URL('http://localhost/cases/new?customerId=C99999');
		await render(Page);
		await expect.poll(() => stub.profiles.length).toBe(1);
		stub.profiles[0]!.reject(new Error('not found'));
		await settle();
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('');
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
	});
});

describe('AC4 the investigator choices', () => {
	it('AC4 "Team queue" first, then the active investigators and compliance officers', async () => {
		stub.users = [user('U001', 'analyst'), user('U002', 'investigator'), user('U003', 'compliance_officer'), user('U004', 'investigator', false), user('U005', 'admin')];
		await render(Page);
		await expect.element(page.getByRole('option', { name: 'User U003' })).toBeInTheDocument();
		const options = [...document.querySelectorAll<HTMLOptionElement>('select')]
			.find((s) => s.closest('label')?.textContent?.includes('Investigator'))!
			.querySelectorAll('option');
		expect([...options].map((o) => [o.value, o.textContent?.trim()])).toEqual([
			['', 'Team queue'],
			['U002', 'User U002'],
			['U003', 'User U003']
		]);
	});
});

describe('AC4 when the messages show', () => {
	it('AC4 title and summary: not at first, then once the field loses focus', async () => {
		await render(Page);
		await expect.element(page.getByText(TITLE_MSG)).not.toBeInTheDocument();
		await page.getByLabelText('Title *', { exact: false }).click();
		await page.getByLabelText('Summary of concern *', { exact: false }).click();
		await expect.element(page.getByText(TITLE_MSG)).toBeInTheDocument();
		await expect.element(page.getByText(SUMMARY_MSG)).not.toBeInTheDocument();
		await page.getByLabelText('Title *', { exact: false }).click();
		await expect.element(page.getByText(SUMMARY_MSG)).toBeInTheDocument();
	});

	it('AC4 title and summary: once edited, before leaving the field; gone once valid', async () => {
		await render(Page);
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('short');
		await expect.element(page.getByText(SUMMARY_MSG)).toBeInTheDocument();
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('x'.repeat(20));
		await expect.element(page.getByText(SUMMARY_MSG)).not.toBeInTheDocument();
		await expect.element(page.getByText('20 characters (min 20)')).toBeInTheDocument();
	});

	it('AC4 the title: once edited, before leaving the field; gone once valid', async () => {
		await render(Page);
		const title = page.getByLabelText('Title *', { exact: false });
		await title.fill('short');
		await expect.element(title).toHaveFocus();
		await expect.element(page.getByText(TITLE_MSG)).toBeInTheDocument();
		await title.fill('Structuring review');
		await expect.element(page.getByText(TITLE_MSG)).not.toBeInTheDocument();
	});

	it('AC4 the customer: not after leaving the search box, but after "Create case"', async () => {
		await render(Page);
		await page.getByPlaceholder('Search by name or customer ID…').fill('x');
		await page.getByLabelText('Title *', { exact: false }).click();
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
		// Leave the title first: its message appears on blur and moves the button, so a click that blurs it would miss.
		await page.getByRole('heading', { name: 'Case details' }).click();
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.element(page.getByText(CUSTOMER_MSG)).toBeInTheDocument();
	});

	it('AC4 the customer: once "Create case" was pressed, again after "Change" until a customer is chosen', async () => {
		await render(Page);
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.element(page.getByText(CUSTOMER_MSG)).toBeInTheDocument();
		await choose();
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Change' }).click();
		await expect.element(page.getByText(CUSTOMER_MSG)).toBeInTheDocument();
		// Another text: typing the same one within 250 ms of "Change" asks nothing (the old debounce and distinctUntilChanged).
		await choose(customer({ id: 'C10064', name: 'Maria Lopez' }));
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
	});

	it('AC4 the customer: "Change" before any "Create case" shows no message (the customer control is untouched)', async () => {
		await render(Page);
		await choose();
		await page.getByRole('button', { name: 'Change' }).click();
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		await settle();
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
	});
});

describe('AC4 the customer search', () => {
	async function start() {
		await render(Page);
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		return searchBox()!;
	}

	it('AC4 asked 250 ms after the last keystroke, for at most six', async () => {
		const box = await start();
		type(box, 'Ja');
		vi.advanceTimersByTime(200);
		type(box, 'Jam');
		vi.advanceTimersByTime(249);
		await settle();
		expect(stub.searches).toHaveLength(0);
		vi.advanceTimersByTime(1);
		await settle();
		expect(stub.searches.map((s) => s.query)).toEqual([{ q: 'Jam', pageSize: 6 }]);
	});

	it('AC4 nothing asked under two characters', async () => {
		const box = await start();
		type(box, ' J ');
		vi.advanceTimersByTime(300);
		await settle();
		expect(stub.searches).toHaveLength(0);
	});

	it('AC4 not asked again for an unchanged text', async () => {
		const box = await start();
		type(box, 'Jam');
		vi.advanceTimersByTime(250);
		await settle();
		type(box, 'Jame');
		vi.advanceTimersByTime(100);
		type(box, 'Jam');
		vi.advanceTimersByTime(250);
		await settle();
		expect(stub.searches).toHaveLength(1);
	});

	it('AC4 only the newest answer is shown', async () => {
		const box = await start();
		type(box, 'Jam');
		vi.advanceTimersByTime(250);
		await settle();
		type(box, 'Mar');
		vi.advanceTimersByTime(250);
		await settle();
		expect(stub.searches).toHaveLength(2);
		stub.searches[1]!.resolve(paged([customer({ id: 'C2', name: 'Maria Lopez' })]));
		await settle();
		stub.searches[0]!.resolve(paged([customer({ id: 'C1', name: 'James Rossi' })]));
		await settle();
		expect(suggestionButtons().map((b) => b.textContent)).toEqual([expect.stringContaining('Maria Lopez')]);
	});

	it('AC4 each suggestion shows its risk, name, id and country code', async () => {
		const box = await start();
		type(box, 'Jam');
		vi.advanceTimersByTime(250);
		await settle();
		stub.searches[0]!.resolve(paged([customer(), customer({ id: 'C2', name: 'Jamie Lee', country: 'GB', riskLevel: 'low' })]));
		await settle();
		const texts = suggestionButtons().map((b) => b.textContent?.replace(/\s+/g, ' ').trim());
		expect(texts).toHaveLength(2);
		expect(texts[0]).toMatch(/James Rossi.*C10063 · IT/);
		expect(texts[1]).toMatch(/Jamie Lee.*C2 · GB/);
	});

	it('AC4 a failed search shows no suggestions', async () => {
		const box = await start();
		type(box, 'Jam');
		vi.advanceTimersByTime(250);
		await settle();
		stub.searches[0]!.resolve(paged([customer()]));
		await settle();
		expect(suggestionButtons()).toHaveLength(1);
		type(box, 'Jamx');
		vi.advanceTimersByTime(250);
		await settle();
		stub.searches[1]!.reject(new Error('down'));
		await settle();
		expect(suggestionButtons()).toHaveLength(0);
	});
});
