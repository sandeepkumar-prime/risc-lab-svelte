// The reference's RoleGuard on /rules (app-routing.module.ts), for every address below it. The sign-in
// guard of the (app) layout runs first (await parent()), so a signed-out visit asks for sign-in, not a role.
import { requireRole } from '../../../lib/core/guards/guards';
import { AREA_ROLES } from '../../../lib/layout/nav';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ parent }) => {
	await parent();
	requireRole(AREA_ROLES.rules);
};
