// The reference's AdminService (core/services/compliance.service.ts), ported for RISC-61: the user list and the change
// of one user, each one request through RISC-11's `api`. RISC-62 adds the audit read.
// Not referenceData.users(): that list is kept for the session, and the old page read the users afresh.
import { api } from '../http/api';
import type { AuditEntry, ListQuery, Paged, User } from '../models';
import { toQuery } from './http-params';

export const admin = {
	users: () => api.get<User[]>('/api/users'),
	/** The audit trail's page of entries, with the old toParams rules (RISC-62). */
	audit: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<AuditEntry>>(`/api/audit${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined),
	updateUser: (id: string, patch: Partial<Pick<User, 'role' | 'active' | 'team'>>) => api.patch<User>(`/api/users/${id}`, patch)
};
