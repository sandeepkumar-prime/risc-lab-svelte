// The old SarListComponent's logic (risc-lab cba2465, features/sar/sar-list.component.ts), kept apart from the page
// so it reads as the old code: the filters in the query string (parse), the address a change writes (update: back to
// page 1 unless the change sets it, defaults left out, Angular's query encoding), the address Clear writes (nothing
// kept), the status strip's toggle and its counts, and the list request. RISC-58.
import type { ListQuery, Sar, SarStatus } from '../../../lib/core/models';
import { SAR_STATUS_LABEL } from '../../../lib/core/reference';

export type SarFilters = {
	q: string;
	status: string;
	jurisdiction: string;
	sort: string;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
};

export const DEFAULTS: SarFilters = { q: '', status: '', jurisdiction: '', sort: 'updatedAt', dir: 'desc', page: 1, pageSize: 20 };

const KEYS = Object.keys(DEFAULTS) as (keyof SarFilters)[];

export const JURISDICTIONS: readonly Sar['jurisdiction'][] = ['FinCEN (US)', 'NCA (UK)', 'FIU-IND (India)', 'AUSTRAC (AU)'];

/** The old strip's statuses: the keys of SAR_STATUS_LABEL, in order. */
export const SAR_STATUSES: readonly SarStatus[] = Object.keys(SAR_STATUS_LABEL) as SarStatus[];

/** The old parse(queryParamMap): page and pageSize as numbers or the default, dir 'asc' or else 'desc'. */
export function parseFilters(p: Pick<URLSearchParams, 'get'>): SarFilters {
	const out = { ...DEFAULTS };
	KEYS.forEach((k) => {
		const v = p.get(k);
		if (v === null) return;
		if (k === 'page' || k === 'pageSize') out[k] = Number(v) || DEFAULTS[k];
		else if (k === 'dir') out.dir = v === 'asc' ? 'asc' : 'desc';
		else (out as Record<string, unknown>)[k] = v;
	});
	return out;
}

// Copied from RISC-51's case-list.ts (private there; case-list.ts stays unchanged).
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
export function filtersToSearch(filters: SarFilters, patch: Partial<SarFilters>): string {
	const next: SarFilters = { ...filters, page: 1, ...patch };
	return toSearch(KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => [k, String(next[k])]));
}

/** The query string the old clear() navigated to: nothing kept, page size and sort included. */
export function clearSearch(): string {
	return '';
}

/** The status strip's click: the old `filters.status === s ? '' : s`. */
export function toggleStatus(current: string, s: SarStatus): string {
	return current === s ? '' : s;
}

/** The old count subscriber's reduce: only the statuses present get a key. */
export function countByStatus(items: readonly Pick<Sar, 'status'>[]): Partial<Record<SarStatus, number>> {
	return items.reduce((acc, s) => ({ ...acc, [s.status]: (acc[s.status] ?? 0) + 1 }), {} as Partial<Record<SarStatus, number>>);
}

/** The query the old component passed to SarService.list: the filters as they are. */
export function listQuery(f: SarFilters): ListQuery {
	return { ...f };
}
