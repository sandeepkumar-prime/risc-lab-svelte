// RISC-47 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-16's and RISC-29's tests
// do, so a missing module or export fails its tests one by one with a plain message instead of breaking the type
// check. The shapes below are the contract the design (docs/cards/RISC-47.md, Plan) sets.
import type { CaseDetail, CaseStatus, Role, User } from '../../lib/core/models';

export interface ApiModule {
	api: {
		get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		reset(): void;
	};
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

/** The old CaseService's read (RISC-48 adds the writes). */
export interface CasesModule {
	cases?: { get?(id: string): Promise<unknown> };
}

/** The old SarService's read (RISC-48 adds createFromCase). */
export interface SarsModule {
	sars?: { get?(id: string): Promise<unknown> };
}

export type Tab = { id: string; label: string; count?: number };
export type Counterparty = { name: string; country: string; count: number; amount: number };
export type Transition = { to: CaseStatus; label: string; roles: Role[]; requiresComment?: boolean; allowed: boolean };

/** The old CaseDetailComponent's getters and the old stepper's `current`, as pure functions beside the page. */
export interface CaseDetailRulesModule {
	reached?: (timeline: Pick<CaseDetail['timeline'][number], 'message'>[]) => CaseStatus;
	stepIndex?: (status: CaseStatus, reached: CaseStatus) => number;
	detailTabs?: (c: Pick<CaseDetail, 'transactions' | 'notes' | 'documents' | 'timeline'>) => Tab[];
	counterparties?: (transactions: Pick<CaseDetail['transactions'][number], 'counterparty' | 'counterpartyCountry' | 'amount'>[]) => Counterparty[];
	isActive?: (c: Pick<CaseDetail, 'status'> | null | undefined) => boolean;
	transitionsFor?: (status: CaseStatus, role: Role | null | undefined) => Transition[];
	investigatorOptions?: (users: User[]) => User[];
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const CASES_PATH = '/src/lib/core/services/cases.ts';
export const SARS_PATH = '/src/lib/core/services/sars.ts';
export const RULES_PATH = '/src/routes/(app)/cases/[id]/case-detail.ts';

/** The app's seed (RISC-8's byte copy of the old one), loaded by path: its files are type checked by core's own tsconfig. */
export interface SeedModule {
	buildSeed(now?: number): {
		users: User[];
		cases: (Pick<CaseDetail, 'id' | 'status' | 'timeline' | 'notes' | 'documents'> & { transactionIds: string[] })[];
		transactions: CaseDetail['transactions'];
	};
}
export const SEED_PATH = '/src/lib/core/mock/seed.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/lib/core/mock/seed.ts', '/src/routes/**/cases/*/case-detail.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-47 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-47 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
