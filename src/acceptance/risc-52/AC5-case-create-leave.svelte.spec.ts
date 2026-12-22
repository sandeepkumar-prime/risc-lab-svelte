// RISC-52 AC5, in Chromium: leaving the page is held (and "Discard unsaved changes?" asked, by RISC-11's confirmLeave)
// after the person typed in any field, the customer search included, changed a select or ticked an alert; not when
// nothing was edited (choosing a suggestion, "Change", the ?customerId= preset and the title prefill are the page's
// own patches), and not after the case is created (old case-create.component.ts hasUnsavedChanges, lines 70-72:
// form.dirty && !saved). The navigation SvelteKit would hand beforeNavigate is built by hand (harness.ts); the
// dialog itself, Cancel and Discard are the e2e spec in AC1 and RISC-11's AC4 tests.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { alert, customer, user } from './modules';
import { navigateAway, paged, reset, settle, stub } from './harness';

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

beforeEach(() => {
	reset();
	stub.users = [user('U004', 'investigator')];
});
afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

/** Opens the page with ?customerId=C10063 preset and its open alerts loaded: no edit by the person. */
async function preset() {
	stub.url = new URL('http://localhost/cases/new?customerId=C10063');
	await render(Page);
	await expect.poll(() => stub.profiles.length).toBe(1);
	stub.profiles[0]!.resolve({ customer: customer() });
	await expect.poll(() => stub.alertLoads.length).toBe(1);
	stub.alertLoads[0]!.resolve(paged([alert('AL-00051', 1200)]));
	await expect.element(page.getByRole('checkbox', { name: /AL-00051/ })).toBeInTheDocument();
}

describe('AC5 no edit, no question', () => {
	it('AC5 an untouched page lets the person leave', async () => {
		await render(Page);
		await expect.element(page.getByRole('button', { name: 'Create case' })).toBeInTheDocument();
		expect(stub.navigation.length).toBeGreaterThan(0);
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC5 the preset and its title prefill are not edits', async () => {
		await preset();
		await expect.element(page.getByLabelText('Title *', { exact: false })).toHaveValue('James Rossi – ');
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC5 "Change" after the preset is not an edit', async () => {
		await preset();
		await page.getByRole('button', { name: 'Change' }).click();
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC5 focusing and leaving a field without typing is not an edit', async () => {
		await render(Page);
		await page.getByLabelText('Title *', { exact: false }).click();
		await page.getByLabelText('Summary of concern *', { exact: false }).click();
		await settle();
		expect(navigateAway().cancelled).toBe(false);
	});
});

describe('AC5 any edit by the person holds the navigation', () => {
	const edits: [string, () => Promise<void>][] = [
		['typing in the customer search', () => page.getByPlaceholder('Search by name or customer ID…').fill('Ja')],
		['typing a title', () => page.getByLabelText('Title *', { exact: false }).fill('Something worth keeping')],
		['typing a summary', () => page.getByLabelText('Summary of concern *', { exact: false }).fill('x')],
		['changing the case type', () => page.getByLabelText('Case type', { exact: false }).selectOptions('fraud')],
		['changing the priority', () => page.getByLabelText('Priority', { exact: false }).selectOptions('low')],
		[
			'choosing an investigator',
			async () => {
				await expect.element(page.getByRole('option', { name: 'User U004' })).toBeInTheDocument();
				await page.getByLabelText('Investigator', { exact: false }).selectOptions('U004');
			}
		]
	];
	it.each(edits)('AC5 %s', async (_name, edit) => {
		await render(Page);
		await expect.element(page.getByRole('button', { name: 'Create case' })).toBeInTheDocument();
		await edit();
		await settle();
		expect(navigateAway().cancelled).toBe(true);
	});

	it('AC5 ticking an alert (after the preset)', async () => {
		await preset();
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await settle();
		expect(navigateAway().cancelled).toBe(true);
	});

	it('AC5 an edit stays an edit after "Change" and after undoing it', async () => {
		await preset();
		await page.getByLabelText('Title *', { exact: false }).fill('James Rossi – x');
		await page.getByLabelText('Title *', { exact: false }).fill('James Rossi – ');
		await page.getByRole('button', { name: 'Change' }).click();
		await settle();
		expect(navigateAway().cancelled).toBe(true);
	});
});

describe('AC5 after the case is created', () => {
	it('AC5 leaving is not held once the create succeeded', async () => {
		await preset();
		await page.getByLabelText('Title *', { exact: false }).fill('Repeated large cash deposits');
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('Customer deposited cash above reporting thresholds on several occasions.');
		expect(navigateAway().cancelled).toBe(true);
		confirm.resolve(false);
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		stub.creates[0]!.resolve({ id: 'CS-02056' });
		await expect.poll(() => stub.goto.mock.calls.length).toBe(1);
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC5 a failed create keeps the guard', async () => {
		await preset();
		await page.getByLabelText('Title *', { exact: false }).fill('Repeated large cash deposits');
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('Customer deposited cash above reporting thresholds on several occasions.');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		stub.creates[0]!.reject(new Error('Action failed'));
		await expect.element(page.getByRole('button', { name: 'Create case' })).toBeEnabled();
		expect(navigateAway().cancelled).toBe(true);
	});
});
