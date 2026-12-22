// RISC-52 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-51's tests do, so a missing
// module or export fails its tests one by one with a plain message instead of breaking the type check. The shapes
// below are the contract the design sets (docs/cards/RISC-52.md, Plan and Test design).
import type { Alert, CaseType, Customer, RiskLevel, User } from '../../lib/core/models';

/** The old form's value without the search text (case-create.component.ts lines 20-28). */
export interface CaseForm {
	customerId: string;
	title: string;
	type: CaseType;
	priority: RiskLevel;
	assigneeId: string;
	summary: string;
	alertIds: string[];
}

/** The old CaseService's CreateCaseRequest. */
export interface CreateCaseRequest {
	customerId: string;
	title: string;
	type: CaseType;
	priority: RiskLevel;
	summary: string;
	alertIds: string[];
	assigneeId?: string;
}

/** The old CaseCreateComponent's rules, as pure functions beside the page (src/routes/(app)/cases/new/case-create.ts). */
export interface CaseCreateModule {
	DEFAULTS?: CaseForm;
	/** The old selectCustomer's patch. */
	fromCustomer?: (form: CaseForm, c: Customer) => CaseForm;
	/** The old clearCustomer's patch. */
	cleared?: (form: CaseForm) => CaseForm;
	/** The old toggleAlert's new list. */
	toggle?: (ids: readonly string[], id: string) => string[];
	/** The old linkedAmount getter. */
	linkedAmount?: (openAlerts: readonly Pick<Alert, 'id' | 'amount'>[], ids: readonly string[]) => number;
	/** Which of the three controls fail their validators (true = invalid). */
	errors?: (form: CaseForm) => { customerId: boolean; title: boolean; summary: boolean };
	/** The old submit body. */
	toRequest?: (form: CaseForm) => CreateCaseRequest;
	/** The old investigators$ filter. */
	investigators?: (users: readonly User[]) => User[];
	/** The old search's switchMap condition: null asks nothing; else the customers.list query. */
	searchFor?: (q: string, chosenName: string | undefined) => { q: string; pageSize: number } | null;
}

export interface ApiModule {
	api: { post<T = unknown>(url: string, body?: unknown): Promise<T> };
}

export interface CasesModule {
	cases?: { create?(req: CreateCaseRequest): Promise<unknown> };
}

export const CASE_CREATE_PATH = '/src/routes/(app)/cases/new/case-create.ts';
export const CASES_PATH = '/src/lib/core/services/cases.ts';
export const PAGE_PATH = '/src/routes/(app)/cases/new/+page.svelte';

const modules = import.meta.glob(['/src/lib/core/services/cases.ts', '/src/routes/**/cases/new/case-create.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-52 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-52 is not built yet)`);
	return value;
}

/** A customer as the seed has them, with the fields the page reads. */
export function customer(over: Partial<Customer> = {}): Customer {
	return {
		id: 'C10063',
		name: 'James Rossi',
		country: 'IT',
		industry: 'Retail',
		riskScore: 72,
		riskLevel: 'high',
		sanctionsHit: false,
		...over
	} as Customer;
}

export function alert(id: string, amount: number, over: Partial<Alert> = {}): Alert {
	return { id, amount, ruleName: `Rule of ${id}`, priority: 'high', customerId: 'C10063', ...over } as Alert;
}

export function user(id: string, role: User['role'], active = true): User {
	return { id, name: `User ${id}`, email: `${id}@example.com`, role, team: 'Team', active, lastLogin: '' };
}
