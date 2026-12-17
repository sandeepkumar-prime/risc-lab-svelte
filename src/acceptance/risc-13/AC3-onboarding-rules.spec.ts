// RISC-13 AC3: the wizard's rules match the old app's (risc-lab cba2465,
// src/app/features/customers/onboarding-wizard.component.ts), shown on the new rules module
// src/lib/customers/onboarding.ts: the adult check, the e-mail-taken check, the documents each customer type
// needs, the resets when the type changes, the field rules, the step rule, and the request sent on submit.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { load, need, ONBOARDING_PATH, type CustomerList, type FieldPath, type OnboardingForm, type OnboardingModule, type ValidationErrors } from './modules';

let mod: OnboardingModule;

beforeAll(async () => {
	mod = await load<OnboardingModule>(ONBOARDING_PATH);
});

afterEach(() => {
	vi.useRealTimers();
});

const codes = (errors: ValidationErrors | undefined) => Object.keys(errors ?? {}).sort();

/** A form that passes every step as an individual (Hannah Whitcombe, the old spec's clean applicant). */
function validIndividual(): OnboardingForm {
	const form = need(mod.initialState, 'initialState')();
	Object.assign(form.identity, {
		name: 'Hannah Whitcombe',
		dob: '1985-04-12',
		country: 'GB',
		email: 'hannah.whitcombe@example.com',
		phone: '+44 20 7946 0000',
		address: '12 Elm Street, London'
	});
	Object.assign(form.profile, { industry: 'Retail', occupation: 'Teacher' });
	for (const doc of need(mod.REQUIRED_DOCS, 'REQUIRED_DOCS').individual) form.documents.received[doc] = true;
	form.documents.consent = true;
	return form;
}

describe('AC3 the documents each customer type needs', () => {
	it('AC3 an individual needs a passport or ID and proof of address; a business three company documents', () => {
		expect(need(mod.REQUIRED_DOCS, 'REQUIRED_DOCS')).toEqual({
			individual: ['passport', 'utility_bill'],
			business: ['incorporation', 'ubo_declaration', 'bank_statement']
		});
	});

	it('AC3 the documents keep the old labels', () => {
		expect(need(mod.DOC_LABEL, 'DOC_LABEL')).toEqual({
			passport: 'Passport or national ID',
			national_id: 'National ID',
			utility_bill: 'Proof of address (≤ 3 months)',
			incorporation: 'Certificate of incorporation',
			ubo_declaration: 'Beneficial ownership (UBO) declaration',
			bank_statement: 'Recent bank statement'
		});
	});

	it('AC3 the documents step is invalid until every required document is ticked', () => {
		const form = validIndividual();
		form.documents.received.utility_bill = false;
		expect(codes(need(mod.fieldErrors, 'fieldErrors')(form)['documents.received'])).toEqual(['missingDocs']);
		form.documents.received.utility_bill = true;
		expect(need(mod.fieldErrors, 'fieldErrors')(form)['documents.received']).toBeNull();
	});
});

describe('AC3 the adult check', () => {
	// Midnight UTC, as a date input's 'YYYY-MM-DD' is read: 18 calendar years back is 6,574 days, 17.9986 of
	// the old app's 365.25-day years.
	const NOW = Date.parse('2026-12-16T00:00:00Z');
	const check = (value: string) => {
		vi.useFakeTimers({ now: NOW });
		return need(mod.adultValidator, 'adultValidator')(18)(value);
	};

	it('AC3 an empty date is left to the required rule', () => {
		expect(check('')).toBeNull();
	});

	it('AC3 a date that cannot be read is an error', () => {
		expect(check('not a date')).toEqual({ date: true });
	});

	it('AC3 a date of birth in the future is an error', () => {
		expect(check('2030-01-01')).toEqual({ future: true });
	});

	it('AC3 a date of birth one day ahead is in the future, and today is a minor of age 0', () => {
		expect(check('2026-12-17')).toEqual({ future: true });
		expect(check('2026-12-16')).toEqual({ minAge: { required: 18, actual: 0 } });
	});

	it('AC3 a minor is an error that names the age reached', () => {
		expect(check('2010-01-01')).toEqual({ minAge: { required: 18, actual: 16 } });
	});

	it('AC3 years are 365.25 days, as in the old app: on the 18th birthday the applicant is still a minor', () => {
		expect(check('2008-12-16')).toEqual({ minAge: { required: 18, actual: 17 } });
		expect(check('2008-12-15')).toBeNull();
	});
});

describe('AC3 the e-mail-taken check', () => {
	function lister(emails: string[] | Error) {
		return vi.fn<CustomerList>(async () => {
			if (emails instanceof Error) throw emails;
			return { items: emails.map((email) => ({ email })) };
		});
	}

	it('AC3 after 400 ms it asks for five customers matching the lower-case address', async () => {
		vi.useFakeTimers();
		const list = lister(['existing@bank.com']);
		const result = need(mod.createEmailCheck, 'createEmailCheck')(list)('Existing@Bank.COM');
		await vi.advanceTimersByTimeAsync(399);
		expect(list).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);
		expect(list).toHaveBeenCalledTimes(1);
		expect(list).toHaveBeenCalledWith({ q: 'existing@bank.com', pageSize: 5 });
		await expect(result).resolves.toEqual({ emailTaken: true });
	});

	it('AC3 an address is taken only on an exact match, case aside', async () => {
		vi.useFakeTimers();
		const check = need(mod.createEmailCheck, 'createEmailCheck')(lister(['Jane.Doe@Example.com', 'jane.doe@example.com.au']));
		const taken = check('jane.doe@example.com');
		await vi.advanceTimersByTimeAsync(400);
		await expect(taken).resolves.toEqual({ emailTaken: true });
		const free = need(mod.createEmailCheck, 'createEmailCheck')(lister(['jane.doe@example.com.au']))('jane.doe@example.com');
		await vi.advanceTimersByTimeAsync(400);
		await expect(free).resolves.toBeNull();
	});

	it('AC3 a failed lookup reads as not taken', async () => {
		vi.useFakeTimers();
		const result = need(mod.createEmailCheck, 'createEmailCheck')(lister(new Error('500')))('someone@example.com');
		await vi.advanceTimersByTimeAsync(400);
		await expect(result).resolves.toBeNull();
	});

	it('AC3 an empty or invalid address is not looked up', async () => {
		vi.useFakeTimers();
		const list = lister(['x@example.com']);
		const check = need(mod.createEmailCheck, 'createEmailCheck')(list);
		const results = [check(''), check('   '), check('not-an-email'), check(' x@example.com ')];
		await vi.advanceTimersByTimeAsync(1000);
		// Each is settled as not taken; the e-mail rule, not this check, reports the bad ones (spaces included).
		for (const result of results) expect(await result).not.toEqual({ emailTaken: true });
		expect(list).not.toHaveBeenCalled();
	});

	it('AC3 a newer value supersedes an older one, waiting or already asked', async () => {
		vi.useFakeTimers();
		const list = lister([]);
		const check = need(mod.createEmailCheck, 'createEmailCheck')(list);
		const first = check('a@example.com');
		await vi.advanceTimersByTimeAsync(200);
		const second = check('b@example.com');
		await vi.advanceTimersByTimeAsync(400);
		expect(list.mock.calls).toEqual([[{ q: 'b@example.com', pageSize: 5 }]]);
		await expect(first).resolves.toBeUndefined();
		await expect(second).resolves.toBeNull();

		let answer!: (r: { items: { email: string }[] }) => void;
		const slow = vi.fn<CustomerList>(() => new Promise((resolve) => (answer = resolve)));
		const slowCheck = need(mod.createEmailCheck, 'createEmailCheck')(slow);
		const asked = slowCheck('c@example.com');
		await vi.advanceTimersByTimeAsync(400);
		expect(slow).toHaveBeenCalledTimes(1);
		const later = slowCheck('d@example.com');
		answer({ items: [{ email: 'c@example.com' }] });
		await expect(asked).resolves.toBeUndefined();
		await vi.advanceTimersByTimeAsync(400);
		answer({ items: [] });
		await expect(later).resolves.toBeNull();
	});
});

describe('AC3 changing the customer type', () => {
	it('AC3 a new wizard opens as the old one did', () => {
		const form = need(mod.initialState, 'initialState')();
		expect(form).toEqual({
			identity: { type: 'individual', name: '', dob: '', country: '', email: '', phone: '', address: '' },
			profile: { segment: 'retail', industry: '', occupation: '', expectedMonthlyVolume: 10000, cashIntensive: false, pep: false, adverseMedia: false },
			documents: { received: { passport: false, utility_bill: false }, accountType: 'checking', currency: 'USD', consent: false }
		});
	});

	it('AC3 a business moves a personal segment to SME, opens a business account and clears the date of birth', () => {
		for (const [from, to] of [['retail', 'sme'], ['private', 'sme'], ['sme', 'sme'], ['corporate', 'corporate']] as const) {
			const form = validIndividual();
			form.profile.segment = from;
			form.documents.accountType = 'savings';
			need(mod.applyType, 'applyType')(form, 'business');
			expect(form.profile.segment, from).toBe(to);
			expect(form.documents.accountType).toBe('business');
			expect(form.identity.dob).toBe('');
		}
	});

	it('AC3 an individual moves a company segment to retail and a business account to checking', () => {
		for (const [from, to] of [['sme', 'retail'], ['corporate', 'retail'], ['private', 'private'], ['retail', 'retail']] as const) {
			const form = validIndividual();
			form.profile.segment = from;
			need(mod.applyType, 'applyType')(form, 'individual');
			expect(form.profile.segment, from).toBe(to);
		}
		const form = validIndividual();
		form.documents.accountType = 'business';
		need(mod.applyType, 'applyType')(form, 'individual');
		expect(form.documents.accountType).toBe('checking');
		form.documents.accountType = 'savings';
		need(mod.applyType, 'applyType')(form, 'individual');
		expect(form.documents.accountType).toBe('savings');
	});

	it('AC3 the document ticks start again for the new type', () => {
		const form = validIndividual();
		need(mod.applyType, 'applyType')(form, 'business');
		expect(form.documents.received).toEqual({ incorporation: false, ubo_declaration: false, bank_statement: false });
		form.documents.received.incorporation = true;
		need(mod.applyType, 'applyType')(form, 'individual');
		expect(form.documents.received).toEqual({ passport: false, utility_bill: false });
	});

	it('AC3 date of birth and occupation are required of an individual only', () => {
		const fieldErrors = need(mod.fieldErrors, 'fieldErrors');
		const form = validIndividual();
		form.identity.dob = '';
		form.profile.occupation = '';
		expect(codes(fieldErrors(form)['identity.dob'])).toEqual(['required']);
		expect(codes(fieldErrors(form)['profile.occupation'])).toEqual(['required']);
		form.identity.type = 'business';
		need(mod.applyType, 'applyType')(form, 'business');
		expect(fieldErrors(form)['identity.dob']).toBeNull();
		expect(fieldErrors(form)['profile.occupation']).toBeNull();
	});
});

describe('AC3 the field rules', () => {
	function errorsOf(path: FieldPath, change: (form: OnboardingForm) => void) {
		const form = validIndividual();
		change(form);
		return codes(need(mod.fieldErrors, 'fieldErrors')(form)[path]);
	}

	it('AC3 a valid applicant has no errors', () => {
		const all = need(mod.fieldErrors, 'fieldErrors')(validIndividual());
		expect(Object.entries(all).filter(([, e]) => e !== null)).toEqual([]);
	});

	it('AC3 the name is required and 3 to 120 characters', () => {
		expect(errorsOf('identity.name', (f) => (f.identity.name = ''))).toEqual(['required']);
		expect(errorsOf('identity.name', (f) => (f.identity.name = 'Al'))).toEqual(['minlength']);
		expect(errorsOf('identity.name', (f) => (f.identity.name = 'x'.repeat(121)))).toEqual(['maxlength']);
		expect(errorsOf('identity.name', (f) => (f.identity.name = 'x'.repeat(120)))).toEqual([]);
	});

	it('AC3 the e-mail is required and must be an address', () => {
		expect(errorsOf('identity.email', (f) => (f.identity.email = ''))).toEqual(['required']);
		expect(errorsOf('identity.email', (f) => (f.identity.email = 'not-an-email'))).toEqual(['email']);
		expect(errorsOf('identity.email', (f) => (f.identity.email = ' jane@example.com '))).toEqual(['email']);
	});

	it('AC3 the phone number is 7 to 20 digits, spaces, brackets or dashes, with an optional plus', () => {
		expect(errorsOf('identity.phone', (f) => (f.identity.phone = ''))).toEqual(['required']);
		expect(errorsOf('identity.phone', (f) => (f.identity.phone = '12345'))).toEqual(['pattern']);
		expect(errorsOf('identity.phone', (f) => (f.identity.phone = '+1 (555) 010-9999'))).toEqual([]);
		expect(errorsOf('identity.phone', (f) => (f.identity.phone = '555-CALL-NOW'))).toEqual(['pattern']);
	});

	it('AC3 the address is at least 8 characters; country, industry and the date of birth are required', () => {
		expect(errorsOf('identity.address', (f) => (f.identity.address = '1 Road'))).toEqual(['minlength']);
		expect(errorsOf('identity.country', (f) => (f.identity.country = ''))).toEqual(['required']);
		expect(errorsOf('profile.industry', (f) => (f.profile.industry = ''))).toEqual(['required']);
		expect(errorsOf('identity.dob', (f) => (f.identity.dob = '2015-06-01'))).toEqual(['minAge']);
	});

	it('AC3 the expected monthly volume is 0 to 100,000,000', () => {
		expect(errorsOf('profile.expectedMonthlyVolume', (f) => (f.profile.expectedMonthlyVolume = 0))).toEqual([]);
		expect(errorsOf('profile.expectedMonthlyVolume', (f) => (f.profile.expectedMonthlyVolume = -1))).toEqual(['min']);
		expect(errorsOf('profile.expectedMonthlyVolume', (f) => (f.profile.expectedMonthlyVolume = 100_000_001))).toEqual(['max']);
	});

	it('AC3 consent must be given', () => {
		expect(errorsOf('documents.consent', (f) => (f.documents.consent = false))).toEqual(['required']);
	});
});

describe('AC3 moving between steps', () => {
	it('AC3 going back or staying is always allowed', () => {
		const canGoTo = need(mod.canGoTo, 'canGoTo');
		const form = need(mod.initialState, 'initialState')();
		expect(canGoTo(form, 2, 0)).toBe(true);
		expect(canGoTo(form, 1, 1)).toBe(true);
	});

	it('AC3 going forward needs every earlier step valid, the e-mail not taken included', () => {
		const canGoTo = need(mod.canGoTo, 'canGoTo');
		const form = validIndividual();
		form.profile.industry = '';
		expect(canGoTo(form, 0, 1)).toBe(true);
		expect(canGoTo(form, 0, 2)).toBe(false);
		expect(canGoTo(form, 0, 1, true)).toBe(false);
		form.profile.industry = 'Retail';
		expect(canGoTo(form, 0, 3)).toBe(true);
		expect(canGoTo(need(mod.initialState, 'initialState')(), 0, 1)).toBe(false);
	});

	it('AC3 a running e-mail lookup refuses every step past identity, but not going back', () => {
		const canGoTo = need(mod.canGoTo, 'canGoTo');
		const form = validIndividual();
		for (const target of [1, 2, 3]) expect(canGoTo(form, 0, target, false, true), `to ${target}`).toBe(false);
		expect(canGoTo(form, 0, 3, false, false)).toBe(true);
		expect(canGoTo(form, 2, 0, false, true)).toBe(true);
	});
});

describe('AC3 the address boundary', () => {
	it('AC3 an address of 7 characters is too short and one of 8 passes', () => {
		const errorsOf = (address: string) => {
			const form = validIndividual();
			form.identity.address = address;
			return codes(need(mod.fieldErrors, 'fieldErrors')(form)['identity.address']);
		};
		expect(errorsOf('1 Elm R')).toEqual(['minlength']);
		expect(errorsOf('1 Elm Rd')).toEqual([]);
	});
});

describe('AC3 the age limit on the form', () => {
	it('AC3 the wizard refuses a 17-year-old and takes an 18-year-old', () => {
		vi.useFakeTimers({ now: Date.parse('2026-12-16T00:00:00Z') });
		const dobErrors = (dob: string) => {
			const form = validIndividual();
			form.identity.dob = dob;
			return need(mod.fieldErrors, 'fieldErrors')(form)['identity.dob'];
		};
		expect(dobErrors('2009-06-01')).toEqual({ minAge: { required: 18, actual: 17 } });
		expect(dobErrors('2008-12-15')).toBeNull();
	});
});

describe('AC3 the field limits at their edges', () => {
	const errorsAt = (path: FieldPath, change: (form: OnboardingForm) => void) => {
		const form = validIndividual();
		change(form);
		return codes(need(mod.fieldErrors, 'fieldErrors')(form)[path]);
	};

	it('AC3 a name of 3 characters passes and one of 2 is too short', () => {
		expect(errorsAt('identity.name', (f) => (f.identity.name = 'Ali'))).toEqual([]);
		expect(errorsAt('identity.name', (f) => (f.identity.name = 'Al'))).toEqual(['minlength']);
	});

	it('AC3 a phone number of 7 or 20 characters passes; 6 or 21 is refused', () => {
		const phone = (value: string) => errorsAt('identity.phone', (f) => (f.identity.phone = value));
		expect(phone('1234567')).toEqual([]);
		expect(phone('1'.repeat(20))).toEqual([]);
		expect(phone('+' + '1'.repeat(20))).toEqual([]);
		expect(phone('123456')).toEqual(['pattern']);
		expect(phone('1'.repeat(21))).toEqual(['pattern']);
	});

	it('AC3 an expected monthly volume of exactly 100,000,000 passes', () => {
		expect(errorsAt('profile.expectedMonthlyVolume', (f) => (f.profile.expectedMonthlyVolume = 100_000_000))).toEqual([]);
		expect(errorsAt('profile.expectedMonthlyVolume', (f) => (f.profile.expectedMonthlyVolume = 100_000_001))).toEqual(['max']);
	});

	it('AC3 an e-mail local part of 64 characters passes and one of 65 is refused', () => {
		const email = (value: string) => errorsAt('identity.email', (f) => (f.identity.email = value));
		expect(email('a'.repeat(64) + '@example.com')).toEqual([]);
		expect(email('a'.repeat(65) + '@example.com')).toEqual(['email']);
	});

	it('AC3 an e-mail of 254 characters passes and one of 255 is refused', () => {
		const email = (value: string) => errorsAt('identity.email', (f) => (f.identity.email = value));
		const address = (lastLabel: number) =>
			'a'.repeat(64) + '@' + 'b'.repeat(63) + '.' + 'c'.repeat(63) + '.' + 'd'.repeat(lastLabel);
		expect(address(61)).toHaveLength(254);
		expect(email(address(61))).toEqual([]);
		expect(address(62)).toHaveLength(255);
		expect(email(address(62))).toEqual(['email']);
	});
});

describe('AC3 the currencies offered', () => {
	it('AC3 the documents step offers the old seven currencies, in the old order', () => {
		expect(need(mod.CURRENCIES, 'CURRENCIES')).toEqual(['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD', 'CHF']);
	});
});

describe('AC3 the declarations on the review step', () => {
	const declared = (change: (form: OnboardingForm) => void) => {
		const form = validIndividual();
		change(form);
		return need(mod.declarations, 'declarations')(form);
	};

	it('AC3 a PEP declares PEP alone', () => {
		expect(declared((f) => (f.profile.pep = true))).toEqual(['PEP']);
	});

	it('AC3 adverse media declares Adverse media alone', () => {
		expect(declared((f) => (f.profile.adverseMedia = true))).toEqual(['Adverse media']);
	});

	it('AC3 a cash-intensive business declares Cash intensive alone', () => {
		expect(declared((f) => (f.profile.cashIntensive = true))).toEqual(['Cash intensive']);
	});

	it('AC3 nothing ticked declares nothing, which the review step shows as None', () => {
		expect(declared(() => {})).toEqual([]);
	});
});

describe('AC3 the request sent on submit', () => {
	it('AC3 an individual sends identity, profile, the ticked documents, account and currency', () => {
		const form = validIndividual();
		form.profile.pep = true;
		expect(need(mod.buildRequest, 'buildRequest')(form)).toEqual({
			type: 'individual',
			name: 'Hannah Whitcombe',
			dob: '1985-04-12',
			country: 'GB',
			email: 'hannah.whitcombe@example.com',
			phone: '+44 20 7946 0000',
			address: '12 Elm Street, London',
			segment: 'retail',
			industry: 'Retail',
			occupation: 'Teacher',
			expectedMonthlyVolume: 10000,
			cashIntensive: false,
			pep: true,
			adverseMedia: false,
			documents: ['passport', 'utility_bill'],
			accountType: 'checking',
			currency: 'USD'
		});
	});

	it('AC3 a business sends no date of birth or occupation, and only the documents ticked', () => {
		const form = validIndividual();
		form.identity.type = 'business';
		need(mod.applyType, 'applyType')(form, 'business');
		form.documents.received.incorporation = true;
		form.documents.received.bank_statement = true;
		const req = need(mod.buildRequest, 'buildRequest')(form);
		expect(req.dob).toBeUndefined();
		expect(req.occupation).toBeUndefined();
		expect(req.documents).toEqual(['incorporation', 'bank_statement']);
		expect(req.accountType).toBe('business');
		expect(req.segment).toBe('sme');
		expect(req).not.toHaveProperty('consent');
		expect(req).not.toHaveProperty('received');
	});

	it('AC3 the live risk reads an empty volume as 0 and never a sanctions hit', () => {
		const form = validIndividual();
		form.profile.expectedMonthlyVolume = Number.NaN;
		form.profile.cashIntensive = true;
		expect(need(mod.riskInput, 'riskInput')(form)).toEqual({
			type: 'individual',
			segment: 'retail',
			country: 'GB',
			industry: 'Retail',
			pep: false,
			sanctionsHit: false,
			adverseMedia: false,
			expectedMonthlyVolume: 0,
			cashIntensive: true
		});
	});

	it('AC3 the live risk reads adverse media from the profile', () => {
		const form = validIndividual();
		form.profile.adverseMedia = true;
		expect(need(mod.riskInput, 'riskInput')(form).adverseMedia).toBe(true);
	});

	it('AC3 the live risk reads each segment from the profile', () => {
		for (const segment of ['retail', 'private', 'sme', 'corporate'] as const) {
			const form = validIndividual();
			form.profile.segment = segment;
			expect(need(mod.riskInput, 'riskInput')(form).segment, segment).toBe(segment);
		}
	});
});
