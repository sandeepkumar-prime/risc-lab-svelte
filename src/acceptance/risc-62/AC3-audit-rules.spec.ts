// RISC-62 AC3: the audit trail's rules give the old component's results for the same inputs. The `old` functions are
// the old lines (risc-lab cba2465, features/admin/audit-trail.component.ts), with `this` made a parameter; Angular's
// router is stood in for by its own encoders (encodeUriQuery, encodeUriSegment) and its rule that a null parameter is
// left out. The module is found by path, so a missing module or export fails test by test and not the type check.
// The contract is the design's (docs/cards/RISC-62.md, Plan).
import { describe, expect, it } from 'vitest';
import type { AuditEntry } from '../../lib/core/models';

type Filters = { q: string; entityType: string; actor: string; page: number; pageSize: number };

interface RulesModule {
	DEFAULTS?: Filters;
	ENTITY_TYPES?: readonly string[];
	parse?: (params: URLSearchParams) => Filters;
	updateSearch?: (filters: Filters, patch: Partial<Filters>) => string;
	sameSearch?: (a: string, b: string) => boolean;
	recordHref?: (entry: Pick<AuditEntry, 'entityType' | 'entityId'>) => string | null;
	auditCsv?: (items: AuditEntry[]) => string;
	csvName?: (page: number) => string;
}

const RULES_PATH = '/src/routes/(app)/admin/audit/audit-trail.ts';
const modules = import.meta.glob('/src/routes/**/admin/audit/audit-trail.ts');

async function rule<K extends keyof RulesModule>(name: K): Promise<NonNullable<RulesModule[K]>> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-62 is not built yet)`);
	const value = ((await importer()) as RulesModule)[name];
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-62 is not built yet)`);
	return value as NonNullable<RulesModule[K]>;
}

// ---- The old code ----
const DEFAULTS: Filters = { q: '', entityType: '', actor: '', page: 1, pageSize: 25 };
const KEYS = Object.keys(DEFAULTS) as (keyof Filters)[];
const ENTITY_LINK: Partial<Record<AuditEntry['entityType'], string>> = { alert: '/alerts', case: '/cases', customer: '/customers', sar: '/sar', rule: '/rules' };

const encodeString = (s: string) => encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',');
const encodeQuery = (s: string) => encodeString(s).replace(/%3B/gi, ';');
const encodeSegment = (s: string) => encodeString(s).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/%26/gi, '&');

function serialize(params: Record<string, string | number | null>): string {
	const parts = Object.entries(params)
		.filter(([, v]) => v !== null)
		.map(([k, v]) => `${encodeQuery(k)}=${encodeQuery(String(v))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

const old = {
	parse(p: URLSearchParams): Filters {
		const out: Filters = { ...DEFAULTS };
		KEYS.forEach((k) => {
			const v = p.get(k);
			if (v === null) return;
			if (k === 'page' || k === 'pageSize') out[k] = Number(v) || DEFAULTS[k];
			else out[k] = v;
		});
		return out;
	},
	update(filters: Filters, patch: Partial<Filters>): string {
		const next = { ...filters, page: 1, ...patch };
		const queryParams: Record<string, string | number | null> = {};
		KEYS.forEach((k) => (queryParams[k] = next[k] === DEFAULTS[k] ? null : next[k]));
		return serialize(queryParams);
	},
	href(e: Pick<AuditEntry, 'entityType' | 'entityId'>): string | null {
		const l = ENTITY_LINK[e.entityType];
		return l ? `${l}/${encodeSegment(e.entityId)}` : null;
	},
	csv(items: AuditEntry[]): string {
		const rows = [['timestamp', 'actor', 'action', 'entity_type', 'entity_id', 'details'], ...items.map((e) => [e.at, e.actor, e.action, e.entityType, e.entityId, e.details])];
		return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
	}
};

const QUERIES = [
	'',
	'?q=AL-00051',
	'?q=a%20b%26c%3Dd',
	'?entityType=sar',
	'?actor=Mei%20Lin',
	'?actor=System&entityType=case&q=x&page=3&pageSize=50',
	'?page=9999',
	'?page=abc&pageSize=7',
	'?page=0&pageSize=0',
	'?page=-2&pageSize=2.5',
	'?entityType=nonsense&actor=Nobody',
	'?sort=at&dir=asc&page=2',
	'?q=&entityType=&page=1&pageSize=25'
];

const entry = (over: Partial<AuditEntry> = {}): AuditEntry => ({
	id: 'AU-1',
	at: '2026-12-01T10:00:00.000Z',
	actor: 'Arjun Mehta',
	action: 'alert.assign',
	entityType: 'alert',
	entityId: 'AL-00051',
	details: 'Assigned to Arjun Mehta',
	...over
});

describe('RISC-62 AC3 the audit trail rules', () => {
	it('AC3 the defaults and the record types are the old ones', async () => {
		expect(await rule('DEFAULTS')).toStrictEqual(DEFAULTS);
		expect([...(await rule('ENTITY_TYPES'))]).toStrictEqual(['alert', 'case', 'customer', 'sar', 'rule', 'screening', 'user', 'session']);
	});

	it('AC3 a query string gives the same filters as the old parse', async () => {
		const parse = await rule('parse');
		for (const q of QUERIES) expect(parse(new URLSearchParams(q)), q).toStrictEqual(old.parse(new URLSearchParams(q)));
	});

	it('AC3 a change writes the same address as the old update: page 1, defaults left out', async () => {
		const updateSearch = await rule('updateSearch');
		const patches: Partial<Filters>[] = [
			{ q: 'AL-00051' },
			{ q: '' },
			{ q: 'a b&c=d;e@f:g$h,i/j?k#l' },
			{ entityType: 'sar' },
			{ entityType: '' },
			{ actor: 'Mei Lin' },
			{ actor: 'System' },
			{ page: 4 },
			{ page: 1 },
			{ pageSize: 50 },
			{ pageSize: 25 }
		];
		for (const q of QUERIES) {
			const f = old.parse(new URLSearchParams(q));
			for (const patch of patches) expect(updateSearch(f, patch), `${q} + ${JSON.stringify(patch)}`).toBe(old.update(f, patch));
		}
	});

	it('AC3 two query strings are the same address however they are encoded', async () => {
		const sameSearch = await rule('sameSearch');
		expect(sameSearch('?actor=Mei%20Lin', '?actor=Mei+Lin')).toBe(true);
		expect(sameSearch('', '')).toBe(true);
		expect(sameSearch('?page=2', '?page=3')).toBe(false);
		expect(sameSearch('', '?page=2')).toBe(false);
	});

	it('AC3 alert, case, customer, SAR and rule entries link to their record; other types never do', async () => {
		const recordHref = await rule('recordHref');
		const types: AuditEntry['entityType'][] = ['alert', 'case', 'customer', 'sar', 'rule', 'screening', 'user', 'session'];
		const ids = ['AL-00051', 'CS-02051', 'C10001', 'SAR-00501', 'R001', 'SCR-09001', 'U001', 'AL-00001,AL-00002,AL-00003', 'a b(c)&d'];
		for (const entityType of types) for (const entityId of ids) expect(recordHref({ entityType, entityId }), `${entityType} ${entityId}`).toBe(old.href({ entityType, entityId }));
		expect(recordHref({ entityType: 'case', entityId: 'CS-02051' })).toBe('/cases/CS-02051');
		expect(recordHref({ entityType: 'session', entityId: 'U001' })).toBeNull();
	});

	it('AC3 the exported text is the old one: a header, every value quoted, quotes doubled, no newline at the end', async () => {
		const auditCsv = await rule('auditCsv');
		const items = [
			entry(),
			entry({ id: 'AU-2', actor: 'System', action: 'session.login', entityType: 'session', entityId: 'U001', details: 'Said "hello", then left\nand came back' }),
			entry({ id: 'AU-3', details: '' })
		];
		expect(auditCsv(items)).toBe(old.csv(items));
		expect(auditCsv([])).toBe(old.csv([]));
		const many = Array.from({ length: 25 }, (_, i) => entry({ id: `AU-${i}`, entityId: `AL-${i}` }));
		expect(auditCsv(many).split('\n')).toHaveLength(26);
		expect(auditCsv(many).endsWith('\n')).toBe(false);
	});

	it('AC3 the exported file is named after the page in the address', async () => {
		const csvName = await rule('csvName');
		expect(csvName(1)).toBe('riskguard-audit-page1.csv');
		expect(csvName(9999)).toBe('riskguard-audit-page9999.csv');
	});
});
