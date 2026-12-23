// The reference's DashboardService (core/services/compliance.service.ts), ported for RISC-24: the four
// calls the shell and the dashboard page make, each one request through RISC-11's `api`.
import { api } from '../http/api';
import type { DashboardSummary, AppNotification, SearchResults } from '../models';
import { toQuery } from './http-params';

export const dashboard = {
	/** A Refresh cancels the load before it through `signal`, as the old page's switchMap did (RISC-55). */
	summary: (signal?: AbortSignal) => api.get<DashboardSummary>('/api/dashboard/summary', { signal }),
	/** A newer search cancels an older one through `signal`, as the old shell's switchMap did. */
	search: (q: string, signal?: AbortSignal) => api.get<SearchResults>(`/api/search${toQuery({ q })}`, { signal }),
	notifications: () => api.get<AppNotification[]>('/api/notifications'),
	markAllRead: () => api.post<AppNotification[]>('/api/notifications/read-all', {})
};
