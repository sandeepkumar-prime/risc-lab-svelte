// The reference's SarService (core/services/compliance.service.ts), ported for RISC-47: its read, one request
// through RISC-11's `api`. RISC-48 adds createFromCase; the SAR pages add the rest.
import { api } from '../http/api';
import type { Sar } from '../models';

export const sars = {
	get: (id: string) => api.get<Sar>(`/api/sars/${id}`)
};
