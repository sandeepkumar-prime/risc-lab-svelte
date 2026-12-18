// RISC-51 AC3: for the same address and the same filter change, the new page's rules read the same filters, ask
// for the same list request and write the same address as the old CaseListComponent (risc-lab cba2465). Compared as
// decoded parameter names and values, in order; the address also as the raw string the old Router wrote. The
// expected values are AC3-case-list-golden.json, recorded by
// docs/cards/RISC-51-sbs/build-golden.mjs running the old component itself under the reference's Angular 15.2.10
// (its real Router and DefaultUrlSerializer for the address, its real HttpClient, HttpParams and the old toParams
// for the request). The rules are src/routes/(app)/cases/case-list.ts: parseFilters, filtersToSearch, clearSearch
// and listQuery. That cases.list sends listQuery as the old CaseService did is
// AC3-case-list-service.svelte.spec.ts (in Chromium, over the app's `api`).
//
// The search box's `+`: under Angular 15.2.10 the old HttpUrlEncodingCodec sent a typed `+` as %2B and the old mock
// read HttpParams.get('q') as typed, so "a+b" searched for "a+b". The golden holds what the old code did, with no
// exclusion (RISC-Q94: a typed `+` searches as the old app did).
import { describe, expect, it } from 'vitest';
import golden from './AC3-case-list-golden.json';
import { CASE_LIST_PATH, asParams, decoded, load, need, type CaseFilters, type CaseListModule } from './modules';

type Address = (typeof golden.addresses)[number];
type Change = (typeof golden.changes)[number];
const rules = () => load<CaseListModule>(CASE_LIST_PATH);
const pairs = (list: string[][]) => list as [string, string][];

describe('AC3 the golden file', () => {
	it('AC3 was recorded from the old component under the reference\'s Angular, with a space, a +, and , ; $ in the search', () => {
		expect(golden.angular).toEqual({ core: '15.2.10', common: '15.2.10', router: '15.2.10', rxjs: '7.8.2' });
		expect(golden.addresses.length).toBe(64);
		expect(golden.changes.length).toBe(63);
		const typed = golden.changes.filter((c) => c.action === 'update').map((c) => (c.patch as { q?: string }).q);
		expect(typed).toContain('a b');
		expect(typed).toContain('a+b');
		expect(typed).toContain('a,b;c$d');
		expect(golden.addresses.map((a) => a.search)).toEqual(expect.arrayContaining(['?q=a%20b', '?q=a+b', '?q=a%2Bb']));
		const clears = golden.changes.filter((c) => c.action === 'clearFilters').map((c) => c.before.view);
		expect(clears).toEqual(expect.arrayContaining(['table', 'board']));
	});
});

describe('AC3 the old defaults', () => {
	it('AC3 DEFAULTS are the old component\'s defaults', async () => {
		expect(need((await rules()).DEFAULTS, 'DEFAULTS')).toEqual(golden.addresses[0]!.filters);
	});
});

describe('AC3 for the same address, the same filters and the same list request', () => {
	it.each(golden.addresses.map((a) => [a.name, a] as const))('AC3 address "%s": parseFilters reads the old filters', async (_name, a: Address) => {
		const parse = need((await rules()).parseFilters, 'parseFilters');
		expect(parse(new URLSearchParams(a.search))).toEqual(a.filters);
	});

	it.each(golden.addresses.map((a) => [a.name, a] as const))('AC3 address "%s": listQuery asks for the old request\'s parameters, in order', async (_name, a: Address) => {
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
		return c.action === 'clearFilters'
			? need(m.clearSearch, 'clearSearch')(filters as CaseFilters)
			: need(m.filtersToSearch, 'filtersToSearch')(filters as CaseFilters, c.patch as Partial<CaseFilters>);
	}

	it.each(golden.changes.map((c) => [c.name, c] as const))('AC3 change "%s": the address the old component wrote', async (_name, c: Change) => {
		const search = await after(c);
		// The address itself, as the old Router's DefaultUrlSerializer wrote it (a space as %20, a typed + as %2B, and
		// @ : , left as typed), so another encoding of the same values fails here (review of 800e4ad).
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
