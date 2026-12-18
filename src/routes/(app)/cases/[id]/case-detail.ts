// The old case detail page's rules (risc-lab cba2465, features/cases/case-detail.component.ts getters and
// workflow-stepper.component.ts `current`), RISC-47, as pure functions beside the page so they are tested
// without a browser. Each keeps the old getter's behaviour, quirks included.
import type { CaseDetail, CaseDocument, CaseStatus, Role, User } from '../../../../lib/core/models';
import type { ConfirmOptions } from '../../../../lib/core/services/confirm.svelte';
// Through the app's door into the reference code (RISC-11), as every page reaches utils/workflow.ts.
import { CASE_TRANSITIONS, canTransition, type CaseTransition } from '../../../../lib/core/reference';
import { FLOW } from '../../../../lib/case-flow';

// The stepper's steps and `current` live with the stepper, which draws from them; they are the page's rules too.
export { FLOW, stepIndex } from '../../../../lib/case-flow';

/** The old MAX_UPLOAD: 10 MB per evidence file (RISC-48 uses it). */
export const MAX_UPLOAD = 10 * 1024 * 1024;

export type DetailTab = { id: string; label: string; count?: number };
export type Counterparty = { name: string; country: string; count: number; amount: number };
export type AllowedTransition = CaseTransition & { allowed: boolean };

/**
 * The old `reached` getter: the furthest step whose name (lower case, its first `_` read as a space) appears in
 * a timeline message, else "open".
 */
export function reached(timeline: Pick<CaseDetail['timeline'][number], 'message'>[] | null | undefined): CaseStatus {
	const msgs = (timeline ?? []).map((e) => e.message.toLowerCase());
	let best = 0;
	FLOW.forEach((s, i) => {
		if (msgs.some((m) => m.includes(s.replace('_', ' ')))) best = Math.max(best, i);
	});
	return FLOW[best];
}

/** The old `tabs` getter: five tabs, every one but Overview with its count. */
export function detailTabs(c: Pick<CaseDetail, 'transactions' | 'notes' | 'documents' | 'timeline'>): DetailTab[] {
	return [
		{ id: 'overview', label: 'Overview' },
		{ id: 'transactions', label: 'Transactions', count: c.transactions.length },
		{ id: 'notes', label: 'Notes', count: c.notes.length },
		{ id: 'documents', label: 'Evidence', count: c.documents.length },
		{ id: 'timeline', label: 'Timeline', count: c.timeline.length }
	];
}

/** The old `counterparties` getter: grouped by name and country, largest summed amount first (the page shows six). */
export function counterparties(
	transactions: Pick<CaseDetail['transactions'][number], 'counterparty' | 'counterpartyCountry' | 'amount'>[]
): Counterparty[] {
	const groups = new Map<string, Counterparty>();
	for (const t of transactions) {
		const key = `${t.counterparty}|${t.counterpartyCountry}`;
		const e = groups.get(key) ?? { name: t.counterparty, country: t.counterpartyCountry, count: 0, amount: 0 };
		e.count++;
		e.amount += t.amount;
		groups.set(key, e);
	}
	return [...groups.values()].sort((a, b) => b.amount - a.amount);
}

/** The old `isActive` getter: a case is shown and not closed. */
export function isActive(c: Pick<CaseDetail, 'status'> | null | undefined): boolean {
	return !!c && c.status !== 'closed';
}

/** The old `transitions` getter: the status's transitions, each allowed or not for the role; none without a user. */
export function transitionsFor(status: CaseStatus, role: Role | null | undefined): AllowedTransition[] {
	if (!role) return [];
	return CASE_TRANSITIONS[status].map((t) => ({ ...t, allowed: canTransition(t, role) }));
}

/** The old `investigators$`: active users who are neither analysts nor admins, in the order given. */
export function investigatorOptions(users: User[]): User[] {
	return users.filter((x) => x.active && x.role !== 'analyst' && x.role !== 'admin');
}

/** The old `title` attribute of a locked transition button. */
export function lockTitle(t: AllowedTransition): string | undefined {
	return t.allowed ? undefined : `Requires ${(t.roles ?? []).join(' / ')}`;
}

/** The old `runTransition`'s confirm options (RISC-48): the target's first `_` read as a space, danger to close. */
export function transitionConfirm(caseId: string, t: CaseTransition): ConfirmOptions {
	return {
		title: t.label,
		message: `Move ${caseId} to “${t.to.replace('_', ' ')}”. This is recorded in the case timeline and audit trail.`,
		confirmLabel: t.label,
		commentLabel: t.requiresComment ? 'Comment' : 'Comment (optional)',
		commentRequired: t.requiresComment,
		danger: t.to === 'closed'
	};
}

/** The old `removeDocument`'s confirm options (RISC-48). */
export function removeConfirm(caseId: string, doc: Pick<CaseDocument, 'name'>): ConfirmOptions {
	return { title: 'Remove evidence?', message: `${doc.name} will be removed from ${caseId}.`, confirmLabel: 'Remove', danger: true };
}

/** The old `onFiles` size check (RISC-48): a file over 10 MB (strictly) is refused with this toast; else null. */
export function tooLarge(file: { name: string; size: number }): { title: string; message: string } | null {
	return file.size > MAX_UPLOAD ? { title: 'File too large', message: `${file.name} exceeds the 10 MB limit.` } : null;
}
