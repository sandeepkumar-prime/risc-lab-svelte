// The old screening history's logic (risc-lab cba2465, features/screening/screening-history.component.ts), kept apart
// from the page: the filters in the query string, defaults left out of the URL, the SCR- deep link, and the
// template's conditions. RISC-57 AC3 compares each with the old lines.
import type { Paged, ScreeningRun } from '../../../../lib/core/models';

export type HistoryFilters = {
	q: string;
	decision: string;
	sort: string;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
};

export const DEFAULTS: HistoryFilters = { q: '', decision: '', sort: 'at', dir: 'desc', page: 1, pageSize: 20 };

const KEYS = Object.keys(DEFAULTS) as (keyof HistoryFilters)[];

/** The filters a query string holds, the default for each one it leaves out. */
export function parse(params: Pick<URLSearchParams, 'get'>): HistoryFilters {
	return {
		q: params.get('q') ?? '',
		decision: params.get('decision') ?? '',
		sort: params.get('sort') ?? DEFAULTS.sort,
		dir: params.get('dir') === 'asc' ? 'asc' : 'desc',
		page: Number(params.get('page')) || 1,
		pageSize: Number(params.get('pageSize')) || DEFAULTS.pageSize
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

/** The query string the old update() navigated to: back to page 1, the patch applied, defaults left out. */
export function updateSearch(filters: HistoryFilters, patch: Partial<HistoryFilters>): string {
	const next: HistoryFilters = { ...filters, page: 1, ...patch };
	const parts = KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => `${k}=${encodeQuery(String(next[k]))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

/** Whether two query strings are the same address, however they are encoded: the old router then did not navigate. */
export function sameSearch(a: string, b: string): boolean {
	return new URLSearchParams(a).toString() === new URLSearchParams(b).toString();
}

/** The run a "Recent screenings" link (?q=SCR-...) opens by itself: the only one its query finds. */
export function opensRun(filters: HistoryFilters, result: Paged<ScreeningRun>): ScreeningRun | null {
	return filters.q.startsWith('SCR-') && result.items.length === 1 ? result.items[0] : null;
}

export function canDecide(run: Pick<ScreeningRun, 'decision' | 'hitCount'>): boolean {
	return run.decision === 'pending' && run.hitCount > 0;
}

/** The Re-screen link, as the old routerLink and queryParams wrote it: no country when the run has none. */
export function rescreenHref(run: Pick<ScreeningRun, 'query' | 'country'>): string {
	return `/screening?name=${encodeQuery(run.query)}${run.country ? `&country=${encodeQuery(run.country)}` : ''}`;
}
