// The reference's AlertService (core/services/alert.service.ts), ported for RISC-16: its seven calls, each one
// request through RISC-11's `api`, with the old toParams rules (toQuery) for the list read. The JSON bodies keep
// the old key order, and a key whose value is undefined is dropped when the body is sent, as HttpClient did.
import { api } from '../http/api';
import type { Alert, AlertDetail, AlertStatus, Case, ListQuery, Note, Paged } from '../models';
import { toQuery } from './http-params';

export interface EscalatePayload {
	caseId?: string;
	title?: string;
	summary?: string;
	assigneeId?: string;
}

export const alerts = {
	/** A newer list load cancels an older one through `signal`, as the old page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Alert>>(`/api/alerts${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	get: (id: string) => api.get<AlertDetail>(`/api/alerts/${id}`),
	assign: (id: string, assigneeId: string | null) => api.patch<Alert>(`/api/alerts/${id}`, { assigneeId }),
	setStatus: (id: string, status: AlertStatus, disposition?: string) =>
		api.patch<Alert>(`/api/alerts/${id}`, { status, disposition }),
	bulkAssign: (ids: string[], assigneeId: string | null) =>
		api.post<{ updated: number }>('/api/alerts/bulk-assign', { ids, assigneeId }),
	addNote: (id: string, text: string) => api.post<Note>(`/api/alerts/${id}/notes`, { text }),
	escalate: (id: string, payload: EscalatePayload) => api.post<Case>(`/api/alerts/${id}/escalate`, payload)
};
