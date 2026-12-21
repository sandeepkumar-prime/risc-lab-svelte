// The reference's ScreeningService (core/services/compliance.service.ts), ported for RISC-56: its four calls, each
// one request through RISC-11's `api`, with the old toParams rules (toQuery) for the two list reads. RISC-57's
// history and watchlist pages reuse history, decide and watchlist.
import { api } from '../http/api';
import type { ListQuery, Paged, ScreeningRequest, ScreeningRun, WatchlistEntry } from '../models';
import { toQuery } from './http-params';

export const screening = {
	search: (req: ScreeningRequest) => api.post<ScreeningRun>('/api/screening/search', req),
	history: (query: ListQuery) => api.get<Paged<ScreeningRun>>(`/api/screening/history${toQuery(query as Record<string, unknown>)}`),
	decide: (id: string, decision: ScreeningRun['decision'], comment?: string) =>
		api.patch<ScreeningRun>(`/api/screening/history/${id}`, { decision, comment }),
	watchlist: (query: ListQuery) => api.get<Paged<WatchlistEntry>>(`/api/watchlist${toQuery(query as Record<string, unknown>)}`)
};
