// The old onboarding wizard's rules (risc-lab cba2465, features/customers/onboarding-wizard.component.ts),
// without Angular, for the wizard page (src/routes/(app)/customers/onboard) and its unit tests (RISC-13).
// The reactive form becomes plain data; its validators become `fieldErrors`, which returns Angular's error
// objects by the old form's paths, under the rules of the form's current customer type, as applyType set them.
import type { Account, CustomerType, KycDocument, OnboardingRequest, Segment } from '../core/models';
import type { RiskInput } from '../core/reference';

export type DocType = KycDocument['type'];

/** Angular's error object: the failing rules by name, or null when the field is valid. */
export type ValidationErrors = Record<string, unknown> | null;

export interface OnboardingForm {
	identity: { type: CustomerType; name: string; dob: string; country: string; email: string; phone: string; address: string };
	profile: {
		segment: Segment;
		industry: string;
		occupation: string;
		/** A number input bound to this is null while empty, as Angular's number accessor gave. */
		expectedMonthlyVolume: number;
		cashIntensive: boolean;
		pep: boolean;
		adverseMedia: boolean;
	};
	documents: { received: Partial<Record<DocType, boolean>>; accountType: Account['type']; currency: string; consent: boolean };
}

export type FieldPath =
	| 'identity.name'
	| 'identity.dob'
	| 'identity.country'
	| 'identity.email'
	| 'identity.phone'
	| 'identity.address'
	| 'profile.segment'
	| 'profile.industry'
	| 'profile.occupation'
	| 'profile.expectedMonthlyVolume'
	| 'documents.received'
	| 'documents.accountType'
	| 'documents.currency'
	| 'documents.consent';

export type CustomerList = (query: { q: string; pageSize: number }) => Promise<{ items: { email: string }[] }>;

export const STEPS = ['Identity', 'Business profile', 'Documents & account', 'Review'];
export const GROUPS = ['identity', 'profile', 'documents'] as const;
export type Group = (typeof GROUPS)[number];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD', 'CHF'];

export const REQUIRED_DOCS: Record<CustomerType, DocType[]> = {
	individual: ['passport', 'utility_bill'],
	business: ['incorporation', 'ubo_declaration', 'bank_statement']
};

export const DOC_LABEL: Record<DocType, string> = {
	passport: 'Passport or national ID',
	national_id: 'National ID',
	utility_bill: 'Proof of address (≤ 3 months)',
	incorporation: 'Certificate of incorporation',
	ubo_declaration: 'Beneficial ownership (UBO) declaration',
	bank_statement: 'Recent bank statement'
};

export function adultValidator(minAge = 18): (value: string) => ValidationErrors {
	return (value) => {
		if (!value) return null;
		const dob = new Date(value);
		if (isNaN(dob.getTime())) return { date: true };
		const age = (Date.now() - dob.getTime()) / (365.25 * 86_400_000);
		if (age < 0) return { future: true };
		return age < minAge ? { minAge: { required: minAge, actual: Math.floor(age) } } : null;
	};
}

// Angular 15's Validators.email pattern, tested on the value as typed (spaces make it invalid).
const EMAIL =
	/^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
const PHONE = /^\+?[0-9 ()-]{7,20}$/;

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.length === 0);
const merge = (...errors: ValidationErrors[]): ValidationErrors => {
	const out: Record<string, unknown> = Object.assign({}, ...errors.filter(Boolean));
	return Object.keys(out).length ? out : null;
};
const required = (v: unknown): ValidationErrors => (isEmpty(v) ? { required: true } : null);
const minLength = (n: number, v: string): ValidationErrors =>
	isEmpty(v) || v.length >= n ? null : { minlength: { requiredLength: n, actualLength: v.length } };
const maxLength = (n: number, v: string): ValidationErrors =>
	isEmpty(v) || v.length <= n ? null : { maxlength: { requiredLength: n, actualLength: v.length } };
const pattern = (re: RegExp, v: string): ValidationErrors =>
	isEmpty(v) || re.test(v) ? null : { pattern: { requiredPattern: String(re), actualValue: v } };
const email = (v: string): ValidationErrors => (isEmpty(v) || EMAIL.test(v) ? null : { email: true });
// Angular's min and max skip an empty value or one that is not a number.
const min = (n: number, v: number): ValidationErrors =>
	isEmpty(v) || isNaN(v) || v >= n ? null : { min: { min: n, actual: v } };
const max = (n: number, v: number): ValidationErrors =>
	isEmpty(v) || isNaN(v) || v <= n ? null : { max: { max: n, actual: v } };

/** A new form as the old wizard opened it (type individual, its rules applied). */
export function initialState(): OnboardingForm {
	const form: OnboardingForm = {
		identity: { type: 'individual', name: '', dob: '', country: '', email: '', phone: '', address: '' },
		profile: {
			segment: 'retail',
			industry: '',
			occupation: '',
			expectedMonthlyVolume: 10000,
			cashIntensive: false,
			pep: false,
			adverseMedia: false
		},
		documents: { received: {}, accountType: 'checking', currency: 'USD', consent: false }
	};
	applyType(form, 'individual');
	return form;
}

/** The old applyType, in place: segment and account type for the type, date of birth cleared for a business,
 *  and the document ticks started again for the type's documents. The required rules follow the type in
 *  `fieldErrors`. */
export function applyType(form: OnboardingForm, type: CustomerType): void {
	const { profile, documents } = form;
	if (type === 'individual') {
		if (profile.segment === 'sme' || profile.segment === 'corporate') profile.segment = 'retail';
		if (documents.accountType === 'business') documents.accountType = 'checking';
	} else {
		form.identity.dob = '';
		if (profile.segment === 'retail' || profile.segment === 'private') profile.segment = 'sme';
		documents.accountType = 'business';
	}
	documents.received = Object.fromEntries(REQUIRED_DOCS[type].map((d) => [d, false]));
}

/** Every field's synchronous errors, by path. The e-mail-taken check is separate (`createEmailCheck`). */
export function fieldErrors(form: OnboardingForm): Record<FieldPath, ValidationErrors> {
	const { identity: i, profile: p, documents: d } = form;
	const individual = i.type === 'individual';
	return {
		'identity.name': merge(required(i.name), minLength(3, i.name), maxLength(120, i.name)),
		'identity.dob': individual ? merge(required(i.dob), adultValidator(18)(i.dob)) : null,
		'identity.country': required(i.country),
		'identity.email': merge(required(i.email), email(i.email)),
		'identity.phone': merge(required(i.phone), pattern(PHONE, i.phone)),
		'identity.address': merge(required(i.address), minLength(8, i.address)),
		'profile.segment': required(p.segment),
		'profile.industry': required(p.industry),
		'profile.occupation': individual ? required(p.occupation) : null,
		'profile.expectedMonthlyVolume': merge(
			required(p.expectedMonthlyVolume),
			min(0, p.expectedMonthlyVolume),
			max(100_000_000, p.expectedMonthlyVolume)
		),
		'documents.received': Object.values(d.received).every(Boolean) ? null : { missingDocs: true },
		'documents.accountType': required(d.accountType),
		'documents.currency': required(d.currency),
		'documents.consent': d.consent === true ? null : { required: true }
	};
}

/** The fields of one step group, by path. */
export function groupFields(group: Group): FieldPath[] {
	return (Object.keys(fieldErrors(initialState())) as FieldPath[]).filter((p) => p.startsWith(`${group}.`));
}

/** Whether a step group passes its rules; the identity group also needs the e-mail not taken. */
export function groupValid(form: OnboardingForm, group: Group, emailTaken = false): boolean {
	const errors = fieldErrors(form);
	const ok = groupFields(group).every((p) => errors[p] === null);
	return ok && !(group === 'identity' && emailTaken);
}

/** The old goTo rule: back (or stay) always; forward only when every step group before `target` is valid.
 *  A running e-mail lookup leaves the identity group pending, and a pending group was not valid in the old
 *  form, so no step past identity can be reached until the lookup ends. */
export function canGoTo(form: OnboardingForm, current: number, target: number, emailTaken = false, emailPending = false): boolean {
	if (target <= current) return true;
	if (emailPending) return false;
	return GROUPS.slice(0, target).every((g) => groupValid(form, g, emailTaken));
}

/** Whether `value` is one the old async e-mail check would look up (not empty, and a valid address). */
export function emailCheckable(value: string): boolean {
	return !isEmpty(value) && email(value) === null && String(value).trim().length > 0;
}

/** The old uniqueEmailValidator, with switchMap's "latest wins": each call's promise resolves to the errors,
 *  or to undefined when a later call superseded it. A failed lookup reads as not taken. */
export function createEmailCheck(list: CustomerList, delayMs = 400): (value: string) => Promise<ValidationErrors | undefined> {
	let latest = 0;
	let supersede: (() => void) | null = null;
	return (raw) => {
		const id = ++latest;
		supersede?.();
		supersede = null;
		const value = String(raw ?? '').trim().toLowerCase();
		if (!value || !emailCheckable(raw)) return Promise.resolve(null);
		return new Promise((resolve) => {
			const timer = setTimeout(async () => {
				let result: ValidationErrors;
				try {
					const r = await list({ q: value, pageSize: 5 });
					result = r.items.some((c) => c.email.toLowerCase() === value) ? { emailTaken: true } : null;
				} catch {
					result = null;
				}
				resolve(id === latest ? result : undefined);
			}, delayMs);
			supersede = () => {
				clearTimeout(timer);
				resolve(undefined);
			};
		});
	};
}

/** The request the old submit() sends to customers.onboard. */
export function buildRequest(form: OnboardingForm): OnboardingRequest {
	const { identity, profile, documents } = form;
	const individual = identity.type === 'individual';
	return {
		...identity,
		...profile,
		dob: individual ? identity.dob : undefined,
		occupation: individual ? profile.occupation : undefined,
		documents: (Object.entries(documents.received) as [DocType, boolean][]).filter(([, v]) => v).map(([k]) => k),
		accountType: documents.accountType,
		currency: documents.currency
	};
}

/** The old recalculate()'s input to calculateRisk: an empty or bad volume is 0, and never a sanctions hit. */
export function riskInput(form: OnboardingForm): RiskInput {
	const { identity, profile } = form;
	return {
		type: identity.type,
		segment: profile.segment,
		country: identity.country,
		industry: profile.industry,
		pep: profile.pep,
		sanctionsHit: false,
		adverseMedia: profile.adverseMedia,
		expectedMonthlyVolume: Number(profile.expectedMonthlyVolume) || 0,
		cashIntensive: profile.cashIntensive
	};
}

/** The old `declarations` getter: what the profile declares, for the review step. */
export function declarations(form: OnboardingForm): string[] {
	const p = form.profile;
	return [p.pep && 'PEP', p.adverseMedia && 'Adverse media', p.cashIntensive && 'Cash intensive'].filter((x): x is string => !!x);
}

/** The old `missingDocs` getter: the labels of the required documents not yet ticked. */
export function missingDocs(form: OnboardingForm): string[] {
	return REQUIRED_DOCS[form.identity.type].filter((d) => !form.documents.received[d]).map((d) => DOC_LABEL[d]);
}
