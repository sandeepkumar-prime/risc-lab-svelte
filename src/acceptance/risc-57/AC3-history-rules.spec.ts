// RISC-57 AC3: the history page's rules give the old component's results for the same inputs. The `old` functions are
// the old lines (risc-lab cba2465, features/screening/screening-history.component.ts), with `this` made a parameter;
// Angular's router is stood in for by its own query encoding (encodeUriQuery) and its rule that a null or undefined
// parameter is left out. The module is found by path, so a missing module or export fails test by test and not the
// type check. The contract is the design's (docs/cards/RISC-57.md, Plan).
import { describe, expect, it } from 'vitest';
import type { Paged, ScreeningRun } from '../../lib/core/models';

type Filters = { q: string; decision: string; sort: string; dir: 'asc' | 'desc'; page: number; pageSize: number };

interface RulesModule {
	DEFAULTS?: Filters;
	parse?: (params: URLSearchParams) => Filters;
	updateSearch?: (filters: Filters, patch: Partial<Filters>) => string;
	sameSearch?: (a: string, b: string) => boolean;
	opensRun?: (filters: Filters, result: Paged<ScreeningRun>) => ScreeningRun | null;
	canDecide?: (run: ScreeningRun) => boolean;
	rescreenHref?: (run: Pick<ScreeningRun, 'query' | 'country'>) => string;
}

const RULES_PATH = '/src/routes/(app)/screening/history/history.ts';
const modules = import.meta.glob('/src/routes/**/screening/history/history.ts');

async function rule<K extends keyof RulesModule>(name: K): Promise<NonNullable<RulesModule[K]>> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-57 is not built yet)`);
	const value = ((await importer()) as RulesModule)[name];
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-57 is not built yet)`);
	return value as NonNullable<RulesModule[K]>;
}

// ---- The old code ----
const DEFAULTS: Filters = { q: '', decision: '', sort: 'at', dir: 'desc', page: 1, pageSize: 20 };

/** Angular 15's encodeUriQuery. */
const encode = (s: string) =>
	encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',').replace(/%3B/gi, ';');

/** router.navigate's query string: null and undefined left out. */
function serialize(params: Record<string, string | number | null | undefined>): string {
	const parts = Object.entries(params)
		.filter(([, v]) => v !== null && v !== undefined)
		.map(([k, v]) => `${encode(k)}=${encode(String(v))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

const old = {
	parse: (p: URLSearchParams): Filters => ({
		q: p.get('q') ?? '',
		decision: p.get('decision') ?? '',
		sort: p.get('sort') ?? DEFAULTS.sort,
		dir: (p.get('dir') === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc',
		page: Number(p.get('page')) || 1,
		pageSize: Number(p.get('pageSize')) || DEFAULTS.pageSize
	}),
	update(filters: Filters, patch: Partial<Filters>): string {
		const next = { ...filters, page: 1, ...patch };
		const queryParams: Record<string, string | number | null> = {};
		(Object.keys(DEFAULTS) as (keyof Filters)[]).forEach((k) => (queryParams[k] = next[k] === DEFAULTS[k] ? null : next[k]));
		return serialize(queryParams);
	},
	opensRun: (filters: Filters, res: Paged<ScreeningRun>) => (filters.q.startsWith('SCR-') && res.items.length === 1 ? res.items[0] : null),
	canDecide: (selected: ScreeningRun) => !!(selected.decision === 'pending' && selected.hitCount),
	rescreen: (selected: Pick<ScreeningRun, 'query' | 'country'>) => `/screening${serialize({ name: selected.query, country: selected.country })}`
};

// ---- Inputs ----
const SEARCHES = [
	'',
	'q=Yusuf',
	'q=SCR-09025',
	'q=a%26b%3Dc+d',
	'decision=pending',
	'decision=true_match&sort=topScore&dir=asc&page=3&pageSize=50',
	'dir=desc',
	'dir=ASC',
	'dir=up',
	'sort=',
	'page=0',
	'page=x&pageSize=y',
	'page=-2',
	'page=2.5',
	'page=&pageSize=',
	'pageSize=100&unknown=1',
	'q=one&q=two'
];
const PATCHES: Partial<Filters>[] = [
	{},
	{ q: 'Yusuf Silva' },
	{ q: "O'Brien & Sons, a@b:c;$+é?#" },
	{ q: '' },
	{ decision: 'escalated' },
	{ decision: '' },
	{ sort: 'query', dir: 'asc' },
	{ sort: 'at', dir: 'desc' },
	{ page: 4 },
	{ page: 1 },
	{ pageSize: 50 },
	{ pageSize: 20 }
];
const aRun = (over: Partial<ScreeningRun> = {}): ScreeningRun => ({
	id: 'SCR-09001',
	query: 'Yusuf Silva',
	at: '2026-12-01T10:00:00.000Z',
	by: 'Priya Sharma',
	hitCount: 2,
	topScore: 97,
	decision: 'pending',
	hits: [],
	...over
});
const result = (...items: ScreeningRun[]): Paged<ScreeningRun> => ({ items, total: items.length, page: 1, pageSize: 20 });

describe('RISC-57 AC3 the history page rules', () => {
	it('AC3 the filters read from the query string match the old component, defaults included', async () => {
		expect(await rule('DEFAULTS')).toEqual(DEFAULTS);
		const parse = await rule('parse');
		for (const s of SEARCHES) expect(parse(new URLSearchParams(s)), s).toEqual(old.parse(new URLSearchParams(s)));
	});

	it('AC3 a change writes the old query string: page 1 unless the page changes, defaults left out', async () => {
		const updateSearch = await rule('updateSearch');
		for (const s of SEARCHES) {
			const f = old.parse(new URLSearchParams(s));
			for (const p of PATCHES) expect(updateSearch(f, p), `${s} + ${JSON.stringify(p)}`).toBe(old.update(f, p));
		}
		const deep: Filters = { q: 'a', decision: 'pending', sort: 'query', dir: 'asc', page: 3, pageSize: 50 };
		expect(updateSearch(deep, { decision: '' })).toBe('?q=a&sort=query&dir=asc&pageSize=50');
		expect(updateSearch(deep, { page: 4 })).toBe('?q=a&decision=pending&sort=query&dir=asc&page=4&pageSize=50');
	});

	it('AC3 two query strings are one address when they hold the same parameters, however they are encoded', async () => {
		const sameSearch = await rule('sameSearch');
		expect(sameSearch('', '')).toBe(true);
		expect(sameSearch('?q=a%20b', '?q=a+b')).toBe(true);
		expect(sameSearch('?q=a@b', '?q=a%40b')).toBe(true);
		expect(sameSearch('?q=a', '')).toBe(false);
		expect(sameSearch('?q=a', '?q=a&page=2')).toBe(false);
	});

	it('AC3 only a query that starts with SCR- and finds exactly one run opens it', async () => {
		const opensRun = await rule('opensRun');
		const one = aRun();
		const two = aRun({ id: 'SCR-09002' });
		for (const q of ['', 'SCR-', 'SCR-09001', 'scr-09001', ' SCR-09001', 'Yusuf']) {
			for (const res of [result(), result(one), result(one, two)]) {
				expect(opensRun({ ...DEFAULTS, q }, res), `"${q}" ${res.items.length}`).toEqual(old.opensRun({ ...DEFAULTS, q }, res));
			}
		}
	});

	it('AC3 the decisions show only for a pending run with matches', async () => {
		const canDecide = await rule('canDecide');
		for (const decision of ['pending', 'escalated', 'true_match', 'cleared'] as const) {
			for (const hitCount of [0, 1, 3]) {
				const r = aRun({ decision, hitCount });
				expect(!!canDecide(r), `${decision} ${hitCount}`).toBe(old.canDecide(r));
			}
		}
	});

	it('AC3 Re-screen carries the name and the country, and no country when the run has none', async () => {
		const rescreenHref = await rule('rescreenHref');
		for (const query of ['Yusuf Silva', "O'Brien & Sons, a@b:c;$+é?#", 'Çelik Şahin']) {
			for (const country of ['IR', undefined]) expect(rescreenHref({ query, country })).toBe(old.rescreen({ query, country }));
		}
		expect(rescreenHref({ query: 'Yusuf Silva', country: undefined })).toBe('/screening?name=Yusuf%20Silva');
	});
});
