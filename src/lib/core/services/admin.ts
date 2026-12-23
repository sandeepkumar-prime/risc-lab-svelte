// The reference's AdminService (core/services/compliance.service.ts), ported for RISC-61: the user list and the change
// of one user, each one request through RISC-11's `api`. RISC-62 adds the audit read.
// Not referenceData.users(): that list is kept for the session, and the old page read the users afresh.
import { api } from '../http/api';
import type { User } from '../models';

export const admin = {
	users: () => api.get<User[]>('/api/users'),
	updateUser: (id: string, patch: Partial<Pick<User, 'role' | 'active' | 'team'>>) => api.patch<User>(`/api/users/${id}`, patch)
};
