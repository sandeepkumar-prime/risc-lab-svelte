// The old CustomerListComponent's logic (risc-lab cba2465, features/customers/customer-list.component.ts), kept
// apart from the page so it reads as the old code: the filters in the query string, defaults left out of the URL,
// the comma lists of risk levels and flags, and the review-due rule.
import type { Customer } from '../../../lib/core/models';

export type CustomerFilters = {
	q: string;
	riskLevel: string;
	kycStatus: string;
	type: string;
	segment: string;
	flags: string;
	reviewDue: string;
	sort: string;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
};

export const DEFAULTS: CustomerFilters = {
	q: '',
	riskLevel: '',
	kycStatus: '',
	type: '',
	segment: '',
	flags: '',
	reviewDue: '',
	sort: 'riskScore',
	dir: 'desc',
	page: 1,
	pageSize: 20
};

const KEYS = Object.keys(DEFAULTS) as (keyof CustomerFilters)[];
const FILTER_KEYS = ['q', 'riskLevel', 'kycStatus', 'type', 'segment', 'flags', 'reviewDue'] as const;

export const RISK_LEVELS = ['critical', 'high', 'medium', 'low'];
export const FLAG_OPTIONS = [
	{ value: 'pep', label: 'PEP' },
	{ value: 'sanctions', label: 'Sanctions hit' },
	{ value: 'media', label: 'Adverse media' }
];

/** The filters a query string holds, the default for each one it leaves out. */
export function parse(params: Pick<URLSearchParams, 'get'>): CustomerFilters {
	const out = { ...DEFAULTS };
	for (const k of KEYS) {
		const v = params.get(k);
		if (v === null) continue;
		if (k === 'page' || k === 'pageSize') out[k] = Number(v) || DEFAULTS[k];
		else if (k === 'dir') out.dir = v === 'asc' ? 'asc' : 'desc';
		else (out as Record<string, unknown>)[k] = v;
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
export function updateSearch(filters: CustomerFilters, patch: Partial<CustomerFilters>): string {
	const next: CustomerFilters = { ...filters, page: 1, ...patch };
	const parts = KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => `${encodeQuery(k)}=${encodeQuery(String(next[k]))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

export function activeFilterCount(filters: CustomerFilters): number {
	return FILTER_KEYS.filter((k) => filters[k]).length;
}

export function hasInList(csv: string, value: string): boolean {
	return csv.split(',').includes(value);
}

export function toggleList(csv: string, value: string): string {
	const set = new Set(csv ? csv.split(',') : []);
	if (set.has(value)) set.delete(value);
	else set.add(value);
	return [...set].join(',');
}

/** Review due when the next review is less than 30 days away (or past). */
export function isReviewDue(c: Pick<Customer, 'nextReviewAt'>, now = Date.now()): boolean {
	return Date.parse(c.nextReviewAt) < now + 30 * 86_400_000;
}
