// RISC-16 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-11's, RISC-24's and
// RISC-29's tests do, so a missing module or export fails its tests one by one with a plain message instead of
// breaking the type check. The shapes below are the contract the design (docs/cards/RISC-16.md, Plan) sets.
import type { Alert, ListQuery, User } from '../../lib/core/models';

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

/** The old AlertService's seven calls, each one request through RISC-11's `api`. */
export interface AlertsModule {
	alerts?: {
		list(query: ListQuery, signal?: AbortSignal): Promise<unknown>;
		get(id: string): Promise<unknown>;
		assign(id: string, assigneeId: string | null): Promise<unknown>;
		setStatus(id: string, status: string, disposition?: string): Promise<unknown>;
		bulkAssign(ids: string[], assigneeId: string | null): Promise<unknown>;
		addNote(id: string, text: string): Promise<unknown>;
		escalate(id: string, payload: { caseId?: string; title?: string; summary?: string; assigneeId?: string }): Promise<unknown>;
	};
}

export interface ReferenceDataModule {
	referenceData: { users(): Promise<User[]> };
}

export type AlertFilters = {
	q: string;
	status: string;
	priority: string;
	scenario: string;
	assignee: string;
	sort: string;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
};

/** The old AlertListComponent's rules, kept apart from the page (design: "Filters as pure code"). */
export interface AlertListModule {
	DEFAULTS?: AlertFilters;
	parseFilters?: (params: Pick<URLSearchParams, 'get'>) => AlertFilters;
	/** The query string the old update() navigated to ('?a=b&...' or ''): page back to 1 unless the patch sets it, defaults left out. */
	filtersToSearch?: (filters: AlertFilters, patch: Partial<AlertFilters>) => string;
	toListQuery?: (filters: AlertFilters) => ListQuery;
	activeFilterCount?: (filters: AlertFilters) => number;
	selectableIds?: (items: Pick<Alert, 'id' | 'status'>[]) => string[];
	isOverdue?: (alert: Pick<Alert, 'status' | 'dueAt'>, now?: number) => boolean;
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const ALERTS_PATH = '/src/lib/core/services/alerts.ts';
export const REFERENCE_DATA_PATH = '/src/lib/core/services/reference-data.ts';
export const ALERT_LIST_PATH = '/src/routes/(app)/alerts/alert-list.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/routes/**/alerts/alert-list.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-16 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-16 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
