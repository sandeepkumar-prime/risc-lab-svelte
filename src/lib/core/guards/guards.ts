// The reference's RoleGuard (core/guards/auth.guard.ts) and PendingChangesGuard
// (core/guards/pending-changes.guard.ts), ported for SvelteKit (RISC-11). The sign-in guard (the old
// AuthGuard) is the load of src/routes/(app)/+layout.ts; the `beforeNavigate` wiring of canLeave
// is confirm-leave.ts.
import { redirect } from '@sveltejs/kit';
import type { Role } from '../models';
import { auth } from '../services/auth.svelte';
import { confirm } from '../services/confirm.svelte';
import { toast } from '../services/toast.svelte';

/**
 * For a route group's +layout.ts load: lets a user with one of `roles` through, else shows the
 * "Access restricted" toast and redirects to /dashboard, as the old RoleGuard did with `data.roles`.
 */
export function requireRole(roles: Role[] | undefined): void {
	if (!roles || auth.hasRole(...roles)) return;
	toast.error('Access restricted', 'Your role does not have access to that area.');
	redirect(307, '/dashboard');
}

/** The old pending-changes guard: true when the page may be left. */
export async function canLeave(hasUnsavedChanges: () => boolean): Promise<boolean> {
	if (!hasUnsavedChanges()) return true;
	const answer = await confirm.ask({
		title: 'Discard unsaved changes?',
		message: 'You have edits that have not been saved. Leaving this page will discard them.',
		confirmLabel: 'Discard changes',
		danger: true
	});
	return answer.confirmed;
}
