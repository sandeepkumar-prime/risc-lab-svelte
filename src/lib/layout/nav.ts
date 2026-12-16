// The sidebar's links, ported unchanged from the reference's src/app/layout/nav.ts (risc-lab cba2465),
// with the section filter the old shell ran on the signed-in user (shell.component.ts, sections$).
import type { Role } from '../core/models';

export interface NavItem {
	label: string;
	icon: string;
	link: string;
	roles?: Role[];
	section: 'Monitor' | 'Investigate' | 'Govern';
}

export const NAV_ITEMS: NavItem[] = [
	{ label: 'Dashboard', icon: 'dashboard', link: '/dashboard', section: 'Monitor' },
	{ label: 'Alerts', icon: 'bell', link: '/alerts', section: 'Monitor' },
	{ label: 'Transactions', icon: 'transactions', link: '/transactions', section: 'Monitor' },
	{ label: 'Screening', icon: 'shield-check', link: '/screening', section: 'Monitor' },
	{ label: 'Cases', icon: 'folder', link: '/cases', section: 'Investigate' },
	{ label: 'Customers', icon: 'users', link: '/customers', section: 'Investigate' },
	{ label: 'SAR filings', icon: 'file', link: '/sar', roles: ['investigator', 'compliance_officer', 'admin'], section: 'Investigate' },
	{ label: 'Detection rules', icon: 'sliders', link: '/rules', roles: ['compliance_officer', 'admin'], section: 'Govern' },
	{ label: 'Administration', icon: 'settings', link: '/admin', roles: ['compliance_officer', 'admin'], section: 'Govern' }
];

/** The roles each guarded area lets in: the reference's RoleGuard `data.roles` (app-routing.module.ts). */
export const AREA_ROLES: Record<'sar' | 'rules' | 'admin', Role[]> = {
	sar: ['investigator', 'compliance_officer', 'admin'],
	rules: ['compliance_officer', 'admin'],
	admin: ['compliance_officer', 'admin']
};

export interface NavSection {
	name: NavItem['section'];
	items: NavItem[];
}

/** The sections a user with `role` sees: items without roles for everyone, empty sections left out. */
export function visibleNav(role: Role | null | undefined): NavSection[] {
	const visible = NAV_ITEMS.filter((i) => !i.roles || (role != null && i.roles.includes(role)));
	return (['Monitor', 'Investigate', 'Govern'] as const)
		.map((name) => ({ name, items: visible.filter((i) => i.section === name) }))
		.filter((s) => s.items.length);
}

/** routerLinkActive without `exact`: the link is active on its own address and every address below it. */
export function isActive(pathname: string, link: string): boolean {
	return pathname === link || pathname.startsWith(`${link}/`);
}
