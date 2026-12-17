// The reference's CustomerService (core/services/customer.service.ts), ported for RISC-29: its seven calls,
// each one request through RISC-11's `api`, with the old toParams rules (toQuery) for the two list reads.
import { api } from '../http/api';
import type {
	Account,
	Customer,
	CustomerProfile,
	ListQuery,
	OnboardingRequest,
	OnboardingResult,
	Paged,
	RiskLevel,
	Transaction
} from '../models';
import { toQuery } from './http-params';

export interface TransactionPage extends Paged<Transaction> {
	totals: { inflow: number; outflow: number; flagged: number };
}

export const customers = {
	/** A newer list load cancels an older one through `signal`, as the old page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Customer>>(`/api/customers${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	profile: (id: string) => api.get<CustomerProfile>(`/api/customers/${id}`),
	onboard: (req: OnboardingRequest) => api.post<OnboardingResult>('/api/customers', req),
	completeReview: (id: string) => api.patch<Customer>(`/api/customers/${id}`, { action: 'complete_review' }),
	overrideRisk: (id: string, riskOverride: RiskLevel, reason: string) =>
		api.patch<Customer>(`/api/customers/${id}`, { riskOverride, reason }),
	setAccountStatus: (id: string, accountId: string, accountStatus: Account['status']) =>
		api.patch<Customer>(`/api/customers/${id}`, { accountId, accountStatus }),
	transactions: (query: ListQuery) =>
		api.get<TransactionPage>(`/api/transactions${toQuery(query as Record<string, unknown>)}`)
};
