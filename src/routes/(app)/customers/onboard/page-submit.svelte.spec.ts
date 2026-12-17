// RISC-13, after the sixth review: the wizard's submit and "Onboard another", in Chromium. The old submit()
// marked every field touched and stopped when the form was invalid; the old startOver() reset the form, so a
// fresh wizard shows no errors. The customer service is a stub: the e-mail lookup finds no one, onboard answers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import type { Country, Customer, ListQuery, OnboardingResult, Paged } from '../../../../lib/core/models';

const onboard = vi.hoisted(() => vi.fn());

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn() }));
vi.mock('../../../../lib/core/services/customer', () => ({
	customers: {
		list: (_query: ListQuery) => Promise.resolve({ items: [], total: 0, page: 1, pageSize: 5 } as unknown as Paged<Customer>),
		onboard
	}
}));
vi.mock('../../../../lib/core/reference', async (importOriginal) => {
	const real = await importOriginal<typeof import('../../../../lib/core/reference')>();
	const gb: Country = { code: 'GB', name: 'United Kingdom', region: 'Europe' };
	return { ...real, referenceData: { countries: () => Promise.resolve([gb]) } };
});

import Page from './+page.svelte';

const RESULT = {
	customer: { id: 'C10141', name: 'Hannah Whitcombe', riskScore: 12, riskLevel: 'low' },
	screening: [],
	decision: 'approved'
} as unknown as OnboardingResult;

afterEach(() => {
	vi.useRealTimers();
	onboard.mockReset();
});

const continueButton = () => page.getByRole('button', { name: /Continue/ });

/** Fills the three steps with the old spec's clean applicant and stops on Review. */
async function fillToReview(dob: string): Promise<void> {
	await page.getByLabelText(/Full legal name/).fill('Hannah Whitcombe');
	await page.getByLabelText(/Date of birth/).fill(dob);
	await expect.element(page.getByRole('option', { name: /United Kingdom/ })).toBeInTheDocument();
	await page.getByLabelText(/Country of residence/).selectOptions('GB');
	await page.getByLabelText(/^Phone/).fill('+44 20 7946 0000');
	await page.getByLabelText(/Residential address/).fill('12 Elm Street, London');
	await page.getByLabelText(/^Email/).fill('hannah.whitcombe@example.com');
	await continueButton().click();

	await expect.element(page.getByRole('heading', { name: 'Expected relationship' })).toBeInTheDocument();
	await page.getByLabelText(/Employer industry/).selectOptions('Retail');
	await page.getByLabelText(/^Occupation/).selectOptions('Teacher');
	await continueButton().click();

	await expect.element(page.getByRole('heading', { name: 'Documents & account' })).toBeInTheDocument();
	await page.getByLabelText('Passport or national ID').click();
	await page.getByLabelText('Proof of address (≤ 3 months)').click();
	await page.getByLabelText(/Customer consents to screening/).click();
	await continueButton().click();

	await expect.element(page.getByRole('heading', { name: 'Review & submit' })).toBeInTheDocument();
}

describe('AC3 the wizard submit and Onboard another', () => {
	it('AC3 "Onboard another" opens a fresh wizard with no errors shown', async () => {
		onboard.mockResolvedValue(RESULT);
		await render(Page);

		// Continue on the empty identity step marks its fields touched, so their errors show.
		await continueButton().click();
		await expect.element(page.getByText('Enter 3–120 characters.')).toBeInTheDocument();
		await expect.element(page.getByText('Date of birth is required.')).toBeInTheDocument();

		await fillToReview('1985-04-12');
		await page.getByRole('button', { name: 'Screen & onboard' }).click();
		await expect.element(page.getByRole('heading', { name: 'Customer onboarded' })).toBeInTheDocument();
		expect(onboard).toHaveBeenCalledTimes(1);

		await page.getByRole('button', { name: 'Onboard another' }).click();
		await expect.element(page.getByRole('heading', { name: 'Who is the customer?' })).toBeInTheDocument();
		await expect.element(page.getByLabelText(/Full legal name/)).toHaveValue('');
		expect(document.querySelectorAll('.field__error')).toHaveLength(0);
	});

	it('AC3 an invalid form is not sent on submit', async () => {
		// Only Date is faked. A date of birth of 2008-12-14 is 18.005 of the old app's 365.25-day years at
		// 2026-12-16 noon (an adult) and 17.997 at 2026-12-13 noon (a minor), so the form reaches Review valid
		// and is invalid when "Screen & onboard" is pressed. The UI offers no other way to reach Review invalid.
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-12-16T12:00:00Z'));
		onboard.mockResolvedValue(RESULT);
		await render(Page);

		await fillToReview('2008-12-14');
		vi.setSystemTime(new Date('2026-12-13T12:00:00Z'));
		await page.getByRole('button', { name: 'Screen & onboard' }).click();

		await new Promise((resolve) => setTimeout(resolve, 200));
		expect(onboard).not.toHaveBeenCalled();
		await expect.element(page.getByRole('heading', { name: 'Review & submit' })).toBeInTheDocument();
		await expect.element(page.getByRole('heading', { name: 'Customer onboarded' })).not.toBeInTheDocument();
	});
});
