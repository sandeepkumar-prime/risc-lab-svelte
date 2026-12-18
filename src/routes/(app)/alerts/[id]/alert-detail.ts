// The old AlertDetailComponent's rules (risc-lab cba2465, features/alerts/alert-detail.component.ts), kept apart
// from the page so they are tested without a browser: the close reasons, when an alert is open, the tabs, the
// activity totals, the disposition text, the escalate dialog's defaults and request, and the two user lists.
import type { Alert, AlertDetail, Case, Transaction, User } from '../../../../lib/core/models';

export const FP_REASONS: readonly string[] = [
	'Activity consistent with customer profile',
	'Documented business rationale provided',
	'Known counterparty / internal transfer',
	'Duplicate of previously reviewed alert',
	'Data quality issue'
];
export const TP_REASONS: readonly string[] = [
	'Confirmed suspicious; reported via existing case',
	'Customer exited per policy',
	'Referred to fraud team'
];

export type CloseKind = 'closed_fp' | 'closed_tp';

/** Escalate dialog state: the old escalateMode, escalateCaseId, escalateTitle, ... fields. */
export interface EscalateState {
	mode: 'new' | 'existing';
	caseId: string;
	title: string;
	summary: string;
	/** '' for "Leave in team queue". */
	assigneeId: string;
}

export interface UserOption {
	id: string;
	label: string;
}

export const isOpen = (alert: Pick<Alert, 'status'> | null | undefined): boolean =>
	!!alert && (alert.status === 'new' || alert.status === 'in_review');

export function detailTabs(alert: Pick<AlertDetail, 'transactions' | 'notes' | 'timeline'>) {
	return [
		{ id: 'overview', label: 'Overview' },
		{ id: 'transactions', label: 'Transactions', count: alert.transactions.length },
		{ id: 'notes', label: 'Notes', count: alert.notes.length },
		{ id: 'timeline', label: 'History', count: alert.timeline.length }
	];
}

export function activityTotals(tx: Pick<Transaction, 'direction' | 'amount' | 'counterpartyCountry'>[]) {
	return {
		inflow: tx.filter((t) => t.direction === 'in').reduce((s, t) => s + t.amount, 0),
		outflow: tx.filter((t) => t.direction === 'out').reduce((s, t) => s + t.amount, 0),
		countries: [...new Set(tx.map((t) => t.counterpartyCountry))]
	};
}

export const disposition = (reason: string, comment: string): string =>
	comment.trim() ? `${reason} – ${comment.trim()}` : reason;

export function escalateDefaults(
	alert: Pick<AlertDetail, 'customerName' | 'ruleName' | 'amount' | 'transactions'>,
	customerCases: Pick<Case, 'id'>[]
): EscalateState {
	return {
		mode: customerCases.length ? 'existing' : 'new',
		caseId: customerCases[0]?.id ?? '',
		title: `${alert.customerName} – ${alert.ruleName}`,
		summary: `${alert.ruleName} triggered on ${alert.transactions.length} transaction(s) totalling $${Math.round(alert.amount).toLocaleString('en-US')}.`,
		assigneeId: ''
	};
}

export const escalatePayload = (s: EscalateState) =>
	s.mode === 'existing' ? { caseId: s.caseId } : { title: s.title, summary: s.summary, assigneeId: s.assigneeId || undefined };

/** The old users$: active users who are not admins, in the API's order. */
export const assigneeOptions = (users: User[]): UserOption[] =>
	users.filter((u) => u.active && u.role !== 'admin').map((u) => ({ id: u.id, label: u.name }));

/** The escalate dialog's investigators: users$ without analysts, as "name · team". */
export const investigatorOptions = (users: User[]): UserOption[] =>
	users
		.filter((u) => u.active && u.role !== 'admin' && u.role !== 'analyst')
		.map((u) => ({ id: u.id, label: `${u.name} · ${u.team}` }));

/** Angular's query encoding (encodeUriQuery): encodeURIComponent with @ : $ , ; kept as they are. */
const encodeQuery = (s: string): string =>
	encodeURIComponent(s).replace(/%40/g, '@').replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',').replace(/%3B/gi, ';');

/** The old routerLink="/screening" [queryParams]="{ name, country }". */
export const screeningLink = (name: string, country: string): string =>
	`/screening?name=${encodeQuery(name)}&country=${encodeQuery(country)}`;

/** The old `number` pipe (digitsInfo 1.0-3, en-US), for the rule's parameters. */
export const ruleNumber = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 3 });
