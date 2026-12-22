// The old CaseCreateComponent's rules (risc-lab cba2465, features/cases/case-create.component.ts), as pure functions
// beside the page, as case-list.ts does for the list (RISC-51). The page is markup over them (docs/cards/RISC-52.md).
import type { Alert, CaseType, Customer, RiskLevel, User } from '../../../../lib/core/models';
import type { CreateCaseRequest } from '../../../../lib/core/services/cases';

/** The old form's value, without the search text (old lines 20-28). */
export interface CaseForm {
	customerId: string;
	title: string;
	type: CaseType;
	priority: RiskLevel;
	assigneeId: string;
	summary: string;
	alertIds: string[];
}

export const DEFAULTS: CaseForm = { customerId: '', title: '', type: 'aml', priority: 'medium', assigneeId: '', summary: '', alertIds: [] };

/** The old selectCustomer's patch: priority from the risk level, type from a sanctions hit, alerts emptied, title prefilled when empty. */
export function fromCustomer(form: CaseForm, c: Customer): CaseForm {
	return {
		...form,
		customerId: c.id,
		priority: c.riskLevel,
		type: c.sanctionsHit ? 'sanctions' : 'aml',
		alertIds: [],
		title: form.title ? form.title : `${c.name} – `
	};
}

/** The old clearCustomer's patch. */
export function cleared(form: CaseForm): CaseForm {
	return { ...form, customerId: '', alertIds: [] };
}

/** The old toggleAlert. */
export function toggle(ids: readonly string[], id: string): string[] {
	return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

/** The old linkedAmount getter. */
export function linkedAmount(openAlerts: readonly Pick<Alert, 'id' | 'amount'>[], ids: readonly string[]): number {
	return openAlerts.filter((a) => ids.includes(a.id)).reduce((s, a) => s + a.amount, 0);
}

/**
 * Which controls fail their old validators. Angular's required fails only on ''; minLength and maxLength count the
 * raw value and pass an empty one.
 */
export function errors(form: CaseForm): { customerId: boolean; title: boolean; summary: boolean } {
	const t = form.title.length;
	const s = form.summary.length;
	return {
		customerId: form.customerId === '',
		title: t === 0 || t < 8 || t > 120,
		summary: s === 0 || s < 20
	};
}

/** The old submit body: every field but the search text, assigneeId last and left out for the team queue. */
export function toRequest(form: CaseForm): CreateCaseRequest {
	return {
		customerId: form.customerId,
		title: form.title,
		type: form.type,
		priority: form.priority,
		summary: form.summary,
		alertIds: [...form.alertIds],
		assigneeId: form.assigneeId || undefined
	};
}

/** The old investigators$: active investigators and compliance officers, in the order given. */
export function investigators(users: readonly User[]): User[] {
	return users.filter((u) => u.active && (u.role === 'investigator' || u.role === 'compliance_officer'));
}

/** The old search's switchMap condition: null asks nothing (no suggestions); else the customers.list query. */
export function searchFor(q: string, chosenName: string | undefined): { q: string; pageSize: number } | null {
	if (q.trim().length < 2 || q === chosenName) return null;
	return { q, pageSize: 6 };
}

/** The old search's debounceTime. */
export const SEARCH_DEBOUNCE_MS = 250;
