// The reference's CaseService (core/services/case.service.ts): `list` ported for RISC-36, the one case call the
// alert investigation page makes ("Add to existing case"), with the old toParams rules (toQuery); `get` ported for
// RISC-47, its read; RISC-48 the writes (update, transition, addNote, uploadDocument, deleteDocument); RISC-52 create. One request
// each through RISC-11's `api`, with the old method, path and body. RISC-51's case list page reads the same `list`.
import { api } from '../http/api';
import type { Case, CaseDetail, CaseDocument, CaseStatus, CaseType, ListQuery, Note, Paged, RiskLevel } from '../models';
import { toQuery } from './http-params';

/** The old update's patch: priority, summary or title, and the assignee (null for the team queue). */
export type CasePatch = Partial<Pick<Case, 'priority' | 'summary' | 'title'>> & { assigneeId?: string | null };

/** The old CreateCaseRequest (core/services/case.service.ts): assigneeId left out for the team queue. */
export interface CreateCaseRequest {
	title: string;
	type: CaseType;
	customerId: string;
	priority: RiskLevel;
	assigneeId?: string;
	summary: string;
	alertIds: string[];
}

export const cases = {
	/** A newer load cancels an older one through `signal`, as the old page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Case>>(`/api/cases${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	get: (id: string) => api.get<CaseDetail>(`/api/cases/${id}`),
	create: (req: CreateCaseRequest) => api.post<Case>('/api/cases', req),
	update: (id: string, patch: CasePatch) => api.patch<Case>(`/api/cases/${id}`, patch),
	transition: (id: string, to: CaseStatus, comment?: string) => api.post<Case>(`/api/cases/${id}/transition`, { to, comment }),
	addNote: (id: string, text: string) => api.post<Note>(`/api/cases/${id}/notes`, { text }),
	// Only metadata is sent, as the old code did: the mock back end does not store file contents.
	uploadDocument: (id: string, file: { name: string; size: number }) => api.post<CaseDocument>(`/api/cases/${id}/documents`, file),
	deleteDocument: (id: string, docId: string) => api.delete<unknown>(`/api/cases/${id}/documents/${docId}`)
};
