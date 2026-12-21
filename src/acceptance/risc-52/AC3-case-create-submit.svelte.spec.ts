// RISC-52 AC3, the page part, in Chromium: "Create case" sends the old create request for the person's choices, sends
// nothing while any rule fails and then shows every failing message, and after a create toasts and opens the case
// (old case-create.component.ts lines 104-119, html lines 55-88). The services are stubs (harness.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { toast } from '../../lib/core/services/toast.svelte';
import { customer, alert, user } from './modules';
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

const MESSAGES = ['Select the customer under investigation.', 'Title must be 8–120 characters.', 'Provide at least 20 characters describing the concern.'];

beforeEach(() => {
	reset();
	stub.users = [user('U002', 'investigator'), user('U004', 'investigator'), user('U009', 'analyst')];
});
afterEach(() => vi.restoreAllMocks());

/** Chooses James Rossi through the search, as the e2e spec does, and settles his open alerts. */
async function chooseJames(alerts = [alert('AL-00051', 1200), alert('AL-00052', 300)]) {
	await page.getByPlaceholder('Search by name or customer ID…').fill('C10063');
	await expect.poll(() => stub.searches.length).toBe(1);
	stub.searches[0]!.resolve(paged([customer()]));
	await page.getByRole('button', { name: /James Rossi/ }).click();
	await expect.poll(() => stub.alertLoads.length).toBe(1);
	stub.alertLoads[0]!.resolve(paged(alerts));
	await expect.element(page.getByRole('checkbox', { name: /AL-00051/ })).toBeInTheDocument();
}

async function fillDetails(assignee: string) {
	await page.getByLabelText('Title *', { exact: false }).fill('Repeated large cash deposits');
	await page.getByLabelText('Case type', { exact: false }).selectOptions('aml');
	await page.getByLabelText('Priority', { exact: false }).selectOptions('high');
	await expect.element(page.getByRole('option', { name: 'User U004' })).toBeInTheDocument();
	await page.getByLabelText('Investigator', { exact: false }).selectOptions(assignee);
	await page.getByLabelText('Summary of concern *', { exact: false }).fill('Customer deposited cash above reporting thresholds on several occasions.');
}

describe('AC3 nothing is sent while a rule fails', () => {
	it('AC3 an untouched form: "Create case" sends nothing and shows the three messages', async () => {
		await render(Page);
		for (const m of MESSAGES) await expect.element(page.getByText(m)).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Create case' }).click();
		for (const m of MESSAGES) await expect.element(page.getByText(m)).toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 the e2e spec\'s short values: nothing sent, every message shown', async () => {
		await render(Page);
		await page.getByLabelText('Title *', { exact: false }).fill('short');
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('too short');
		await page.getByRole('button', { name: 'Create case' }).click();
		for (const m of MESSAGES) await expect.element(page.getByText(m)).toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});

	it('AC3 one rule failing (a 19-character summary) still sends nothing', async () => {
		await render(Page);
		await chooseJames();
		await fillDetails('U004');
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('x'.repeat(19));
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.element(page.getByText(MESSAGES[2]!)).toBeInTheDocument();
		await settle();
		expect(stub.creates).toHaveLength(0);
	});
});

describe('AC3 the old create request', () => {
	it('AC3 the e2e spec\'s choices send the old body, assigneeId last, no search text', async () => {
		await render(Page);
		await chooseJames();
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await fillDetails('U004');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		expect(JSON.stringify(stub.creates[0]!.query)).toBe(
			'{"customerId":"C10063","title":"Repeated large cash deposits","type":"aml","priority":"high","summary":"Customer deposited cash above reporting thresholds on several occasions.","alertIds":["AL-00051"],"assigneeId":"U004"}'
		);
	});

	it('AC3 "Team queue" leaves assigneeId out; no alert linked sends []', async () => {
		await render(Page);
		await chooseJames();
		await fillDetails('');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		const body = stub.creates[0]!.query;
		expect('assigneeId' in body ? body['assigneeId'] : undefined).toBeUndefined();
		expect(JSON.stringify(body)).toBe(
			'{"customerId":"C10063","title":"Repeated large cash deposits","type":"aml","priority":"high","summary":"Customer deposited cash above reporting thresholds on several occasions.","alertIds":[]}'
		);
	});

	it('AC3 while sending the button reads "Creating…" and is disabled; success toasts and opens the case', async () => {
		const success = vi.spyOn(toast, 'success');
		await render(Page);
		await chooseJames();
		await fillDetails('U004');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		await expect.element(page.getByRole('button', { name: 'Creating…' })).toBeDisabled();
		stub.creates[0]!.resolve({ id: 'CS-02056' });
		await expect.poll(() => stub.goto.mock.calls.length).toBe(1);
		expect(stub.goto).toHaveBeenCalledWith('/cases/CS-02056');
		expect(success).toHaveBeenCalledWith('Case created', 'CS-02056 has been opened.');
	});

	it('AC3 a failed create brings the button back and keeps the form as typed', async () => {
		await render(Page);
		await chooseJames();
		await fillDetails('U004');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		stub.creates[0]!.reject(new Error('Action failed'));
		await expect.element(page.getByRole('button', { name: 'Create case' })).toBeEnabled();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('Repeated large cash deposits');
		expect(stub.goto).not.toHaveBeenCalled();
	});
});

