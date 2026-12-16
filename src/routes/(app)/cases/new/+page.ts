// The reference's RoleGuard on /cases/new (features/cases/cases.module.ts). The sign-in guard of the
// (app) layout runs first (await parent()), so a signed-out visit asks for sign-in, not a role.
import type { Role } from '../../../../lib/core/models';
import { requireRole } from '../../../../lib/core/guards/guards';
import type { PageLoad } from './$types';

const CASE_CREATE_ROLES: Role[] = ['investigator', 'compliance_officer', 'admin'];

export const load: PageLoad = async ({ parent }) => {
	await parent();
	requireRole(CASE_CREATE_ROLES);
};
