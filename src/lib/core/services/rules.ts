// The reference's RuleService (core/services/compliance.service.ts lines 90-108), ported for RISC-60: one request
// each through RISC-11's `api`, with the old method, path and body. The rule library and the rule editor read it.
import { api, type RequestOptions } from '../http/api';
import type { BacktestResult, Rule, RuleParam } from '../models';

/** The old save's patch: any of enabled, severity, description and params, sent as given. */
export type RulePatch = Partial<Pick<Rule, 'enabled' | 'severity' | 'description' | 'params'>>;

export const rules = {
	list: () => api.get<Rule[]>('/api/rules'),
	get: (id: string) => api.get<Rule>(`/api/rules/${id}`),
	save: (id: string, patch: RulePatch) => api.put<Rule>(`/api/rules/${id}`, patch),
	// `options` carries the signal that drops the request (the editor's forkJoin); without it, the old two-argument post.
	backtest: (id: string, params: RuleParam[], days: number, options?: RequestOptions) =>
		options
			? api.post<BacktestResult>(`/api/rules/${id}/backtest`, { params, days }, options)
			: api.post<BacktestResult>(`/api/rules/${id}/backtest`, { params, days })
};
