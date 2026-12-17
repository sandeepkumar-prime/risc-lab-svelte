// RISC-13, after review: the wizard's step tabs wait for the e-mail lookup, in Chromium. In the old wizard a
// step group with a running async check was pending, not valid, so its goTo refused every step past identity
// until the lookup ended. The customer service is a stub whose answer the test settles by hand.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import type { Country, Customer, ListQuery, Paged } from '../../../../lib/core/models';

const lookups = vi.hoisted(() => [] as ((v: Paged<Customer>) => void)[]);

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn() }));
vi.mock('../../../../lib/core/services/customer', () => ({
	customers: {
		list: (_query: ListQuery) => new Promise<Paged<Customer>>((resolve) => lookups.push(resolve)),
		onboard: vi.fn()
	}
}));
vi.mock('../../../../lib/core/reference', async (importOriginal) => {
	const real = await importOriginal<typeof import('../../../../lib/core/reference')>();
	const gb: Country = { code: 'GB', name: 'United Kingdom', region: 'Europe' };
	return { ...real, referenceData: { countries: () => Promise.resolve([gb]) } };
});

import Page from './+page.svelte';

afterEach(() => {
	lookups.length = 0;
});

describe('AC3 the step tabs wait for the e-mail lookup', () => {
	it('AC3 a step past identity is refused while the lookup runs, and allowed once it ends', async () => {
		await render(Page);
		await page.getByLabelText('Full legal name *').fill('Hannah Whitcombe');
		await page.getByLabelText('Date of birth *').fill('1985-04-12');
		await expect.element(page.getByRole('option', { name: /United Kingdom/ })).toBeInTheDocument();
		await page.getByLabelText(/Country of residence/).selectOptions('GB');
		await page.getByLabelText('Phone *').fill('+44 20 7946 0000');
		await page.getByLabelText('Residential address *').fill('12 Elm Street, London');
		await page.getByLabelText('Email *').fill('hannah.whitcombe@example.com');

		const identity = page.getByRole('heading', { name: 'Who is the customer?' });
		const profile = page.getByRole('heading', { name: 'Expected relationship' });
		const tab = page.getByRole('button', { name: /Business profile/ });

		// Before the lookup is sent (the 400 ms wait) and after, while its answer is on its way.
		await tab.click();
		await expect.element(identity).toBeInTheDocument();
		await expect.poll(() => lookups.length).toBe(1);
		await tab.click();
		await expect.element(identity).toBeInTheDocument();
		await expect.element(profile).not.toBeInTheDocument();

		lookups[0]({ items: [], total: 0, page: 1, pageSize: 5 } as unknown as Paged<Customer>);
		await expect.element(page.getByText('Checking for existing customers…')).not.toBeInTheDocument();
		await tab.click();
		await expect.element(profile).toBeInTheDocument();
	});
});
