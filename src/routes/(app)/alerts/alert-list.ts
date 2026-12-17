// The old AlertListComponent's logic (risc-lab cba2465, features/alerts/alert-list.component.ts), kept apart
// from the page so it reads as the old code: the filters in the query string, defaults left out of the URL,
// "All statuses" sending no status, which alerts can be selected and when one is overdue.
import type { Alert, ListQuery } from '../../../lib/core/models';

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

export const DEFAULTS: AlertFilters = {
	q: '',
	status: 'open',
	priority: '',
	scenario: '',
	assignee: '',
	sort: 'createdAt',
	dir: 'desc',
	page: 1,
	pageSize: 20
};

const KEYS = Object.keys(DEFAULTS) as (keyof AlertFilters)[];
const FILTER_KEYS = ['q', 'priority', 'scenario', 'assignee'] as const;

export const STATUS_OPTIONS = [
	{ value: 'open', label: 'Open (new + in review)' },
	{ value: 'new', label: 'New' },
	{ value: 'in_review', label: 'In review' },
	{ value: 'escalated', label: 'Escalated' },
	{ value: 'closed_fp', label: 'Closed – false positive' },
	{ value: 'closed_tp', label: 'Closed – true positive' },
	{ value: 'all', label: 'All statuses' }
];

/** The filters a query string holds, the default for each one it leaves out. */
export function parseFilters(params: Pick<URLSearchParams, 'get'>): AlertFilters {
	const out = { ...DEFAULTS };
	for (const k of KEYS) {
		const v = params.get(k);
		if (v === null) continue;
		if (k === 'page' || k === 'pageSize') out[k] = Number(v) || DEFAULTS[k];
		else if (k === 'dir') out.dir = v === 'asc' ? 'asc' : 'desc';
		else out[k] = v;
	}
	return out;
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

/** The query string the old update() navigated to: back to page 1, the patch applied, defaults left out. */
export function filtersToSearch(filters: AlertFilters, patch: Partial<AlertFilters>): string {
	const next: AlertFilters = { ...filters, page: 1, ...patch };
	const parts = KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => `${encodeQuery(k)}=${encodeQuery(String(next[k]))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

/** The list request: "All statuses" asks for every status by sending none. */
export function toListQuery(filters: AlertFilters): ListQuery {
	return { ...filters, status: filters.status === 'all' ? undefined : filters.status };
}

/** The count on "Clear (n)": search, priority, scenario and assignee when set, and a status other than open. */
export function activeFilterCount(filters: AlertFilters): number {
	return FILTER_KEYS.filter((k) => filters[k]).length + (filters.status !== DEFAULTS.status ? 1 : 0);
}

const isOpen = (status: string) => status === 'new' || status === 'in_review';

/** Only open alerts (new, in review) can be selected. */
export function selectableIds(items: Pick<Alert, 'id' | 'status'>[]): string[] {
	return items.filter((a) => isOpen(a.status)).map((a) => a.id);
}

export function isSelectable(a: Pick<Alert, 'status'>): boolean {
	return isOpen(a.status);
}

/** An open alert past its due time. */
export function isOverdue(a: Pick<Alert, 'status' | 'dueAt'>, now = Date.now()): boolean {
	return isOpen(a.status) && Date.parse(a.dueAt) < now;
}
