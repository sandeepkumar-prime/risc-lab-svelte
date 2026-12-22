// RISC-52 AC3, the submit guards one at a time, in Chromium: each rule alone stops the request (the blind review's
// first finding: no test submitted with only the customer missing), the boundaries that pass, the selects the person
// changes reach the body, "Creating…" holds a second submit, and the form's other controls (Cancel, the title's limit,
// the summary's count). Old case-create.component.ts lines 104-119, html lines 55-88. The services are stubs (harness.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { alert, customer, user } from './modules';
import { paged, reset, settle, stub } from './harness';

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
const VALID_TITLE = 'Repeated large cash deposits';
const VALID_SUMMARY = 'Customer deposited cash above reporting thresholds on several occasions.';

beforeEach(() => {
	reset();
	stub.users = [user('U004', 'investigator')];
});
afterEach(() => vi.restoreAllMocks());

const title = () => page.getByLabelText('Title *', { exact: false });
const summary = () => page.getByLabelText('Summary of concern *', { exact: false });
const create = () => page.getByRole('button', { name: 'Create case' });

async function chooseJames() {
	await page.getByPlaceholder('Search by name or customer ID…').fill('C10063');
	await expect.poll(() => stub.searches.length).toBe(1);
	stub.searches[0]!.resolve(paged([customer()]));
	await page.getByRole('button', { name: /James Rossi/ }).click();
	await expect.poll(() => stub.alertLoads.length).toBe(1);
	stub.alertLoads[0]!.resolve(paged([alert('AL-00051', 1200)]));
	await expect.element(page.getByRole('checkbox', { name: /AL-00051/ })).toBeInTheDocument();
}

describe('AC3 each rule alone sends nothing', () => {
	it('AC3 only the customer missing (title and summary valid): nothing sent, only the customer message', async () => {
		await render(Page);
		await title().fill(VALID_TITLE);
		await summary().fill(VALID_SUMMARY);
		await create().click();
		await expect.element(page.getByText(CUSTOMER_MSG)).toBeInTheDocument();
		await expect.element(page.getByText(TITLE_MSG)).not.toBeInTheDocument();
		await expect.element(page.getByText(SUMMARY_MSG)).not.toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 only the customer missing, after "Change" (title and summary valid): nothing sent', async () => {
		await render(Page);
		await chooseJames();
		await title().fill(VALID_TITLE);
		await summary().fill(VALID_SUMMARY);
		await page.getByRole('button', { name: 'Change' }).click();
		await create().click();
		await expect.element(page.getByText(CUSTOMER_MSG)).toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 only the title failing (7 characters; customer and summary valid): nothing sent, only the title message', async () => {
		await render(Page);
		await chooseJames();
		await title().fill('x'.repeat(7));
		await summary().fill(VALID_SUMMARY);
		await create().click();
		await expect.element(page.getByText(TITLE_MSG)).toBeInTheDocument();
		await expect.element(page.getByText(CUSTOMER_MSG)).not.toBeInTheDocument();
		await expect.element(page.getByText(SUMMARY_MSG)).not.toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 only the title empty (customer and summary valid): nothing sent', async () => {
		await render(Page);
		await chooseJames();
		await title().fill('');
		await summary().fill(VALID_SUMMARY);
		await create().click();
		await expect.element(page.getByText(TITLE_MSG)).toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 only the summary empty (customer and title valid): nothing sent, only the summary message', async () => {
		await render(Page);
		await chooseJames();
		await title().fill(VALID_TITLE);
		await create().click();
		await expect.element(page.getByText(SUMMARY_MSG)).toBeInTheDocument();
		await expect.element(page.getByText(TITLE_MSG)).not.toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});
});

describe('AC3 what passes and what is sent', () => {
	it('AC3 the shortest valid values (an 8-character title, a 20-character summary) are sent', async () => {
		await render(Page);
		await chooseJames();
		await title().fill('x'.repeat(8));
		await summary().fill('y'.repeat(20));
		await create().click();
		await expect.poll(() => stub.creates.length).toBe(1);
		expect(stub.creates[0]!.query).toMatchObject({ title: 'x'.repeat(8), summary: 'y'.repeat(20) });
	});

	it('AC3 the case type, priority and investigator the person picks are what is sent', async () => {
		await render(Page);
		await chooseJames();
		await title().fill(VALID_TITLE);
		await page.getByLabelText('Case type', { exact: false }).selectOptions('fraud');
		await page.getByLabelText('Priority', { exact: false }).selectOptions('low');
		await expect.element(page.getByRole('option', { name: 'User U004' })).toBeInTheDocument();
		await page.getByLabelText('Investigator', { exact: false }).selectOptions('U004');
		await summary().fill(VALID_SUMMARY);
		await create().click();
		await expect.poll(() => stub.creates.length).toBe(1);
		expect(stub.creates[0]!.query).toMatchObject({ customerId: 'C10063', type: 'fraud', priority: 'low', assigneeId: 'U004' });
	});

	it('AC3 while "Creating…", Enter in a field sends no second request', async () => {
		await render(Page);
		await chooseJames();
		await title().fill(VALID_TITLE);
		await summary().fill(VALID_SUMMARY);
		await create().click();
		await expect.poll(() => stub.creates.length).toBe(1);
		await expect.element(page.getByRole('button', { name: 'Creating…' })).toBeDisabled();
		await title().click();
		await userEvent.keyboard('{Enter}');
		await settle();
		expect(stub.creates).toHaveLength(1);
	});

	it('AC3 before "Creating…", Enter in a field submits the form as "Create case" does', async () => {
		await render(Page);
		await chooseJames();
		await summary().fill(VALID_SUMMARY);
		await title().fill(VALID_TITLE);
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => stub.creates.length).toBe(1);
	});
});

describe('AC3 the form\'s other controls', () => {
	it('AC3 "Cancel" is a link back to the case list, and sends nothing', async () => {
		await render(Page);
		await expect.element(page.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/cases');
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 the title takes at most 120 characters, as the old maxlength did', async () => {
		await render(Page);
		await expect.element(title()).toHaveAttribute('maxlength', '120');
		await title().click();
		await userEvent.keyboard('z'.repeat(125));
		await expect.element(title()).toHaveValue('z'.repeat(120));
	});

	it('AC3 the summary\'s hint counts its characters', async () => {
		await render(Page);
		await expect.element(page.getByText('0 characters (min 20)')).toBeInTheDocument();
		await summary().fill('Twelve chars');
		await expect.element(page.getByText('12 characters (min 20)')).toBeInTheDocument();
	});
});
