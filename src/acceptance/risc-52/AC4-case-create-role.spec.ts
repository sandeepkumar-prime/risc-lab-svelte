// RISC-52 AC4, the page's role guard (+page.ts): the reference's RoleGuard on /cases/new (features/cases/cases.module.ts)
// lets investigators, compliance officers and admins in, and the (app) layout's sign-in guard runs first. What
// requireRole does for a role outside the list is RISC-11's (src/acceptance/risc-11/AC4-guards.svelte.spec.ts).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const order: string[] = [];
vi.mock('../../lib/core/guards/guards', () => ({
	requireRole: vi.fn((roles: string[]) => order.push(`requireRole ${roles.join(',')}`))
}));

import { requireRole } from '../../lib/core/guards/guards';
import { load } from '../../routes/(app)/cases/new/+page';

beforeEach(() => {
	order.length = 0;
	vi.mocked(requireRole).mockClear();
});

type LoadEvent = Parameters<typeof load>[0];

describe('AC4 the role guard on /cases/new', () => {
	it('AC4 asks for investigator, compliance officer or admin, after the sign-in guard of the layout', async () => {
		let release!: () => void;
		const parent = vi.fn(() => new Promise<Record<string, never>>((r) => (release = () => (order.push('parent'), r({})))));
		const done = load({ parent } as unknown as LoadEvent);
		await Promise.resolve();
		expect(requireRole).not.toHaveBeenCalled();
		release();
		await done;
		expect(order).toEqual(['parent', 'requireRole investigator,compliance_officer,admin']);
	});

	it('AC4 a refusal from the role guard stops the page from loading', async () => {
		vi.mocked(requireRole).mockImplementationOnce(() => {
			throw new Error('redirect /dashboard');
		});
		await expect(load({ parent: () => Promise.resolve({}) } as unknown as LoadEvent)).rejects.toThrow('redirect /dashboard');
	});
});
