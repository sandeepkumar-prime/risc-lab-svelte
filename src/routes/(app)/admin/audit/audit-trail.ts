// The old audit trail's logic (risc-lab cba2465, features/admin/audit-trail.component.ts), kept apart from the page:
// the filters in the query string with defaults left out, the record links and the exported text. RISC-62 AC3
// compares each with the old lines. The encoders are Angular's router's (encodeUriQuery, encodeUriSegment); the few
// lines are copied from screening/history rather than shared, so a merged page does not change.
import type { AuditEntry } from '../../../../lib/core/models';

export type AuditFilters = { q: string; entityType: string; actor: string; page: number; pageSize: number };

export const DEFAULTS: AuditFilters = { q: '', entityType: '', actor: '', page: 1, pageSize: 25 };

export const ENTITY_TYPES: readonly AuditEntry['entityType'][] = ['alert', 'case', 'customer', 'sar', 'rule', 'screening', 'user', 'session'];

const ENTITY_LINK: Partial<Record<AuditEntry['entityType'], string>> = {
	alert: '/alerts',
	case: '/cases',
	customer: '/customers',
	sar: '/sar',
	rule: '/rules'
};

const KEYS = Object.keys(DEFAULTS) as (keyof AuditFilters)[];

/** The filters a query string holds; a page or size that is not a number, or is 0, is the default. */
export function parse(params: Pick<URLSearchParams, 'get'>): AuditFilters {
	const out: AuditFilters = { ...DEFAULTS };
	for (const k of KEYS) {
		const v = params.get(k);
		if (v === null) continue;
		if (k === 'page' || k === 'pageSize') out[k] = Number(v) || DEFAULTS[k];
		else out[k] = v;
	}
	return out;
}

/** encodeURIComponent with @ : $ , kept, as Angular's router has it. */
function encodeString(s: string): string {
	return encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',');
}
const encodeQuery = (s: string) => encodeString(s).replace(/%3B/gi, ';');
const encodeSegment = (s: string) => encodeString(s).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/%26/gi, '&');

/** The query string the old update() navigated to: back to page 1, the patch applied, defaults left out. */
export function updateSearch(filters: AuditFilters, patch: Partial<AuditFilters>): string {
	const next: AuditFilters = { ...filters, page: 1, ...patch };
	const parts = KEYS.filter((k) => next[k] !== DEFAULTS[k]).map((k) => `${k}=${encodeQuery(String(next[k]))}`);
	return parts.length ? `?${parts.join('&')}` : '';
}

/** Whether two query strings are the same address, however they are encoded: the old router then did not navigate. */
export function sameSearch(a: string, b: string): boolean {
	return new URLSearchParams(a).toString() === new URLSearchParams(b).toString();
}

/** The old [routerLink]="[link, entityId]": alert, case, customer, SAR and rule entries only. */
export function recordHref(entry: Pick<AuditEntry, 'entityType' | 'entityId'>): string | null {
	const base = ENTITY_LINK[entry.entityType];
	return base ? `${base}/${encodeSegment(entry.entityId)}` : null;
}

/** The old exportCsv text: a header, every value quoted, quotes doubled, no newline at the end. */
export function auditCsv(items: AuditEntry[]): string {
	const rows = [['timestamp', 'actor', 'action', 'entity_type', 'entity_id', 'details'], ...items.map((e) => [e.at, e.actor, e.action, e.entityType, e.entityId, e.details])];
	return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
}

export const csvName = (page: number) => `riskguard-audit-page${page}.csv`;
