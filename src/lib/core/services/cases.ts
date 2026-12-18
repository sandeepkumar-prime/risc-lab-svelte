// The reference's CaseService (core/services/case.service.ts), ported for RISC-47 (get) and RISC-48 (the writes):
// one request each through RISC-11's `api`, with the old method, path and body.
import { api } from '../http/api';
import type { Case, CaseDetail, CaseDocument, CaseStatus, Note } from '../models';

/** The old update's patch: priority, summary or title, and the assignee (null for the team queue). */
export type CasePatch = Partial<Pick<Case, 'priority' | 'summary' | 'title'>> & { assigneeId?: string | null };

export const cases = {
	get: (id: string) => api.get<CaseDetail>(`/api/cases/${id}`),
	update: (id: string, patch: CasePatch) => api.patch<Case>(`/api/cases/${id}`, patch),
	transition: (id: string, to: CaseStatus, comment?: string) => api.post<Case>(`/api/cases/${id}/transition`, { to, comment }),
	addNote: (id: string, text: string) => api.post<Note>(`/api/cases/${id}/notes`, { text }),
	// Only metadata is sent, as the old code did: the mock back end does not store file contents.
	uploadDocument: (id: string, file: { name: string; size: number }) => api.post<CaseDocument>(`/api/cases/${id}/documents`, file),
	deleteDocument: (id: string, docId: string) => api.delete<unknown>(`/api/cases/${id}/documents/${docId}`)
};
