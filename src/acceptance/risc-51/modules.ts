// RISC-51 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-16's and RISC-47's tests
// do, so a missing module or export fails its tests one by one with a plain message instead of breaking the type
// check. The shapes below are the contract the design (docs/cards/RISC-51.md, Plan, and Test design) sets.
import type { Case, ListQuery, Role, User } from '../../lib/core/models';

export interface ApiModule {
	api: {
		get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
}

/** The old CaseService's list (the same line RISC-36 adds), beside RISC-47's get. */
export interface CasesModule {
	cases?: { list?(query: ListQuery, signal?: AbortSignal): Promise<unknown> };
}

/** The old component's CaseFilters. `dir` is kept as the address has it (the old parse cast it, it did not check). */
export type CaseFilters = {
	q: string;
	status: string;
	priority: string;
	type: string;
	assignee: string;
	overdue: string;
	sort: string;
	dir: string;
	page: number;
	pageSize: number;
	view: 'table' | 'board';
};

/** The old CaseListComponent's rules, as pure functions beside the page (src/routes/(app)/cases/case-list.ts). */
export interface CaseListModule {
	DEFAULTS?: CaseFilters;
	/** The old parse(queryParamMap). */
	parseFilters?: (params: Pick<URLSearchParams, 'get'>) => CaseFilters;
	/** The query string the old update(patch) navigated to ('?a=b&...' or ''): page back to 1 unless the patch sets it, defaults left out. */
	filtersToSearch?: (filters: CaseFilters, patch: Partial<CaseFilters>) => string;
	/** The query string the old clearFilters() navigated to: '?view=board' in the board view, else ''. */
	clearSearch?: (filters: CaseFilters) => string;
	/** The query the old component passed to CaseService.list: board view active, page 1, 200 per page; "all" sends no status. */
	listQuery?: (filters: CaseFilters) => ListQuery;
	/** The old isOverdue, with the clock as an argument. */
	isOverdue?: (c: Pick<Case, 'status' | 'dueAt'>, now: number) => boolean;
	/** The old boardColumns. */
	BOARD_COLUMNS?: readonly string[];
	/** The old column(status), over the items given. */
	column?: <T extends Pick<Case, 'status'>>(items: readonly T[], status: string) => T[];
	/** The old users$ filter: every user but analysts and admins, inactive ones kept, in the order given. */
	assigneeOptions?: (users: readonly User[]) => User[];
	/** The roles of the old "New case" link's *appHasRole. */
	NEW_CASE_ROLES?: readonly Role[];
}

/** The app's seed (RISC-8's byte copy of the old one), loaded by path: its files are type checked by core's own tsconfig. */
export interface SeedModule {
	buildSeed(now?: number): { users: User[]; cases: Case[] };
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const CASES_PATH = '/src/lib/core/services/cases.ts';
export const CASE_LIST_PATH = '/src/routes/(app)/cases/case-list.ts';
export const SEED_PATH = '/src/lib/core/mock/seed.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/lib/core/mock/seed.ts', '/src/routes/**/cases/case-list.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-51 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-51 is not built yet)`);
	return value;
}

/** A query the way the old toParams read it: undefined, null and '' left out, arrays joined with ',', the rest String(). */
export function asParams(query: Record<string, unknown>): [string, string][] {
	return Object.entries(query)
		.filter(([, v]) => v !== undefined && v !== null && v !== '')
		.map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)]);
}

/** The decoded parameters of a query string, in order. */
export const decoded = (search: string): [string, string][] => [...new URLSearchParams(search)];
