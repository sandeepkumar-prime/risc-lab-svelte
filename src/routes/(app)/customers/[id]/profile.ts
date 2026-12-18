// The old customer profile's logic (risc-lab cba2465, features/customers/customer-detail.component.{ts,html}),
// RISC-30: the component's getters and the template's inline expressions as plain functions, so they can be
// tested without the page. Each body is the old one, unchanged.
import type { Series } from '../../../../lib/charts';
import type { FxRates } from '../../../../lib/core/reference';
import type { Account, Customer, CustomerProfile, RiskLevel } from '../../../../lib/core/models';

export const DOC_LABEL: Record<string, string> = {
	passport: 'Passport',
	national_id: 'National ID',
	utility_bill: 'Proof of address (utility bill)',
	incorporation: 'Certificate of incorporation',
	ubo_declaration: 'Ultimate beneficial owner declaration',
	bank_statement: 'Bank statement'
};

export interface ProfileTab {
	id: string;
	label: string;
	count?: number;
}

export function profileTabs(p: CustomerProfile): ProfileTab[] {
	return [
		{ id: 'overview', label: 'Overview' },
		{ id: 'risk', label: 'Risk assessment' },
		{ id: 'accounts', label: 'Accounts', count: p.customer.accounts.length },
		{ id: 'kyc', label: 'KYC documents', count: p.customer.documents.length },
		{ id: 'alerts', label: 'Alerts', count: p.alerts.length },
		{ id: 'cases', label: 'Cases', count: p.cases.length }
	];
}

export function activitySeries(p: CustomerProfile): Series[] {
	return [
		{ name: 'Inflow', color: '#10b981', values: p.monthlyActivity.map((m) => m.inflow) },
		{ name: 'Outflow', color: '#6366f1', values: p.monthlyActivity.map((m) => m.outflow) }
	];
}

export function activityLabels(p: CustomerProfile): string[] {
	return p.monthlyActivity.map((m) => m.label);
}

export function lastMonthVolume(p: CustomerProfile): number {
	const last = p.monthlyActivity[p.monthlyActivity.length - 1];
	return last ? last.inflow + last.outflow : 0;
}

export function volumeRatio(p: CustomerProfile): number {
	const c = p.customer;
	return c.expectedMonthlyVolume ? Math.round((lastMonthVolume(p) / c.expectedMonthlyVolume) * 100) : 0;
}

export function reviewOverdue(c: Customer): boolean {
	return Date.parse(c.nextReviewAt) < Date.now();
}

export function openAlerts(p: CustomerProfile): number {
	return p.alerts.filter((a) => a.status === 'new' || a.status === 'in_review').length;
}

export function toUsd(a: Account, fx: FxRates | null): number | null {
	const rate = fx?.rates[a.currency];
	return rate ? a.balance / rate : null;
}

export function totalUsd(c: Customer, fx: FxRates | null): number {
	return c.accounts.reduce((s, a) => s + (toUsd(a, fx) ?? 0), 0);
}

/** The risk tab's sentence: "36 months · Standard due diligence". */
export function reviewCycle(level: RiskLevel): string {
	const months = level === 'low' ? '36' : level === 'medium' ? '24' : '12';
	const diligence = level === 'high' || level === 'critical' ? 'Enhanced due diligence (EDD) required' : 'Standard due diligence';
	return `${months} months · ${diligence}`;
}

/** The factor bar's score, capped at 100 as the old template did. */
export function factorScore(score: number): number {
	return score > 100 ? 100 : score;
}

export function factorColor(score: number): string {
	return score >= 80 ? '#ef4444' : score >= 50 ? '#f97316' : score >= 25 ? '#f59e0b' : '#10b981';
}

/** The old `number: '1.0-0'` pipe (en-US): grouped, no decimals, half away from zero. */
export function wholeNumber(value: number): string {
	return new Intl.NumberFormat('en-US', { minimumIntegerDigits: 1, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
}

/** The review toast's month, as the old page wrote it (browser time zone, not the date pipe). */
export function nextReviewMonth(nextReviewAt: string): string {
	return new Date(nextReviewAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}
