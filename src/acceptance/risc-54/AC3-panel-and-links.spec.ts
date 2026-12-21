// RISC-54 AC3, the rules: the More filters panel's opening rule and the details modal's footer links give the same
// results as the old component's code for the same inputs. The `old` functions below are the old
// TransactionExplorerComponent's own lines (risc-lab cba2465, features/transactions/transaction-explorer.component.ts
// line 31 ADVANCED and line 64 `this.showAdvanced = this.showAdvanced || ADVANCED.some(k => !!f[k])`; the
// template's three footer links with their [queryParams], serialised as Angular's DefaultUrlSerializer does, nulls
// dropped). The port is found by path, as RISC-53's tests do, so a missing export fails test by test and not the
// type check. The contract is the design's (docs/cards/RISC-54.md, Plan).
import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../lib/core/models';

type Filters = Record<string, unknown>;
type Link = { label: string; href: string };

interface RulesModule {
	ADVANCED?: string[];
	opensAdvanced?: (open: boolean, filters: Filters) => boolean;
	detailLinks?: (t: Transaction) => Link[];
}

const RULES_PATH = '/src/routes/(app)/transactions/transaction-list.ts';
const modules = import.meta.glob('/src/routes/**/transactions/transaction-list.ts');

async function rules(): Promise<RulesModule> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing`);
	return (await importer()) as RulesModule;
}

function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-54 is not built yet)`);
	return value;
}

// ---- The old component's code ----
const OLD_ADVANCED = ['country', 'minAmount', 'maxAmount', 'from', 'to'];

/** Angular's encodeUriQuery. */
function encodeUriQuery(s: string): string {
	return encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',').replace(/%3B/gi, ';');
}

/** routerLink + [queryParams], as the router writes the href: nulls and undefined dropped, keys in order. */
function href(path: string, queryParams: Record<string, unknown>): string {
	const parts = Object.entries(queryParams)
		.filter(([, v]) => v !== null && v !== undefined)
		.map(([k, v]) => `${encodeUriQuery(k)}=${encodeUriQuery(String(v))}`);
	return parts.length ? `${path}?${parts.join('&')}` : path;
}

const old = {
	opensAdvanced(open: boolean, f: Filters): boolean {
		return open || OLD_ADVANCED.some((k) => !!f[k]);
	},
	/** The modal footer: the links the old template shows for `selected`, in order. */
	links(selected: Transaction): Link[] {
		const out: Link[] = [
			{ label: 'Screen counterparty', href: href('/screening', { name: selected.counterparty, country: selected.counterpartyCountry }) },
			{ label: 'All activity for customer', href: href('/transactions', { customerId: selected.customerId }) }
		];
		if (selected?.flagged) out.push({ label: 'Related alerts', href: href('/alerts', { q: selected?.customerName, status: 'all' }) });
		return out;
	}
};

// ---- Inputs ----
const BLANK: Filters = { q: '', channel: '', direction: '', flagged: '', country: '', minAmount: '', maxAmount: '', from: '', to: '', customerId: '', sort: 'date', dir: 'desc', page: 1, pageSize: 25 };
const FILTERS: Filters[] = [
	BLANK,
	{ ...BLANK, q: 'Lotus', channel: 'cash', direction: 'in', flagged: 'true', customerId: 'C10001', sort: 'amount', page: 3 },
	{ ...BLANK, country: 'IR' },
	{ ...BLANK, minAmount: '0' },
	{ ...BLANK, minAmount: '5000' },
	{ ...BLANK, maxAmount: '100' },
	{ ...BLANK, from: '2026-01-01' },
	{ ...BLANK, to: '2026-12-31' },
	{ ...BLANK, from: '2026-01-01', to: '2026-01-31', country: 'DE', minAmount: '10', maxAmount: '20' }
];

const tx = (over: Partial<Transaction>): Transaction => ({
	id: 'T000001',
	customerId: 'C10001',
	customerName: 'Lotus Trading Ltd',
	accountId: 'AC-0001',
	date: '2026-12-01T10:00:00.000Z',
	amount: 1000,
	currency: 'USD',
	direction: 'out',
	channel: 'wire',
	counterparty: 'Acme GmbH',
	counterpartyCountry: 'DE',
	description: 'Invoice 42',
	flagged: false,
	...over
});

const TRANSACTIONS: Transaction[] = [
	tx({}),
	tx({ flagged: true }),
	tx({ direction: 'in', flagged: true, counterparty: 'O\'Brien & Sons, Ltd.', counterpartyCountry: 'IR', customerName: 'Müller & Co; Holdings' }),
	tx({ counterparty: 'name with spaces / slash ? query = sign #hash +plus', customerId: 'C10140', customerName: 'a@b: $x' }),
	tx({ counterparty: '', counterpartyCountry: '', flagged: true, customerName: '' })
];

describe('RISC-54 AC3 the panel rule and the modal links equal the old code', () => {
	it('AC3 ADVANCED lists the same five filters as the old component, in order', async () => {
		expect(need((await rules()).ADVANCED, 'ADVANCED')).toEqual(OLD_ADVANCED);
	});

	it('AC3 the panel opens by itself for an advanced filter in the URL and never closes by itself', async () => {
		const opensAdvanced = need((await rules()).opensAdvanced, 'opensAdvanced');
		for (const f of FILTERS) {
			for (const open of [false, true]) expect(opensAdvanced(open, f), JSON.stringify({ open, f })).toBe(old.opensAdvanced(open, f));
		}
	});

	it('AC3 the footer links, their order and their hrefs equal the old template for each transaction', async () => {
		const detailLinks = need((await rules()).detailLinks, 'detailLinks');
		for (const t of TRANSACTIONS) expect(detailLinks(t), t.counterparty).toEqual(old.links(t));
	});

	it('AC3 Related alerts shows only for a flagged transaction', async () => {
		const detailLinks = need((await rules()).detailLinks, 'detailLinks');
		expect(detailLinks(tx({ flagged: false })).map((l) => l.label)).toEqual(['Screen counterparty', 'All activity for customer']);
		expect(detailLinks(tx({ flagged: true })).map((l) => l.label)).toEqual(['Screen counterparty', 'All activity for customer', 'Related alerts']);
	});
});
