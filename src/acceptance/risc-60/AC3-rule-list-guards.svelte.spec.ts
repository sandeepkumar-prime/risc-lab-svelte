// RISC-60 AC3, the rule library's guards and controls, in Chromium (added in Build after the blind review: nothing
// tested the read-only path). The old RuleListComponent (risc-lab cba2465, features/rules/rule-list.component.ts):
// only a compliance officer or an admin may flip a switch (canEdit, line 64); for anyone else every switch is
// disabled, its label greyed and titled "Only compliance officers and admins can change rules", and nothing is sent;
// a switch is disabled while its own save is in flight (busyId); a failed load shows the error state, whose
// "Try again" loads again; a skeleton stands while the list loads; each rule's name links to its editor and a
// disabled rule's row is muted. The role guard of /rules (+layout.ts, the old RoleGuard) lets only those two roles
// in, to the library and the editor alike, after the sign-in guard. The page reads RISC-11's real api over the
// in-browser mock back end (harness.svelte.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { api, errorMessage, HttpError, mockDb } from '../../lib/core/http/api';
import type { Rule } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { button, fresh, norm, settle, until } from './harness.svelte';

vi.mock('$app/navigation', async () => (await import('./stand-ins.svelte')).navigation);
vi.mock('$app/state', async () => ({ page: (await import('./stand-ins.svelte')).page }));

import { load as layoutLoad } from '../../routes/(app)/rules/+layout';
import Page from '../../routes/(app)/rules/+page.svelte';

const backendRules = () => (mockDb.state as unknown as { rules: Rule[] }).rules;

const READ_ONLY_TITLE = 'Only compliance officers and admins can change rules';

/** The seed's users by role (src/lib/core/mock/seed.ts). */
const USERS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	compliance_officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};

async function signInAs(email: string): Promise<void> {
	auth.logout(false);
	await auth.login(email, 'demo123');
}

function deferred<T>() {
	let resolve!: (v: T) => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

beforeEach(async () => {
	await fresh();
});
afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

async function open(): Promise<HTMLElement> {
	const c = (await render(Page)).container;
	await until(() => c.querySelectorAll('tbody tr').length > 0, 'the rule table');
	return c;
}

const switches = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
const toggle = (c: HTMLElement, code: string) => {
	const input = c.querySelector<HTMLInputElement>(`input[type="checkbox"][aria-label="Enable ${code}"]`);
	if (!input) throw new Error(`no switch "Enable ${code}"`);
	return input;
};
function row(c: HTMLElement, code: string): HTMLTableRowElement {
	const tr = [...c.querySelectorAll<HTMLTableRowElement>('tbody tr')].find((x) => norm(x.querySelector('a')?.textContent).startsWith(`${code} ·`));
	if (!tr) throw new Error(`no row for ${code}`);
	return tr;
}

describe('AC3 the switch is for compliance officers and admins only', () => {
	for (const role of ['analyst', 'investigator'] as const) {
		it(`AC3 a read-only user (${role}): every switch disabled, its label greyed and titled, and a click sends nothing`, async () => {
			await signInAs(USERS[role]);
			const put = vi.spyOn(api, 'put');
			const c = await open();
			expect(switches(c)).toHaveLength(10);
			for (const input of switches(c)) {
				expect(input.disabled, input.getAttribute('aria-label')!).toBe(true);
				const label = input.closest('label')!;
				expect(label.classList.contains('is-disabled')).toBe(true);
				expect(label.getAttribute('title')).toBe(READ_ONLY_TITLE);
			}
			const enabled = toggle(c, 'TM-CASH-01');
			const disabled = toggle(c, 'TM-VEL-02');
			enabled.click();
			disabled.click();
			await settle();
			expect(put).not.toHaveBeenCalled();
			expect(confirm.pending).toBeNull();
			expect(enabled.checked).toBe(true);
			expect(disabled.checked).toBe(false);
		});
	}

	for (const role of ['compliance_officer', 'admin'] as const) {
		it(`AC3 an editor (${role}): every switch enabled, not greyed, with an empty title`, async () => {
			await signInAs(USERS[role]);
			const c = await open();
			for (const input of switches(c)) {
				expect(input.disabled, input.getAttribute('aria-label')!).toBe(false);
				const label = input.closest('label')!;
				expect(label.classList.contains('is-disabled')).toBe(false);
				expect(label.getAttribute('title') ?? '').toBe('');
			}
		});
	}
});

describe('AC3 a switch is disabled while its save is in flight', () => {
	it('AC3 that switch alone is disabled until the save answers, then enabled again', async () => {
		const held = deferred<Rule>();
		const put = vi.spyOn(api, 'put').mockImplementation((() => held.promise) as typeof api.put);
		const c = await open();
		toggle(c, 'TM-VEL-02').click();
		await until(() => put.mock.calls.length > 0, 'the save');
		await settle();
		expect(toggle(c, 'TM-VEL-02').disabled).toBe(true);
		expect(toggle(c, 'TM-CASH-01').disabled).toBe(false);
		const r009 = backendRules().find((r) => r.id === 'R009')!;
		held.resolve({ ...r009, enabled: true, version: r009.version + 1 });
		await until(() => !toggle(c, 'TM-VEL-02').disabled, 'the switch to be enabled again');
		expect(toggle(c, 'TM-VEL-02').checked).toBe(true);
	});

	it('AC3 a failed save enables the switch again', async () => {
		const held = deferred<Rule>();
		vi.spyOn(api, 'put').mockImplementation((() => held.promise) as typeof api.put);
		const c = await open();
		toggle(c, 'TM-VEL-02').click();
		await until(() => toggle(c, 'TM-VEL-02').disabled, 'the switch to be disabled');
		held.reject(new HttpError(503, 'Service Unavailable', '/api/rules/R009', { message: 'down' }));
		await until(() => !toggle(c, 'TM-VEL-02').disabled, 'the switch to be enabled again');
		expect(toggle(c, 'TM-VEL-02').checked).toBe(false);
	});
});

describe('AC3 loading: the skeleton, a failed load and "Try again"', () => {
	it('AC3 while the list loads: the skeleton, no table, no summary cards, no error', async () => {
		const held = deferred<Rule[]>();
		const get = api.get.bind(api);
		vi.spyOn(api, 'get').mockImplementation(((url: string) => (url === '/api/rules' ? held.promise : get(url))) as typeof api.get);
		const c = (await render(Page)).container;
		await settle();
		expect(c.querySelector('app-skeleton')).not.toBeNull();
		expect(c.querySelector('table')).toBeNull();
		expect(c.querySelectorAll('.stat-card')).toHaveLength(0);
		expect(c.querySelector('[role="alert"]')).toBeNull();
		held.resolve(structuredClone(backendRules()));
		await until(() => c.querySelectorAll('tbody tr').length === 10, 'the table');
		expect(c.querySelector('app-skeleton')).toBeNull();
		expect(c.querySelectorAll('.stat-card')).toHaveLength(4);
	});

	it('AC3 a failed load shows the error and no skeleton or table; "Try again" loads again and shows the rules', async () => {
		const failure = new HttpError(503, 'Service Unavailable', '/api/rules', { message: 'Rules are down' });
		const get = api.get.bind(api);
		let fail = true;
		const spy = vi.spyOn(api, 'get').mockImplementation(((url: string) => (url === '/api/rules' && fail ? Promise.reject(failure) : get(url))) as typeof api.get);
		const c = (await render(Page)).container;
		await until(() => c.querySelector('[role="alert"]'), 'the error state');
		expect(norm(c.querySelector('[role="alert"] p')?.textContent)).toBe(errorMessage(failure));
		expect(c.querySelector('app-skeleton')).toBeNull();
		expect(c.querySelector('table')).toBeNull();
		expect(c.querySelectorAll('.stat-card')).toHaveLength(0);
		fail = false;
		button(c, 'Try again')!.click();
		await until(() => c.querySelectorAll('tbody tr').length === 10, 'the table after "Try again"');
		expect(c.querySelector('[role="alert"]')).toBeNull();
		expect(spy.mock.calls.filter((a) => a[0] === '/api/rules')).toHaveLength(2);
	});
});

describe('AC3 the rows: links to the editor, disabled rules muted', () => {
	it('AC3 each rule\'s name links to /rules/<id>; a disabled rule\'s row is muted, an enabled one is not', async () => {
		const c = await open();
		for (const r of backendRules()) {
			const tr = row(c, r.code);
			expect(tr.querySelector('a')!.getAttribute('href')).toBe(`/rules/${r.id}`);
			expect(norm(tr.querySelector('a')!.textContent)).toBe(`${r.code} · ${r.name}`);
			expect(tr.classList.contains('is-muted'), r.code).toBe(!r.enabled);
			expect(toggle(c, r.code).checked, r.code).toBe(r.enabled);
		}
	});

	it('AC3 enabling a rule un-mutes its row; disabling, once confirmed, mutes it', async () => {
		const c = await open();
		toggle(c, 'TM-VEL-02').click();
		await until(() => !row(c, 'TM-VEL-02').classList.contains('is-muted'), 'TM-VEL-02 un-muted');
		toggle(c, 'TM-CASH-01').click();
		await until(() => confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => row(c, 'TM-CASH-01').classList.contains('is-muted'), 'TM-CASH-01 muted');
		expect(norm(row(c, 'TM-CASH-01').cells[5]!.textContent)).toMatch(/^v2\D/);
	});
});

describe('AC3 the role guard on /rules and every address below it (the rule editor too): the old RoleGuard', () => {
	type LoadEvent = Parameters<typeof layoutLoad>[0];
	const parent = () => Promise.resolve({});

	for (const role of ['analyst', 'investigator'] as const) {
		it(`AC3 ${role}: refused, "Access restricted" toasted and sent to /dashboard`, async () => {
			await signInAs(USERS[role]);
			const error = vi.spyOn(toast, 'error');
			const refusal = await Promise.resolve(layoutLoad({ parent } as unknown as LoadEvent)).then(
				() => null,
				(e: unknown) => e as { status?: number; location?: string }
			);
			expect(refusal).toMatchObject({ status: 307, location: '/dashboard' });
			expect(error.mock.calls).toEqual([['Access restricted', 'Your role does not have access to that area.']]);
		});
	}

	for (const role of ['compliance_officer', 'admin'] as const) {
		it(`AC3 ${role}: let in, nothing toasted`, async () => {
			await signInAs(USERS[role]);
			const error = vi.spyOn(toast, 'error');
			await expect(layoutLoad({ parent } as unknown as LoadEvent)).resolves.toBeUndefined();
			expect(error).not.toHaveBeenCalled();
		});
	}

	it('AC3 the sign-in guard of the layout runs first: a refusal there stops before the role is asked', async () => {
		await signInAs(USERS.analyst);
		const error = vi.spyOn(toast, 'error');
		const signIn = new Error('redirect /login');
		await expect(layoutLoad({ parent: () => Promise.reject(signIn) } as unknown as LoadEvent)).rejects.toBe(signIn);
		expect(error).not.toHaveBeenCalled();
	});
});
