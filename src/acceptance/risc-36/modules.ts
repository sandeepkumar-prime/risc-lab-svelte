// RISC-36 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-16's and RISC-29's tests
// do, so a missing module or export fails its tests one by one with a plain message instead of breaking the type
// check. The shapes below are the contract the design sets (docs/cards/RISC-36.md, Plan, "Rules as pure code"
// and "Service calls"; Test design names the field names the design left open).
import type { Alert, AlertDetail, Case, ListQuery, Transaction, User } from '../../lib/core/models';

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

/** The old CaseService's `list`, the one case call the page makes. */
export interface CasesModule {
	cases?: {
		list(query: ListQuery, signal?: AbortSignal): Promise<unknown>;
	};
}

export type DetailTab = { id: string; label: string; count?: number };

/** The escalate dialog's state, as the old component's escalateMode, escalateCaseId, escalateTitle, ... fields. */
export type EscalateState = {
	mode: 'new' | 'existing';
	caseId: string;
	title: string;
	summary: string;
	/** '' for "Leave in team queue". */
	assigneeId: string;
};

/** An option of a user select: the user's id and the text shown. */
export type UserOption = { id: string; label: string };

/** The old AlertDetailComponent's rules, kept apart from the page (design: "Rules as pure code"). */
export interface AlertDetailModule {
	FP_REASONS?: readonly string[];
	TP_REASONS?: readonly string[];
	isOpen?: (alert: Pick<Alert, 'status'> | null | undefined) => boolean;
	detailTabs?: (alert: Pick<AlertDetail, 'transactions' | 'notes' | 'timeline'>) => DetailTab[];
	activityTotals?: (transactions: Pick<Transaction, 'direction' | 'amount' | 'counterpartyCountry'>[]) => {
		inflow: number;
		outflow: number;
		countries: string[];
	};
	disposition?: (reason: string, comment: string) => string;
	escalateDefaults?: (
		alert: Pick<AlertDetail, 'customerName' | 'ruleName' | 'amount' | 'transactions'>,
		customerCases: Pick<Case, 'id'>[]
	) => EscalateState;
	escalatePayload?: (state: EscalateState) => { caseId: string } | { title: string; summary: string; assigneeId: string | undefined };
	investigatorOptions?: (users: User[]) => UserOption[];
	assigneeOptions?: (users: User[]) => UserOption[];
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const CASES_PATH = '/src/lib/core/services/cases.ts';
export const ALERT_DETAIL_PATH = '/src/routes/(app)/alerts/[id]/alert-detail.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/routes/**/alert-detail.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-36 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-36 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
