// The reference's SarService (core/services/compliance.service.ts), ported for RISC-47 (get) and RISC-48
// (createFromCase): one request each through RISC-11's `api`. The SAR pages add the rest: RISC-58 the list, with the
// old toParams rules (toQuery), as cases.list; RISC-59 the editor's save and workflow actions.
import { api } from '../http/api';
import type { ListQuery, Paged, Sar } from '../models';
import { toQuery } from './http-params';

export const sars = {
	/** A newer load cancels an older one through `signal`, as the old list page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Sar>>(`/api/sars${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	get: (id: string) => api.get<Sar>(`/api/sars/${id}`),
	createFromCase: (caseId: string) => api.post<Sar>('/api/sars', { caseId }),
	save: (sar: Sar) => api.put<Sar>(`/api/sars/${sar.id}`, sar),
	action: (id: string, action: SarAction, comment?: string) => api.post<Sar>(`/api/sars/${id}/${action}`, { comment })
};

export type SarAction = 'submit' | 'approve' | 'reject' | 'file';
