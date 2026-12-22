// The old TransactionExplorerComponent's logic (risc-lab cba2465, features/transactions/transaction-explorer.component.ts),
// kept apart from the page so it reads as the old code: the filters in the query string, defaults left out of the
// URL, the comma list of channels, the quick ranges in UTC dates, and the export's CSV and toast text.
import type { Channel, Transaction } from '../../../lib/core/models';

export type TransactionFilters = {
	q: string;
	channel: string;
	direction: string;
	flagged: string;
	country: string;
	minAmount: string;
	maxAmount: string;
	from: string;
	to: string;
	customerId: string;
	sort: string;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
};

export const DEFAULTS: TransactionFilters = {
	q: '',
	channel: '',
	direction: '',
	flagged: '',
	country: '',
	minAmount: '',
	maxAmount: '',
	from: '',
	to: '',
	customerId: '',
	sort: 'date',
	dir: 'desc',
	page: 1,
	pageSize: 25
};

const KEYS = Object.keys(DEFAULTS) as (keyof TransactionFilters)[];
const NOT_FILTERS: (keyof TransactionFilters)[] = ['sort', 'dir', 'page', 'pageSize'];

export const CHANNELS: Channel[] = ['wire', 'ach', 'card', 'cash', 'check', 'crypto'];
export const QUICK_RANGES = [
	{ label: 'Last 7 days', days: 7 },
	{ label: 'Last 30 days', days: 30 },
	{ label: 'Last 90 days', days: 90 }
];
export const EXPORT_LIMIT = 200;

/** The filters a query string holds, the default for each one it leaves out. */
export function parse(params: Pick<URLSearchParams, 'get'>): TransactionFilters {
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
export function updateSearch(filters: TransactionFilters, patch: Partial<TransactionFilters>): string {
	const next: TransactionFilters = { ...filters, page: 1, ...patch };
	const parts = KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => `${encodeQuery(k)}=${encodeQuery(String(next[k]))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

/** Every filter away from its default, the customer scope included; sort and paging are not filters. */
export function activeFilterCount(filters: TransactionFilters): number {
	return KEYS.filter((k) => !NOT_FILTERS.includes(k) && filters[k] !== DEFAULTS[k]).length;
}

/** The filters behind "More filters" (old line 31). */
export const ADVANCED: (keyof TransactionFilters)[] = ['country', 'minAmount', 'maxAmount', 'from', 'to'];

/** The panel opens by itself when the URL holds an advanced filter, and never closes by itself (old line 64). */
export function opensAdvanced(open: boolean, filters: Partial<Record<keyof TransactionFilters, unknown>>): boolean {
	return open || ADVANCED.some((k) => !!filters[k]);
}

/** The details modal's footer links, as the old template's routerLink and queryParams wrote them. */
export function detailLinks(t: Transaction): { label: string; href: string }[] {
	const q = (path: string, params: [string, string][]) => `${path}?${params.map(([k, v]) => `${encodeQuery(k)}=${encodeQuery(v)}`).join('&')}`;
	const links = [
		{ label: 'Screen counterparty', href: q('/screening', [['name', t.counterparty], ['country', t.counterpartyCountry]]) },
		{ label: 'All activity for customer', href: q('/transactions', [['customerId', t.customerId]]) }
	];
	if (t.flagged) links.push({ label: 'Related alerts', href: q('/alerts', [['q', t.customerName], ['status', 'all']]) });
	return links;
}

export function hasChannel(channel: string, c: string): boolean {
	return channel.split(',').includes(c);
}

export function toggleChannel(channel: string, c: string): string {
	const set = new Set(channel ? channel.split(',') : []);
	if (set.has(c)) set.delete(c);
	else set.add(c);
	return [...set].join(',');
}

/** The last `days` days up to now, as UTC dates (yyyy-mm-dd). */
export function quickRange(days: number, now = Date.now()): { from: string; to: string } {
	return {
		from: new Date(now - days * 86_400_000).toISOString().slice(0, 10),
		to: new Date(now).toISOString().slice(0, 10)
	};
}

export function net(totals: { inflow: number; outflow: number } | undefined): number {
	return (totals?.inflow ?? 0) - (totals?.outflow ?? 0);
}

const CSV_COLUMNS: (keyof Transaction)[] = ['id', 'date', 'customerId', 'customerName', 'direction', 'channel', 'amount', 'currency', 'counterparty', 'counterpartyCountry', 'flagged', 'description'];

/** The export's text: the header row, then each value quoted with its quotes doubled. */
export function toCsv(items: Transaction[]): string {
	const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
	const rows = items.map((t) => CSV_COLUMNS.map((h) => escape(t[h])).join(','));
	return [CSV_COLUMNS.join(','), ...rows].join('\n');
}

export function exportToast(exported: number, total: number): string {
	return `${exported} of ${total} transactions exported${total > EXPORT_LIMIT ? ' (first 200)' : ''}.`;
}

export function exportFileName(now = Date.now()): string {
	return `transactions-${new Date(now).toISOString().slice(0, 10)}.csv`;
}
