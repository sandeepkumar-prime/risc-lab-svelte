// The reference's CaseService (core/services/case.service.ts), ported for RISC-47: its read, one request through
// RISC-11's `api`. RISC-48 adds the writes (update, transition, addNote, uploadDocument, deleteDocument).
import { api } from '../http/api';
import type { CaseDetail } from '../models';

export const cases = {
	get: (id: string) => api.get<CaseDetail>(`/api/cases/${id}`)
};
