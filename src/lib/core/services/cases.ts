// The reference's CaseService (core/services/case.service.ts), ported for RISC-47: its read, one request through
// RISC-11's `api`. RISC-48 adds the writes (update, transition, addNote, uploadDocument, deleteDocument).
// RISC-51 adds the list read, with the old toParams rules (toQuery), the same line as RISC-36's.
import { api } from '../http/api';
import type { Case, CaseDetail, ListQuery, Paged } from '../models';
import { toQuery } from './http-params';

export const cases = {
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Case>>(`/api/cases${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	get: (id: string) => api.get<CaseDetail>(`/api/cases/${id}`)
};
