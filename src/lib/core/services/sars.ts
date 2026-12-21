// The reference's SarService (core/services/compliance.service.ts), ported for RISC-47 (get) and RISC-48
// (createFromCase): one request each through RISC-11's `api`. The SAR pages add the rest.
import { api } from '../http/api';
import type { Sar } from '../models';

export const sars = {
	get: (id: string) => api.get<Sar>(`/api/sars/${id}`),
	createFromCase: (caseId: string) => api.post<Sar>('/api/sars', { caseId })
};
