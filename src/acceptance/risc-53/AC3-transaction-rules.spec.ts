// RISC-53 AC3: the page's rules give the same results as the old component's code for the same inputs. The `old`
// functions below are the old TransactionExplorerComponent's own lines (risc-lab cba2465,
// features/transactions/transaction-explorer.component.ts: DEFAULTS, parse, update, toggleChannel, hasChannel,
// setRange, activeFilterCount, net and exportCsv's CSV and toast text), with `this` made a parameter and the router
// replaced by Angular's query serialisation (its encodeUriQuery, keys in DEFAULTS order, nulls dropped). The port is
// found by path, as RISC-48's tests do, so a missing module or export fails test by test and not the type check.
// The contract is the design's (docs/cards/RISC-53.md, Plan).
import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../lib/core/models';

type TxFilters = {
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
type Totals = { inflow: number; outflow: number; flagged: number };

interface RulesModule {
	DEFAULTS?: TxFilters;
	parse?: (params: Pick<URLSearchParams, 'get'>) => TxFilters;
	updateSearch?: (filters: TxFilters, patch: Partial<TxFilters>) => string;
	toggleChannel?: (channel: string, c: string) => string;
	hasChannel?: (channel: string, c: string) => boolean;
	quickRange?: (days: number, now?: number) => { from: string; to: string };
	activeFilterCount?: (filters: TxFilters) => number;
	net?: (totals: Totals | undefined) => number;
	toCsv?: (items: Transaction[]) => string;
	exportToast?: (exported: number, total: number) => string;
}

const RULES_PATH = '/src/routes/(app)/transactions/transaction-list.ts';
const modules = import.meta.glob('/src/routes/**/transactions/transaction-list.ts');

async function rules(): Promise<RulesModule> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-53 is not built yet)`);
	return (await importer()) as RulesModule;
}

function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-53 is not built yet)`);
	return value;
}

// ---- The old component's code ----
const OLD_DEFAULTS: TxFilters = { q: '', channel: '', direction: '', flagged: '', country: '', minAmount: '', maxAmount: '', from: '', to: '', customerId: '', sort: 'date', dir: 'desc', page: 1, pageSize: 25 };
const KEYS = Object.keys(OLD_DEFAULTS) as (keyof TxFilters)[];

const old = {
	parse(p: Pick<URLSearchParams, 'get'>): TxFilters {
		const out = { ...OLD_DEFAULTS };
		KEYS.forEach((k) => {
			const v = p.get(k);
			if (v === null) return;
			if (k === 'page' || k === 'pageSize') out[k] = Number(v) || OLD_DEFAULTS[k];
			else if (k === 'dir') out.dir = v === 'asc' ? 'asc' : 'desc';
			else (out as Record<string, unknown>)[k] = v;
		});
		return out;
	},
	/** update(): the queryParams it hands the router, serialised as Angular's DefaultUrlSerializer does. */
	update(filters: TxFilters, patch: Partial<TxFilters>): string {
		const next = { ...filters, page: 1, ...patch };
		const queryParams: Record<string, string | number | null> = {};
		KEYS.forEach((k) => (queryParams[k] = next[k] === OLD_DEFAULTS[k] ? null : next[k]));
		const parts = Object.entries(queryParams)
			.filter(([, v]) => v !== null && v !== undefined)
			.map(([k, v]) => `${encodeUriQuery(k)}=${encodeUriQuery(String(v))}`);
		return parts.length ? `?${parts.join('&')}` : '';
	},
	toggleChannel(channel: string, c: string): string {
		const set = new Set(channel ? channel.split(',') : []);
		if (set.has(c)) set.delete(c);
		else set.add(c);
		return [...set].join(',');
	},
	hasChannel(channel: string, c: string): boolean {
		return channel.split(',').includes(c);
	},
	setRange(days: number, now: number): { from: string; to: string } {
		const to = new Date(now);
		const from = new Date(now - days * 86_400_000);
		return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
	},
	activeFilterCount(filters: TxFilters): number {
		return KEYS.filter((k) => !['sort', 'dir', 'page', 'pageSize'].includes(k) && filters[k] !== OLD_DEFAULTS[k]).length;
	},
	net(totals: Totals | undefined): number {
		return (totals?.inflow ?? 0) - (totals?.outflow ?? 0);
	},
	csv(items: Transaction[]): string {
		const header = ['id', 'date', 'customerId', 'customerName', 'direction', 'channel', 'amount', 'currency', 'counterparty', 'counterpartyCountry', 'flagged', 'description'];
		const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
		const rows = items.map((t) => header.map((h) => escape(t[h as keyof Transaction])).join(','));
		return [header.join(','), ...rows].join('\n');
	},
	toast(exported: number, total: number): string {
		return `${exported} of ${total} transactions exported${total > 200 ? ' (first 200)' : ''}.`;
	}
};

/** Angular's encodeUriQuery (router url_tree.ts): encodeURIComponent, then @ : $ , ; put back. */
function encodeUriQuery(s: string): string {
	return encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',').replace(/%3B/gi, ';');
}

// ---- Inputs ----
const QUERIES = [
	'',
	'q=Lotus',
	'channel=cash,crypto&direction=in',
	'flagged=true&page=3&pageSize=50',
	'flagged=false&sort=amount&dir=asc',
	'dir=up&page=0&pageSize=abc',
	'customerId=C10001',
	'from=2026-01-01&to=2026-02-01&minAmount=100000&maxAmount=500000&country=IR',
	'q=a%20b%26c%3Dd%2Fe&sort=customerName',
	'page=2&pageSize=100&sort=counterparty&dir=desc',
	'q=&channel=&unknown=1'
];

const PATCHES: Partial<TxFilters>[] = [
	{},
	{ q: 'Pacific Rim' },
	{ q: 'x@y:z$w,v;u/t?s&r=q #p' },
	{ channel: 'wire,ach' },
	{ direction: 'out', flagged: 'true' },
	{ flagged: '' },
	{ sort: 'amount', dir: 'asc' },
	{ sort: 'date', dir: 'desc' },
	{ page: 4 },
	{ pageSize: 50, page: 1 },
	{ customerId: '' },
	{ from: '2026-12-14', to: '2026-12-21' },
	{ country: 'IR', minAmount: '100', maxAmount: '' }
];

const params = (q: string) => new URLSearchParams(q);

const tx = (over: Partial<Transaction>): Transaction => ({
	id: 'T000001',
	customerId: 'C10001',
	customerName: 'Lotus Holdings Ltd',
	accountId: 'A1',
	date: '2026-12-01T10:00:00.000Z',
	amount: 1250.5,
	currency: 'USD',
	direction: 'in',
	channel: 'wire',
	counterparty: 'Pacific Rim Traders',
	counterpartyCountry: 'SG',
	description: 'Invoice 42',
	flagged: false,
	...over
});

describe('AC3 the transaction list rules give the old component results', () => {
	it('AC3 the defaults are the old ones', async () => {
		expect(need((await rules()).DEFAULTS, 'DEFAULTS')).toEqual(OLD_DEFAULTS);
	});

	it('AC3 reading the filters from the URL', async () => {
		const parse = need((await rules()).parse, 'parse');
		for (const q of QUERIES) expect(parse(params(q)), q).toEqual(old.parse(params(q)));
	});

	it('AC3 writing them back: page reset to 1, defaults dropped, the old query encoding', async () => {
		const { parse, updateSearch } = await rules();
		const read = need(parse, 'parse');
		const write = need(updateSearch, 'updateSearch');
		for (const q of QUERIES) {
			for (const patch of PATCHES) {
				const f = read(params(q));
				expect(write(f, patch), `${q} + ${JSON.stringify(patch)}`).toBe(old.update(old.parse(params(q)), patch));
			}
		}
	});

	it('AC3 the channel toggle and the pressed state', async () => {
		const { toggleChannel, hasChannel } = await rules();
		const toggle = need(toggleChannel, 'toggleChannel');
		const has = need(hasChannel, 'hasChannel');
		const lists = ['', 'cash', 'cash,crypto', 'wire,ach,card', 'crypto,cash'];
		for (const list of lists) {
			for (const c of ['wire', 'ach', 'card', 'cash', 'check', 'crypto']) {
				expect(toggle(list, c), `${list} ± ${c}`).toBe(old.toggleChannel(list, c));
				expect(has(list, c), `${list} has ${c}`).toBe(old.hasChannel(list, c));
			}
		}
	});

	it('AC3 the quick ranges, in UTC dates', async () => {
		const quickRange = need((await rules()).quickRange, 'quickRange');
		const nows = ['2026-12-21T07:30:00.000Z', '2026-12-31T23:59:59.999Z', '2026-03-01T00:00:00.000Z', '2024-03-01T00:00:00.000Z'].map(Date.parse);
		for (const now of nows) {
			for (const days of [7, 30, 90]) expect(quickRange(days, now), `${days} days at ${now}`).toEqual(old.setRange(days, now));
		}
	});

	it('AC3 the active filter count', async () => {
		const { parse, activeFilterCount } = await rules();
		const read = need(parse, 'parse');
		const count = need(activeFilterCount, 'activeFilterCount');
		for (const q of QUERIES) expect(count(read(params(q))), q).toBe(old.activeFilterCount(old.parse(params(q))));
	});

	it('AC3 the net of inflow and outflow', async () => {
		const net = need((await rules()).net, 'net');
		for (const t of [undefined, { inflow: 0, outflow: 0, flagged: 0 }, { inflow: 1500.25, outflow: 2000, flagged: 3 }, { inflow: 9e9, outflow: 1, flagged: 0 }]) {
			expect(net(t), JSON.stringify(t)).toBe(old.net(t));
		}
	});

	it('AC3 the CSV text: the header, every value quoted, quotes doubled', async () => {
		const toCsv = need((await rules()).toCsv, 'toCsv');
		const sets: Transaction[][] = [
			[],
			[tx({})],
			[
				tx({ id: 'T000002', description: 'He said "pay", then left', counterparty: 'A, B & "C"', flagged: true, direction: 'out', amount: 0 }),
				tx({ id: 'T000003', description: 'line one\nline two', amount: -12.345 }),
				tx({ id: 'T000004', description: undefined as unknown as string, currency: null as unknown as string })
			]
		];
		for (const items of sets) expect(toCsv(items)).toBe(old.csv(items));
	});

	it('AC3 the export toast text, with "(first 200)" only over 200', async () => {
		const exportToast = need((await rules()).exportToast, 'exportToast');
		for (const [n, total] of [[0, 0], [24, 24], [200, 200], [200, 201], [200, 2656], [1, 1]]) {
			expect(exportToast(n, total), `${n} of ${total}`).toBe(old.toast(n, total));
		}
	});
});
