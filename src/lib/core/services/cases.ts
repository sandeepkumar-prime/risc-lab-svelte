// The reference's CaseService (core/services/case.service.ts): `list` ported for RISC-36, the one case call the
// alert investigation page makes ("Add to existing case"), with the old toParams rules (toQuery); `get` ported for
// RISC-47, its read, one request through RISC-11's `api`. RISC-48 adds the writes (update, transition, addNote,
// uploadDocument, deleteDocument). RISC-51's case list page reads the same `list`.
import { api } from '../http/api';
import type { Case, CaseDetail, ListQuery, Paged } from '../models';
import { toQuery } from './http-params';

export const cases = {
	/** A newer load cancels an older one through `signal`, as the old page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Case>>(`/api/cases${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	get: (id: string) => api.get<CaseDetail>(`/api/cases/${id}`)
};
