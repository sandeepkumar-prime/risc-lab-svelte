// The old CaseListComponent's logic (risc-lab cba2465, features/cases/case-list.component.ts), kept apart from the
// page so it reads as the old code: the filters in the query string, defaults left out of the address, the board's
// fixed request, "All statuses" sending no status, the overdue rule, the board columns and the assignee choices.
// A typed `+` in the search is sent as typed (as %2B), as the old Angular 15 app did (RISC-51, the person's note).
import type { Case, CaseStatus, ListQuery, Role, User } from '../../../lib/core/models';

export type CaseFilters = {
	q: string;
	status: string;
	priority: string;
	type: string;
	assignee: string;
	overdue: string;
	sort: string;
	/** As the address has it: the old parse cast the value, it did not check it. */
	dir: string;
	page: number;
	pageSize: number;
	view: 'table' | 'board';
};

export const DEFAULTS: CaseFilters = {
	q: '',
	status: 'active',
	priority: '',
	type: '',
	assignee: '',
	overdue: '',
	sort: 'updatedAt',
	dir: 'desc',
	page: 1,
	pageSize: 20,
	view: 'table'
};

const KEYS = Object.keys(DEFAULTS) as (keyof CaseFilters)[];

/** The old statusOrder (utils/workflow.ts CASE_STATUS_ORDER), for the Status select. */
export const CASE_STATUS_ORDER: CaseStatus[] = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed', 'closed'];

/** The old boardColumns. */
export const BOARD_COLUMNS = ['open', 'investigating', 'pending_review', 'escalated'] as const;

/** The roles of the old "New case" link's *appHasRole. */
export const NEW_CASE_ROLES: readonly Role[] = ['investigator', 'compliance_officer', 'admin'];

/** The old parse(queryParamMap). */
export function parseFilters(p: Pick<URLSearchParams, 'get'>): CaseFilters {
	return {
		q: p.get('q') ?? '',
		status: p.get('status') ?? DEFAULTS.status,
		priority: p.get('priority') ?? '',
		type: p.get('type') ?? '',
		assignee: p.get('assignee') ?? '',
		overdue: p.get('overdue') ?? '',
		sort: p.get('sort') ?? DEFAULTS.sort,
		dir: p.get('dir') ?? DEFAULTS.dir,
		page: Number(p.get('page')) || 1,
		pageSize: Number(p.get('pageSize')) || DEFAULTS.pageSize,
		view: p.get('view') === 'board' ? 'board' : 'table'
	};
}

/** Angular's query encoding (encodeUriQuery): encodeURIComponent with @ : $ , ; kept as they are. */
function encodeQuery(s: string): string {
	return encodeURIComponent(s)
		.replace(/%40/g, '@')
		.replace(/%3A/gi, ':')
		.replace(/%24/g, '$')
		.replace(/%2C/gi, ',')
		.replace(/%3B/gi, ';');
}

function toSearch(params: [string, string][]): string {
	return params.length ? `?${params.map(([k, v]) => `${encodeQuery(k)}=${encodeQuery(v)}`).join('&')}` : '';
}

/** The query string the old update(patch) navigated to: back to page 1 unless the patch sets it, defaults left out. */
export function filtersToSearch(filters: CaseFilters, patch: Partial<CaseFilters>): string {
	const next: CaseFilters = { ...filters, page: 1, ...patch };
	return toSearch(KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => [k, String(next[k])]));
}

/** The query string the old clearFilters() navigated to: only the board view is kept. */
export function clearSearch(filters: CaseFilters): string {
	return filters.view === 'board' ? toSearch([['view', 'board']]) : '';
}

/** The query the old component passed to CaseService.list: the board asks for every active case on one page of 200. */
export function listQuery(f: CaseFilters): ListQuery {
	return {
		...f,
		status: f.view === 'board' ? 'active' : f.status === 'all' ? undefined : f.status,
		pageSize: f.view === 'board' ? 200 : f.pageSize,
		page: f.view === 'board' ? 1 : f.page,
		// Sent as the address has it, as the old cast did; the back end takes anything but 'asc' as descending.
		dir: f.dir as ListQuery['dir']
	};
}

/** The old isOverdue, with the clock as an argument: not closed, not SAR filed, due before now. */
export function isOverdue(c: Pick<Case, 'status' | 'dueAt'>, now: number = Date.now()): boolean {
	return c.status !== 'closed' && c.status !== 'sar_filed' && Date.parse(c.dueAt) < now;
}

/** The old column(status), over the items given. */
export function column<T extends Pick<Case, 'status'>>(items: readonly T[], status: string): T[] {
	return items.filter((c) => c.status === status);
}

/** The old users$ filter: every user but analysts and admins, inactive ones kept, in the order given. */
export function assigneeOptions(users: readonly User[]): User[] {
	return users.filter((u) => u.role !== 'analyst' && u.role !== 'admin');
}
