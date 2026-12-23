// RISC-61 AC3: the user management page's texts and permissions equal the old code's. The `OLD` values below are the
// old code's own lines (risc-lab cba2465, features/admin/user-management.component.ts: PERMISSIONS, roles, roleShort,
// the banner, toggleActive's question and the three messages of changeRole and toggleActive), with `user` made a
// parameter. The port is found by path, so a missing module or export fails test by test and not the type check.
// The contract is the design's (docs/cards/RISC-61.md, Plan). AC4's page test shows that the page uses them.
import { describe, expect, it } from 'vitest';
import type { Role, User } from '../../lib/core/models';
import type { ConfirmOptions } from '../../lib/core/services/confirm.svelte';

interface RulesModule {
	ROLES?: readonly Role[];
	ROLE_SHORT?: Record<Role, string>;
	PERMISSIONS?: readonly { label: string; roles: readonly Role[] }[];
	READ_ONLY_BANNER?: string;
	deactivatePrompt?: (user: Pick<User, 'name'>) => ConfirmOptions;
	roleMessage?: (user: Pick<User, 'name'>, role: Role) => string;
	activeMessage?: (user: Pick<User, 'name'>, active: boolean) => string;
}

const PATH = '/src/routes/(app)/admin/user-management.ts';
const modules = import.meta.glob('/src/routes/**/admin/user-management.ts');

async function rule<K extends keyof RulesModule>(name: K): Promise<NonNullable<RulesModule[K]>> {
	const importer = modules[PATH];
	if (!importer) throw new Error(`${PATH} is missing (RISC-61 is not built yet)`);
	const value = ((await importer()) as RulesModule)[name];
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-61 is not built yet)`);
	return value as NonNullable<RulesModule[K]>;
}

const OLD_LABEL: Record<Role, string> = { analyst: 'L1 Analyst', investigator: 'Investigator', compliance_officer: 'Compliance Officer', admin: 'Administrator' };
const OLD_PERMISSIONS: { label: string; roles: Role[] }[] = [
	{ label: 'Triage and close alerts', roles: ['analyst', 'investigator', 'compliance_officer', 'admin'] },
	{ label: 'Screen names, onboard customers', roles: ['analyst', 'investigator', 'compliance_officer', 'admin'] },
	{ label: 'Investigate cases, freeze accounts', roles: ['investigator', 'compliance_officer', 'admin'] },
	{ label: 'Draft SARs', roles: ['investigator', 'compliance_officer', 'admin'] },
	{ label: 'Approve and file SARs', roles: ['compliance_officer', 'admin'] },
	{ label: 'Tune detection rules, override risk', roles: ['compliance_officer', 'admin'] },
	{ label: 'Manage users', roles: ['admin'] }
];
const USERS = [{ name: 'Priya Sharma' }, { name: "Siobhán O'Neil <x>" }];

describe('RISC-61 AC3 the rules equal the old code', () => {
	it('AC3 the permission matrix has the old seven rows, in order, with the old roles', async () => {
		expect(await rule('PERMISSIONS')).toEqual(OLD_PERMISSIONS);
	});

	it('AC3 the roles are the old four in the old order, with the old short names', async () => {
		expect(await rule('ROLES')).toEqual(['analyst', 'investigator', 'compliance_officer', 'admin']);
		expect(await rule('ROLE_SHORT')).toEqual({ analyst: 'AN', investigator: 'IN', compliance_officer: 'CO', admin: 'AD' });
	});

	it('AC3 the read-only banner is the old sentence', async () => {
		expect(await rule('READ_ONLY_BANNER')).toBe('You can view access assignments. Only administrators can change roles or deactivate users.');
	});

	it('AC3 the deactivation question is the old one, for the user it names', async () => {
		const prompt = await rule('deactivatePrompt');
		for (const user of USERS) {
			expect(prompt(user)).toEqual({
				title: `Deactivate ${user.name}?`,
				message: 'They will be signed out and unable to access RiskGuard. Assigned alerts and cases stay with them until reassigned.',
				confirmLabel: 'Deactivate',
				danger: true
			});
		}
	});

	it('AC3 the three "User updated" messages are the old ones, for every role', async () => {
		const roleMessage = await rule('roleMessage');
		const activeMessage = await rule('activeMessage');
		for (const user of USERS) {
			for (const role of Object.keys(OLD_LABEL) as Role[]) expect(roleMessage(user, role)).toBe(`${user.name} is now ${OLD_LABEL[role]}.`);
			expect(activeMessage(user, true)).toBe(`${user.name} can sign in again.`);
			expect(activeMessage(user, false)).toBe(`${user.name} has been deactivated.`);
		}
	});
});
