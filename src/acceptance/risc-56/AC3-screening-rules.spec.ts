// RISC-56 AC3: the page's rules give the same results as the old code for the same inputs. The `old` functions
// below are the old code's own lines (risc-lab cba2465): features/screening/screening-decision.ts (decisionPrompt),
// hit-list.component.ts (band), and screening-search.component.ts and its template (the example names, the list
// toggle, the screen guard and the name field's error, the results line, the banner's class and text, and the
// "Decision recorded" toast), with `this` made a parameter. The date in the results line goes through the shared
// port of the old `date` pipe (`formatDate`, proved by RISC-28), in UTC as the e2e specs run. The port is found by
// path, as RISC-53's tests do, so a missing module or export fails test by test and not the type check. The
// contract is the design's (docs/cards/RISC-56.md, Plan). Inputs: the mock back end's own seed (its watchlist and
// its 25 screening runs) and hand-made edge cases.
import { beforeAll, describe, expect, it } from 'vitest';
import type { ScreeningRequest, ScreeningRun, WatchlistEntry, WatchlistSource } from '../../lib/core/models';
import type { ConfirmOptions } from '../../lib/core/services/confirm.svelte';
import { formatDate } from '../../lib/format';

// The seed is read by path: a static import would put RISC-8's unchanged core files under svelte-check's
// verbatimModuleSyntax rule, which they do not follow (as RISC-53's Build note on core/reference.ts says).
type Seed = { watchlist: WatchlistEntry[]; screenings: ScreeningRun[] };
const seedModules = import.meta.glob('/src/lib/core/mock/seed.ts');
async function buildSeed(now: number): Promise<Seed> {
	const m = (await seedModules['/src/lib/core/mock/seed.ts']()) as { buildSeed(now: number): Seed };
	return m.buildSeed(now);
}

type Decision = ScreeningRun['decision'];

interface RulesModule {
	ALL_SOURCES?: WatchlistSource[];
	DEFAULT_REQUEST?: ScreeningRequest;
	decisionPrompt?: (run: Pick<ScreeningRun, 'query'>, decision: Decision) => ConfirmOptions;
	band?: (score: number) => 'strong' | 'possible' | 'weak';
	examples?: (entries: WatchlistEntry[]) => string[];
	toggleSource?: (sources: WatchlistSource[], s: WatchlistSource) => WatchlistSource[];
	canScreen?: (model: Pick<ScreeningRequest, 'name' | 'sources'>) => boolean;
	nameInvalid?: (name: string) => boolean;
	resultsLine?: (run: ScreeningRun) => string;
	bannerKind?: (run: Pick<ScreeningRun, 'topScore' | 'hitCount'>) => 'danger' | 'warning' | 'success';
	bannerTexts?: (run: Pick<ScreeningRun, 'topScore' | 'hitCount'>, threshold: number) => string[];
	decisionToast?: (run: Pick<ScreeningRun, 'id'>, updated: Pick<ScreeningRun, 'decision'>) => { title: string; message: string };
}

const RULES_PATH = '/src/routes/(app)/screening/screening.ts';
const modules = import.meta.glob('/src/routes/**/screening/screening.ts');

async function rules(): Promise<RulesModule> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-56 is not built yet)`);
	return (await importer()) as RulesModule;
}

function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-56 is not built yet)`);
	return value;
}

// ---- The old code ----
const OLD_SOURCES: WatchlistSource[] = ['OFAC SDN', 'UN Consolidated', 'EU Sanctions', 'UK HMT', 'PEP'];
const LABELS: Record<string, string> = { cleared: 'Clear as no match', true_match: 'Confirm true match', escalated: 'Escalate for review' };

const old = {
	decisionPrompt(run: Pick<ScreeningRun, 'query'>, decision: Decision): ConfirmOptions {
		return {
			title: LABELS[decision],
			message:
				decision === 'cleared'
					? `Record that “${run.query}” is not the listed party. Your rationale is kept in the audit trail.`
					: `Record “${run.query}” as ${decision === 'true_match' ? 'a confirmed match. Related accounts should be frozen per sanctions policy.' : 'requiring compliance officer review.'}`,
			confirmLabel: LABELS[decision],
			commentLabel: 'Rationale',
			commentRequired: decision !== 'escalated',
			danger: decision === 'true_match'
		};
	},
	band(score: number): 'strong' | 'possible' | 'weak' {
		return score >= 95 ? 'strong' : score >= 90 ? 'possible' : 'weak';
	},
	/** ngOnInit's watchlist subscriber. */
	examples(items: WatchlistEntry[]): string[] {
		const people = items.filter((e) => e.type === 'individual');
		const entity = items.find((e) => e.type === 'entity');
		const [a, b, c] = people;
		return [
			a && a.name.split(' ').reverse().join(' '),
			b && b.name.replace(/(\w)(\w)(\w*)$/, '$1$3'),
			c && c.name.normalize('NFD').toUpperCase(),
			entity?.name
		].filter((x): x is string => !!x);
	},
	toggleSource(sources: WatchlistSource[], s: WatchlistSource): WatchlistSource[] {
		return sources.includes(s) ? sources.filter((x) => x !== s) : [...sources, s];
	},
	/** screen()'s guard, for a form whose only validators are the name's required and minlength="2". */
	canScreen(model: Pick<ScreeningRequest, 'name' | 'sources'>): boolean {
		const formInvalid = model.name === '' || model.name.length < 2;
		return !(formInvalid || model.name.trim().length < 2 || !model.sources.length);
	},
	/** nameCtl.invalid: required, then minlength (which passes an empty value). */
	nameInvalid(name: string): boolean {
		return name === '' || name.length < 2;
	},
	resultsLine(run: ScreeningRun): string {
		return `${run.id} · ${run.hitCount} potential match${run.hitCount === 1 ? '' : 'es'} · top score ${run.topScore || '—'} · ${formatDate(run.at, 'MMM d, HH:mm')}`;
	},
	bannerKind(run: Pick<ScreeningRun, 'topScore' | 'hitCount'>): string {
		return run.topScore >= 95 ? 'danger' : run.hitCount ? 'warning' : 'success';
	},
	bannerTexts(run: Pick<ScreeningRun, 'topScore' | 'hitCount'>, threshold: number): string[] {
		const out: string[] = [];
		if (run.topScore >= 95) out.push('Strong potential match. Do not proceed with the transaction or relationship until reviewed.');
		if (run.hitCount && run.topScore < 95) out.push('Possible matches found. Compare identifiers (date of birth, country, aliases) before deciding.');
		if (!run.hitCount) out.push(`No matches above ${threshold}%. Screening has been recorded as cleared.`);
		return out;
	},
	decisionToast(run: Pick<ScreeningRun, 'id'>, updated: Pick<ScreeningRun, 'decision'>) {
		return { title: 'Decision recorded', message: `${run.id}: ${updated.decision.replace('_', ' ')}` };
	}
};

// ---- Inputs ----
let SEED: Seed;
let WATCHLIST_PAGE: WatchlistEntry[];
const entry = (id: string, name: string, type: WatchlistEntry['type']): WatchlistEntry => ({
	id,
	name,
	type,
	aliases: [],
	source: 'PEP',
	country: 'GB',
	program: 'PEP',
	addedAt: '2020-01-01'
});
let ENTRY_LISTS: WatchlistEntry[][];
const HAND_LISTS: WatchlistEntry[][] = [
	[],
	[entry('1', 'Madonna', 'individual')],
	[entry('1', 'Ana Ab', 'individual'), entry('2', 'Bo Li', 'individual')],
	[entry('1', 'José Ñúñez', 'individual'), entry('2', 'Zoë Ångström', 'individual'), entry('3', 'Çelik Şahin', 'individual'), entry('4', 'Acme Ltd', 'entity')],
	[entry('1', 'Acme Ltd', 'entity'), entry('2', 'Beta GmbH', 'entity')],
	[entry('1', '  spaced  name ', 'individual'), entry('2', 'x', 'individual'), entry('3', 'ab', 'individual'), entry('4', '', 'entity')]
];
const QUERIES = ['Yusuf Silva', 'Zzyzx Quorble', '', '“quoted”', 'O\'Brien & Sons', 'Léa Müller'];
const DECISIONS: Decision[] = ['cleared', 'true_match', 'escalated', 'pending'];
const NAMES = ['', 'Y', ' Y', 'Y ', '  ', 'Yu', ' Yu ', '   a', 'Yusuf Silva', '\tY\t'];
const SOURCE_SETS: WatchlistSource[][] = [[], ['PEP'], [...OLD_SOURCES], ['UK HMT', 'OFAC SDN']];
const SCORES = [0, 1, 69, 70, 85, 89, 89.9, 90, 94, 94.99, 95, 99, 100, 101, -1, NaN];
let RUNS: ScreeningRun[];
const HAND_RUNS: ScreeningRun[] = [
	{ id: 'SCR-1', query: 'a', at: '2026-01-02T03:04:05Z', by: 'x', hitCount: 0, topScore: 0, decision: 'cleared', hits: [] },
	{ id: 'SCR-2', query: 'b', at: '2026-12-31T23:59:59Z', by: 'x', hitCount: 1, topScore: 86, decision: 'pending', hits: [] },
	{ id: 'SCR-3', query: 'c', at: '2026-07-04T12:00:00.000Z', by: 'x', hitCount: 2, topScore: 95, decision: 'pending', hits: [] },
	{ id: 'SCR-4', query: 'd', at: '2026-03-15T00:00:00Z', by: 'x', hitCount: 0, topScore: 97, decision: 'pending', hits: [] }
];
const THRESHOLDS = [70, 85, 100];

beforeAll(async () => {
	SEED = await buildSeed(Date.parse('2026-12-01T09:30:00Z'));
	WATCHLIST_PAGE = [...SEED.watchlist].sort((a, b) => a.id.localeCompare(b.id)).slice(0, 40);
	ENTRY_LISTS = [WATCHLIST_PAGE, [...SEED.watchlist], ...HAND_LISTS];
	RUNS = [...SEED.screenings, ...HAND_RUNS];
});

describe('RISC-56 AC3 the screening page rules', () => {
	it('AC3 the decision prompt for each decision matches the old screening-decision.ts', async () => {
		const decisionPrompt = need((await rules()).decisionPrompt, 'decisionPrompt');
		for (const query of QUERIES) for (const d of DECISIONS) expect(decisionPrompt({ query }, d), `${query} ${d}`).toEqual(old.decisionPrompt({ query }, d));
	});

	it('AC3 the score band matches the old hit list', async () => {
		const band = need((await rules()).band, 'band');
		for (const s of SCORES) expect(band(s), String(s)).toBe(old.band(s));
		for (const run of SEED.screenings) for (const h of run.hits) expect(band(h.score)).toBe(old.band(h.score));
	});

	it('AC3 the example names from the watchlist match the old component', async () => {
		const examples = need((await rules()).examples, 'examples');
		for (const list of ENTRY_LISTS) expect(examples(list)).toEqual(old.examples(list));
		expect(old.examples(WATCHLIST_PAGE).length).toBe(4); // the seed gives the four chips the e2e spec reads
	});

	it('AC3 the lists, the defaults, the list toggle, the screen guard and the name error match the old component', async () => {
		const m = await rules();
		expect(need(m.ALL_SOURCES, 'ALL_SOURCES')).toEqual(OLD_SOURCES);
		expect(need(m.DEFAULT_REQUEST, 'DEFAULT_REQUEST')).toEqual({ name: '', country: '', type: '', threshold: 85, sources: OLD_SOURCES });
		const toggleSource = need(m.toggleSource, 'toggleSource');
		for (const set of SOURCE_SETS) for (const s of OLD_SOURCES) expect(toggleSource([...set], s)).toEqual(old.toggleSource([...set], s));
		const canScreen = need(m.canScreen, 'canScreen');
		const nameInvalid = need(m.nameInvalid, 'nameInvalid');
		for (const name of NAMES) {
			expect(nameInvalid(name), JSON.stringify(name)).toBe(old.nameInvalid(name));
			for (const sources of SOURCE_SETS) expect(canScreen({ name, sources }), `${JSON.stringify(name)} ${sources.length}`).toBe(old.canScreen({ name, sources }));
		}
	});

	it('AC3 the results line matches the old template', async () => {
		const resultsLine = need((await rules()).resultsLine, 'resultsLine');
		for (const run of RUNS) expect(resultsLine(run)).toBe(old.resultsLine(run));
		// The date part is in the machine's time zone, as the old pipe's was; the rest is fixed text.
		expect(resultsLine(RUNS.at(-3)!)).toMatch(/^SCR-2 · 1 potential match · top score 86 · [A-Z][a-z]{2} \d{1,2}, \d\d:\d\d$/);
		expect(resultsLine(RUNS.at(-4)!)).toMatch(/^SCR-1 · 0 potential matches · top score — · [A-Z][a-z]{2} \d{1,2}, \d\d:\d\d$/);
	});

	it('AC3 the banner kind and text match the old template', async () => {
		const m = await rules();
		const bannerKind = need(m.bannerKind, 'bannerKind');
		const bannerTexts = need(m.bannerTexts, 'bannerTexts');
		for (const run of RUNS) {
			expect(bannerKind(run), run.id).toBe(old.bannerKind(run));
			for (const t of THRESHOLDS) expect(bannerTexts(run, t), `${run.id} ${t}`).toEqual(old.bannerTexts(run, t));
		}
		for (const topScore of SCORES) for (const hitCount of [0, 1, 3]) {
			expect(bannerKind({ topScore, hitCount })).toBe(old.bannerKind({ topScore, hitCount }));
			expect(bannerTexts({ topScore, hitCount }, 85)).toEqual(old.bannerTexts({ topScore, hitCount }, 85));
		}
	});

	it('AC3 the "Decision recorded" toast matches the old component', async () => {
		const decisionToast = need((await rules()).decisionToast, 'decisionToast');
		for (const d of DECISIONS) expect(decisionToast({ id: 'SCR-09026' }, { decision: d })).toEqual(old.decisionToast({ id: 'SCR-09026' }, { decision: d }));
		expect(decisionToast({ id: 'SCR-1' }, { decision: 'true_match' })).toEqual({ title: 'Decision recorded', message: 'SCR-1: true match' });
	});
});
