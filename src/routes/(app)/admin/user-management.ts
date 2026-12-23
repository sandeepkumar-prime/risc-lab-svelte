// The old user management page's texts and permission matrix (risc-lab cba2465,
// features/admin/user-management.component.ts), as values and pure functions beside the page (RISC-61).
import type { Role, User } from '../../../lib/core/models';
import type { ConfirmOptions } from '../../../lib/core/services/confirm.svelte';
import { ROLE_LABEL } from '../../../lib/core/reference';

export const ROLES = Object.keys(ROLE_LABEL) as Role[];
export const ROLE_SHORT: Record<Role, string> = { analyst: 'AN', investigator: 'IN', compliance_officer: 'CO', admin: 'AD' };

export const PERMISSIONS: { label: string; roles: Role[] }[] = [
	{ label: 'Triage and close alerts', roles: ['analyst', 'investigator', 'compliance_officer', 'admin'] },
	{ label: 'Screen names, onboard customers', roles: ['analyst', 'investigator', 'compliance_officer', 'admin'] },
	{ label: 'Investigate cases, freeze accounts', roles: ['investigator', 'compliance_officer', 'admin'] },
	{ label: 'Draft SARs', roles: ['investigator', 'compliance_officer', 'admin'] },
	{ label: 'Approve and file SARs', roles: ['compliance_officer', 'admin'] },
	{ label: 'Tune detection rules, override risk', roles: ['compliance_officer', 'admin'] },
	{ label: 'Manage users', roles: ['admin'] }
];

export const READ_ONLY_BANNER = 'You can view access assignments. Only administrators can change roles or deactivate users.';

type Named = Pick<User, 'name'>;

export const deactivatePrompt = (user: Named): ConfirmOptions => ({
	title: `Deactivate ${user.name}?`,
	message: 'They will be signed out and unable to access RiskGuard. Assigned alerts and cases stay with them until reassigned.',
	confirmLabel: 'Deactivate',
	danger: true
});

export const roleMessage = (user: Named, role: Role): string => `${user.name} is now ${ROLE_LABEL[role]}.`;
export const activeMessage = (user: Named, active: boolean): string => (active ? `${user.name} can sign in again.` : `${user.name} has been deactivated.`);
