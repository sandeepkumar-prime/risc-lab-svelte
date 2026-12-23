// RISC-58 AC3: the SAR list page's rules (src/routes/(app)/sar/sar-list.ts) give the same results as the old
// SarListComponent (risc-lab cba2465, features/sar/sar-list.component.ts) for the same inputs: the filters read from
// the address (the old `parse`), the address written back on a change (the old `update`: page back to 1 unless the
// change sets it, defaults left out, Angular's query encoding), the address Clear writes (the old `clear`: nothing
// kept), the status strip's toggle, the status counts (the old ngOnInit reduce) and the list request's parameters
// (the old `sars.list(filters)` through toParams). The expected values are AC3-sar-list-golden.json, recorded by
// docs/cards/RISC-58-sbs/build-golden.mjs running the old component itself under the reference's Angular 15.2.10
// (its real Router for the address, its real HttpClient and HttpParams for the request). Addresses compared as the
// raw string the old Router wrote and as decoded names and values in order; requests as decoded names and values.
// The port is found by path, so a missing module or export fails test by test and not the type check. The contract
// is the card file's "Test design, Tess" (assumed exports).
import { describe, expect, it } from 'vitest';
import type { ListQuery, Sar, SarStatus } from '../../lib/core/models';
import golden from './AC3-sar-list-golden.json';

/** The old component's SarFilters. */
type SarFilters = { q: string; status: string; jurisdiction: string; sort: string; dir: 'asc' | 'desc'; page: number; pageSize: number };

interface SarListModule {
	DEFAULTS?: SarFilters;
	JURISDICTIONS?: readonly string[];
	SAR_STATUSES?: readonly SarStatus[];
	/** The old parse(queryParamMap). */
	parseFilters?: (params: Pick<URLSearchParams, 'get'>) => SarFilters;
	/** The query string the old update(patch) navigated to ('?a=b&...' or ''). */
	filtersToSearch?: (filters: SarFilters, patch: Partial<SarFilters>) => string;
	/** The query string the old clear() navigated to: always ''. */
	clearSearch?: () => string;
	/** The status strip's click: `current === s ? '' : s`. */
	toggleStatus?: (current: string, s: SarStatus) => string;
	/** The old count subscriber's reduce: only statuses present get a key. */
	countByStatus?: (items: readonly Pick<Sar, 'status'>[]) => Partial<Record<SarStatus, number>>;
	/** The query the old component passed to SarService.list for the filters. */
	listQuery?: (filters: SarFilters) => ListQuery;
}

const RULES_PATH = '/src/routes/(app)/sar/sar-list.ts';
const modules = import.meta.glob('/src/routes/**/sar/sar-list.ts');

async function rules(): Promise<SarListModule> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-58 is not built yet)`);
	return (await importer()) as SarListModule;
}

function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-58 is not built yet)`);
	return value;
}

// The seed is read by path, as RISC-56's AC3 does (a static import would put RISC-8's unchanged core files under
// svelte-check's verbatimModuleSyntax rule).
const seedModules = import.meta.glob('/src/lib/core/mock/seed.ts');
async function seedSars(now: number): Promise<Pick<Sar, 'id' | 'status'>[]> {
	const m = (await seedModules['/src/lib/core/mock/seed.ts']()) as { buildSeed(now: number): { sars: Sar[] } };
	return m.buildSeed(now).sars.map((s) => ({ id: s.id, status: s.status }));
}

/** A query the way the old toParams read it: undefined, null and '' left out, arrays joined with ',', the rest String(). */
function asParams(query: Record<string, unknown>): [string, string][] {
	return Object.entries(query)
		.filter(([, v]) => v !== undefined && v !== null && v !== '')
		.map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)]);
}
const decoded = (search: string): [string, string][] => [...new URLSearchParams(search)];
const pairs = (list: string[][]) => list as [string, string][];

type Address = (typeof golden.addresses)[number];
type Change = (typeof golden.changes)[number];

describe('AC3 the golden file', () => {
	it("AC3 was recorded from the old component under the reference's Angular, over the agreed inputs", () => {
		expect(golden.angular).toEqual({ core: '15.2.10', common: '15.2.10', router: '15.2.10', rxjs: '7.8.2' });
		expect(golden.addresses.length).toBe(48);
		expect(golden.changes.length).toBe(46);
		expect(golden.counts.length).toBe(6);
		const searches = golden.addresses.map((a) => a.search);
		// a space, a +, an &, page=0, page=abc, dir=ASC, each default, an unknown key
		expect(searches).toEqual(
			expect.arrayContaining(['?q=a%20b', '?q=a+b', '?q=a%2Bb', '?q=a%26b', '?page=0', '?page=abc', '?dir=ASC', '?foo=bar', '?q=&status=&jurisdiction=&sort=updatedAt&dir=desc&page=1&pageSize=20'])
		);
		const patches = golden.changes.map((c) => c.patch as Partial<SarFilters> | undefined);
		expect(patches.map((p) => p?.q)).toEqual(expect.arrayContaining(['a b', 'a+b', 'a&b=c']));
		expect(patches.map((p) => p?.pageSize)).toEqual(expect.arrayContaining([50, 10, 20]));
		expect(golden.changes.filter((c) => c.action === 'clear').length).toBeGreaterThanOrEqual(3);
		expect(golden.changes.filter((c) => c.action === 'toggle').length).toBeGreaterThanOrEqual(5);
		// The count request is the same on every address: pageSize 1000 alone.
		for (const a of golden.addresses) expect(a.count.params, a.name).toEqual([['pageSize', '1000']]);
	});

	it("AC3 its seed input is this app's seed (RISC-8's byte copy of the old one)", async () => {
		const seeded = golden.counts.find((c) => c.name === "the old seed's SARs")!;
		expect(seeded.items).toEqual(await seedSars(golden.now));
	});
});

describe('AC3 the old constants', () => {
	it("AC3 DEFAULTS are the old component's defaults", async () => {
		expect(need((await rules()).DEFAULTS, 'DEFAULTS')).toEqual(golden.addresses[0]!.filters);
		expect(Object.keys(need((await rules()).DEFAULTS, 'DEFAULTS'))).toEqual(Object.keys(golden.addresses[0]!.filters));
	});

	it('AC3 JURISDICTIONS are the old four, in order', async () => {
		expect(need((await rules()).JURISDICTIONS, 'JURISDICTIONS')).toEqual(golden.jurisdictions);
	});

	it("AC3 SAR_STATUSES are the old strip's statuses (the keys of SAR_STATUS_LABEL), in order", async () => {
		expect(need((await rules()).SAR_STATUSES, 'SAR_STATUSES')).toEqual(golden.statuses);
	});
});

describe('AC3 for the same address, the same filters and the same list request', () => {
	it.each(golden.addresses.map((a) => [a.name, a] as const))('AC3 address "%s": parseFilters reads the old filters', async (_name, a: Address) => {
		const parse = need((await rules()).parseFilters, 'parseFilters');
		expect(parse(new URLSearchParams(a.search))).toEqual(a.filters);
	});

	it.each(golden.addresses.map((a) => [a.name, a] as const))("AC3 address \"%s\": listQuery asks for the old request's parameters, in order", async (_name, a: Address) => {
		const m = await rules();
		const query = need(m.listQuery, 'listQuery')(need(m.parseFilters, 'parseFilters')(new URLSearchParams(a.search)));
		expect(asParams(query)).toEqual(pairs(a.request.params));
	});
});

describe('AC3 for the same filter change, the same address, filters and list request', () => {
	async function after(c: Change): Promise<string> {
		const m = await rules();
		const filters = need(m.parseFilters, 'parseFilters')(new URLSearchParams(c.from));
		expect(filters, 'the filters before the change').toEqual(c.before);
		if (c.action === 'clear') return need(m.clearSearch, 'clearSearch')();
		if (c.action === 'toggle') {
			const status = need(m.toggleStatus, 'toggleStatus')(filters.status, c.status as SarStatus);
			expect({ status }, 'the toggle gives the old patch').toEqual(c.patch);
			return need(m.filtersToSearch, 'filtersToSearch')(filters, { status });
		}
		return need(m.filtersToSearch, 'filtersToSearch')(filters, c.patch as Partial<SarFilters>);
	}

	it.each(golden.changes.map((c) => [c.name, c] as const))('AC3 change "%s": the address the old component wrote', async (_name, c: Change) => {
		const search = await after(c);
		// The address itself, as the old Router's DefaultUrlSerializer wrote it, so another encoding of the same
		// values fails here; and decoded, in order.
		expect(search).toBe(c.address.raw === '' ? '' : `?${c.address.raw}`);
		expect(decoded(search)).toEqual(pairs(c.address.params));
	});

	it.each(golden.changes.map((c) => [c.name, c] as const))('AC3 change "%s": the filters and list request on the new address', async (_name, c: Change) => {
		const m = await rules();
		const filters = need(m.parseFilters, 'parseFilters')(new URLSearchParams(await after(c)));
		expect(filters).toEqual(c.filters);
		expect(asParams(need(m.listQuery, 'listQuery')(filters))).toEqual(pairs(c.request.params));
	});
});

describe('AC3 the status strip', () => {
	it("AC3 toggleStatus is the old click's `filters.status === s ? '' : s` for every status, from every status, none and an unknown one", async () => {
		const toggle = need((await rules()).toggleStatus, 'toggleStatus');
		for (const current of ['', 'bogus', 'draft,in_review', ...golden.statuses]) {
			for (const s of golden.statuses as SarStatus[]) expect(toggle(current, s), `${current} -> ${s}`).toBe(current === s ? '' : s);
		}
	});

	it.each(golden.counts.map((c) => [c.name, c] as const))('AC3 counts "%s": countByStatus gives the old counts', async (_name, c) => {
		const countByStatus = need((await rules()).countByStatus, 'countByStatus');
		expect(countByStatus(c.items as Pick<Sar, 'status'>[])).toEqual(c.counts);
		// Before the count request answers the old strip shows '–' (counts null); that is the page's (AC4).
		expect(c.before).toBeNull();
	});
});
