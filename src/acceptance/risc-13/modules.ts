// RISC-13 acceptance tests: the wizard's rules module, found by path (import.meta.glob) as RISC-24's and
// RISC-29's tests do, so a missing module or export fails its tests one by one with a plain message instead of
// breaking the type check. The shapes below are the contract the design sets (docs/cards/RISC-13.md, Plan and
// Test design): the old OnboardingWizardComponent's form, validators and request, without Angular.
import type { Account, CustomerType, KycDocument, OnboardingRequest, Segment } from '../../lib/core/models';

/** calculateRisk's input (src/lib/core/utils/risk-scoring.ts, RiskInput), restated here because the core
 *  folder is type-checked by its own tsconfig, not the app's. */
export interface RiskInput {
	type: CustomerType;
	segment: Segment;
	country: string;
	industry: string;
	pep: boolean;
	sanctionsHit: boolean;
	adverseMedia: boolean;
	expectedMonthlyVolume: number;
	cashIntensive?: boolean;
}

export type DocType = KycDocument['type'];

/** The old reactive form's value, group by group, as plain data. */
export interface OnboardingForm {
	identity: { type: CustomerType; name: string; dob: string; country: string; email: string; phone: string; address: string };
	profile: {
		segment: Segment;
		industry: string;
		occupation: string;
		expectedMonthlyVolume: number;
		cashIntensive: boolean;
		pep: boolean;
		adverseMedia: boolean;
	};
	documents: { received: Partial<Record<DocType, boolean>>; accountType: Account['type']; currency: string; consent: boolean };
}

/** Angular's error object: the failing rules by name (required, minlength, maxlength, email, pattern, min, max,
 *  minAge, future, date, missingDocs), or null when the field is valid. */
export type ValidationErrors = Record<string, unknown> | null;

/** The fields the old template shows errors for, by the old form's paths. */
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

export interface OnboardingModule {
	REQUIRED_DOCS?: Record<CustomerType, DocType[]>;
	DOC_LABEL?: Record<DocType, string>;
	/** The old adultValidator: 365.25-day years, Date.now(); '' is valid (required is a separate rule). */
	adultValidator?: (minAge?: number) => (value: string) => ValidationErrors;
	/** A new form as the old wizard opened it (type individual, its rules applied). */
	initialState?: () => OnboardingForm;
	/** The old applyType, applied to `form` in place. */
	applyType?: (form: OnboardingForm, type: CustomerType) => void;
	/** Every field's synchronous errors, by path, under the rules of the form's current type. */
	fieldErrors?: (form: OnboardingForm) => Record<FieldPath, ValidationErrors>;
	/** The old goTo rule: back (or stay) always; forward only when every step group before `target` is valid. */
	canGoTo?: (form: OnboardingForm, current: number, target: number, emailTaken?: boolean, emailPending?: boolean) => boolean;
	/** The old uniqueEmailValidator, with switchMap's "latest wins": each call's promise resolves to the errors,
	 *  or to undefined when a later call superseded it. */
	createEmailCheck?: (list: CustomerList, delayMs?: number) => (value: string) => Promise<ValidationErrors | undefined>;
	/** The request the old submit() sends to customers.onboard. */
	buildRequest?: (form: OnboardingForm) => OnboardingRequest;
	/** The old recalculate()'s input to calculateRisk. */
	riskInput?: (form: OnboardingForm) => RiskInput;
	/** The old `declarations` getter: the review step's Declarations row (the page shows 'None' when empty). */
	declarations?: (form: OnboardingForm) => string[];
	/** The old documents step's currency choices, in their order. */
	CURRENCIES?: string[];
}

export const ONBOARDING_PATH = '/src/lib/customers/onboarding.ts';

const modules = import.meta.glob(['/src/lib/customers/*.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-13 wizard is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-13 is not built yet)`);
	return value;
}
