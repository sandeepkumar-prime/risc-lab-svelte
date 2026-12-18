// RISC-30: the old customer profile's logic (customer-detail.component.{ts,html}, risc-lab cba2465) in profile.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Account, Customer, CustomerProfile } from '../../../../lib/core/models';
import {
	DOC_LABEL,
	activityLabels,
	activitySeries,
	factorColor,
	factorScore,
	lastMonthVolume,
	openAlerts,
	profileTabs,
	reviewCycle,
	reviewOverdue,
	toUsd,
	totalUsd,
	volumeRatio,
	wholeNumber
} from './profile';

const account = (currency: string, balance: number): Account =>
	({ id: currency, number: currency, type: 'checking', currency, balance, openedAt: '', status: 'active' }) as Account;

function profile(over: Partial<CustomerProfile> = {}, customer: Partial<Customer> = {}): CustomerProfile {
	return {
		customer: { accounts: [], documents: [], expectedMonthlyVolume: 1000, nextReviewAt: '2030-01-01T00:00:00Z', ...customer } as Customer,
		alerts: [],
		cases: [],
		monthlyActivity: [],
		channelMix: [],
		...over
	};
}

const fx = { base: 'USD', rates: { USD: 1, EUR: 0.5 }, updatedAt: '', source: 'fallback' as const };

afterEach(() => vi.useRealTimers());

describe('profile.ts, the old component getters', () => {
	it('tabs carry the old counts', () => {
		const p = profile({ alerts: [{}, {}] as never, cases: [] }, { accounts: [account('USD', 1)], documents: [{}, {}, {}] as never });
		expect(profileTabs(p).map((t) => [t.id, t.label, t.count])).toEqual([
			['overview', 'Overview', undefined],
			['risk', 'Risk assessment', undefined],
			['accounts', 'Accounts', 1],
			['kyc', 'KYC documents', 3],
			['alerts', 'Alerts', 2],
			['cases', 'Cases', 0]
		]);
	});

	it('activity series, labels, last month and ratio', () => {
		const p = profile({ monthlyActivity: [{ label: 'Oct', inflow: 1, outflow: 2 }, { label: 'Nov', inflow: 600, outflow: 905 }] });
		expect(activityLabels(p)).toEqual(['Oct', 'Nov']);
		expect(activitySeries(p)).toEqual([
			{ name: 'Inflow', color: '#10b981', values: [1, 600] },
			{ name: 'Outflow', color: '#6366f1', values: [2, 905] }
		]);
		expect(lastMonthVolume(p)).toBe(1505);
		expect(volumeRatio(p)).toBe(151);
		expect(lastMonthVolume(profile())).toBe(0);
		expect(volumeRatio(profile({}, { expectedMonthlyVolume: 0 }))).toBe(0);
	});

	it('review overdue against now', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-11-20T10:00:00Z'));
		expect(reviewOverdue({ nextReviewAt: '2026-11-20T09:59:59Z' } as Customer)).toBe(true);
		expect(reviewOverdue({ nextReviewAt: '2026-11-20T10:00:00Z' } as Customer)).toBe(false);
	});

	it('open alerts count new and in review only', () => {
		const alerts = [{ status: 'new' }, { status: 'in_review' }, { status: 'closed' }, { status: 'escalated' }] as never;
		expect(openAlerts(profile({ alerts }))).toBe(2);
	});

	it('USD conversion: no rate gives null, the total skips it', () => {
		expect(toUsd(account('EUR', 100), fx)).toBe(200);
		expect(toUsd(account('JPY', 100), fx)).toBeNull();
		expect(toUsd(account('EUR', 100), null)).toBeNull();
		expect(totalUsd({ accounts: [account('EUR', 100), account('USD', 5), account('JPY', 9)] } as unknown as Customer, fx)).toBe(205);
	});

	it('review cycle sentence by level', () => {
		expect(reviewCycle('low')).toBe('36 months · Standard due diligence');
		expect(reviewCycle('medium')).toBe('24 months · Standard due diligence');
		expect(reviewCycle('high')).toBe('12 months · Enhanced due diligence (EDD) required');
		expect(reviewCycle('critical')).toBe('12 months · Enhanced due diligence (EDD) required');
	});

	it('factor bar: score capped at 100, colour bands', () => {
		expect([factorScore(150), factorScore(100), factorScore(7)]).toEqual([100, 100, 7]);
		expect([80, 79, 50, 49, 25, 24].map(factorColor)).toEqual(['#ef4444', '#f97316', '#f97316', '#f59e0b', '#f59e0b', '#10b981']);
	});

	it("the old number: '1.0-0' pipe", () => {
		expect(wholeNumber(0.15 * 100)).toBe('15');
		expect(wholeNumber(2.5)).toBe('3');
		expect(wholeNumber(1234.4)).toBe('1,234');
	});

	it('document labels, as the old DOC_LABEL', () => {
		expect(DOC_LABEL['utility_bill']).toBe('Proof of address (utility bill)');
		expect(Object.keys(DOC_LABEL)).toHaveLength(6);
	});
});
