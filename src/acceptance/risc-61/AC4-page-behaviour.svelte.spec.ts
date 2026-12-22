// RISC-61 AC4: the user management page behaves as the old component (risc-lab cba2465,
// features/admin/user-management.component.ts and admin-layout.component.ts), rendered in Chromium over the in-browser
// mock back end and watched on RISC-11's `api` (the spies call through). After a failed save the control keeps showing
// the value that was not saved, as the old page does (the person's answer to RISC-Q125, item 2). What the old page does
// after a failed save, and with two saves in flight, was observed on the old build (docs/cards/RISC-61-sbs/).
// The page and layout are found by path, so a missing part fails test by test (design: docs/cards/RISC-61.md, Plan).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, tick, type Component } from 'svelte';
import { api, mockDb } from '../../lib/core/http/api';
import type { User } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { page } from './page-url.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-url.svelte'));

const PAGE_PATH = '/src/routes/(app)/admin/+page.svelte';
const LAYOUT_PATH = '/src/routes/(app)/admin/+layout.svelte';
const parts = import.meta.glob(['/src/routes/**/admin/+page.svelte', '/src/routes/**/admin/+layout.svelte']);
const ADMIN = 'arjun.mehta@riskguard.demo';
const OFFICER = 'sarah.whitfield@riskguard.demo';
const OUTAGE = 'Simulated outage (failure injection is enabled in Administration → System & mock API).';

async function part<P extends Record<string, unknown>>(path: string): Promise<Component<P>> {
	const importer = parts[path];
	if (!importer) throw new Error(`${path} is missing (RISC-61 is not built yet)`);
	return ((await importer()) as { default: Component<P> }).default;
}

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what} (is RISC-61 built?)`);
}

const rows = (c: HTMLElement) => Array.from(c.querySelector('table:not(.matrix)')?.querySelectorAll<HTMLTableRowElement>('tbody tr') ?? []);
const row = (c: HTMLElement, name: string) => rows(c).find((r) => r.querySelector('strong')?.textContent === name)!;
const role = (c: HTMLElement, name: string) => c.querySelector<HTMLSelectElement>(`select[aria-label="Role for ${name}"]`)!;
const box = (c: HTMLElement, name: string) => c.querySelector<HTMLInputElement>(`input[type="checkbox"][aria-label="Active ${name}"]`)!;
const matrix = (c: HTMLElement) => c.querySelector<HTMLTableElement>('table.matrix');
const errorToasts = () => toast.toasts.filter((t) => t.kind === 'error').map((t) => [t.title, t.message]);

async function signIn(email: string): Promise<void> {
	auth.logout(false);
	await auth.login(email, 'demo123');
}

async function mount(): Promise<HTMLElement> {
	return (await render(await part(PAGE_PATH))).container;
}

async function open(): Promise<HTMLElement> {
	const c = await mount();
	await until(() => rows(c).length === 8, 'the eight users');
	return c;
}

async function choose(c: HTMLElement, name: string, value: string): Promise<void> {
	role(c, name).value = value;
	role(c, name).dispatchEvent(new Event('change', { bubbles: true }));
	await tick();
}

/** Holds every PATCH until released; the calls then go on to the mock back end. */
function holdWrites() {
	const real = api.patch;
	const releases: (() => void)[] = [];
	const spy = vi.spyOn(api, 'patch').mockImplementation((async (url: string, body?: unknown) => {
		await new Promise<void>((r) => releases.push(r));
		return real(url, body);
	}) as typeof api.patch);
	return { spy, release: (i: number) => releases[i]() };
}

const stored = (name: string): User => mockDb.state.users.find((u) => u.name === name)!;
const settle = () => new Promise((r) => setTimeout(r, 50));

beforeEach(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	toast.toasts = [];
	page.url = new URL('http://localhost/admin');
	await signIn(ADMIN);
});

afterEach(() => {
	vi.restoreAllMocks();
	confirm.resolve(false);
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
});

afterAll(() => auth.logout(false));

describe('RISC-61 AC4 reading the users', () => {
	it('AC4 the users are read afresh each time the page opens', async () => {
		const get = vi.spyOn(api, 'get');
		await open();
		stored('Priya Sharma').team = 'Changed elsewhere';
		const again = await open();
		expect(get.mock.calls.filter((a) => a[0] === '/api/users')).toHaveLength(2);
		expect(row(again, 'Priya Sharma').textContent).toContain('Changed elsewhere');
	});

	it('AC4 while loading, a skeleton of eight stands in the table\'s place and the matrix is shown', async () => {
		vi.spyOn(api, 'get').mockReturnValue(new Promise<never>(() => {}));
		const c = await mount();
		await until(() => !!matrix(c), 'the matrix');
		expect(c.querySelectorAll('app-skeleton .skeleton')).toHaveLength(8);
		expect(rows(c)).toHaveLength(0);
	});

	it('AC4 a failed load shows its message and Try again with the matrix still there and no toast; Try again loads', async () => {
		mockDb.settings = { ...mockDb.settings, failureRate: 1 };
		const c = await mount();
		await until(() => !!c.querySelector('[role="alert"]'), 'the error');
		expect(c.querySelector('[role="alert"]')!.textContent).toContain(OUTAGE);
		expect(c.querySelector('app-skeleton')).toBeNull();
		expect(rows(c)).toHaveLength(0);
		expect(matrix(c)).not.toBeNull();
		expect(toast.toasts).toHaveLength(0);
		mockDb.settings = { ...mockDb.settings, failureRate: 0 };
		c.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
		await until(() => rows(c).length === 8, 'the eight users');
		expect(c.querySelector('[role="alert"]')).toBeNull();
	});
});

describe('RISC-61 AC4 what the page shows', () => {
	it('AC4 an administrator sees every user, the four roles in order, and "You" on their own locked row', async () => {
		const c = await open();
		expect(Array.from(c.querySelectorAll('table:not(.matrix) th')).map((h) => h.textContent?.trim())).toEqual(['User', 'Role', 'Team', 'Last sign-in', 'Active']);
		for (const u of mockDb.state.users) {
			const r = row(c, u.name);
			expect(r.textContent).toContain(u.email);
			expect(r.textContent).toContain(u.team);
			expect(role(c, u.name).value).toBe(u.role);
			expect(box(c, u.name).checked).toBe(u.active);
			expect(r.classList.contains('is-muted')).toBe(!u.active);
			const own = u.name === 'Arjun Mehta';
			expect(role(c, u.name).disabled).toBe(own);
			expect(box(c, u.name).disabled).toBe(own);
			expect(r.querySelector('.chip')?.textContent ?? '').toBe(own ? 'You' : '');
		}
		expect(Array.from(role(c, 'Priya Sharma').options).map((o) => [o.value, o.textContent])).toEqual([
			['analyst', 'L1 Analyst'],
			['investigator', 'Investigator'],
			['compliance_officer', 'Compliance Officer'],
			['admin', 'Administrator']
		]);
		expect(c.querySelector('.banner')).toBeNull();
	});

	it('AC4 a compliance officer sees the banner, role badges, locked switches and "You" on their own row', async () => {
		await signIn(OFFICER);
		const c = await open();
		expect(c.querySelector('.banner--info')?.textContent?.trim()).toBe('You can view access assignments. Only administrators can change roles or deactivate users.');
		expect(c.querySelectorAll('select')).toHaveLength(0);
		expect(rows(c).map((r) => r.querySelector('app-badge')?.textContent)).toEqual(['L1 Analyst', 'L1 Analyst', 'L1 Analyst', 'Investigator', 'Investigator', 'Investigator', 'Compliance Officer', 'Administrator']);
		expect(rows(c).every((r) => r.querySelector<HTMLInputElement>('input')!.disabled)).toBe(true);
		expect(rows(c).filter((r) => r.querySelector('.chip')).map((r) => r.querySelector('strong')?.textContent)).toEqual(['Sarah Whitfield']);
	});

	it('AC4 the permission matrix shows the old heads, ticks and note', async () => {
		const c = await open();
		const heads = Array.from(matrix(c)!.querySelectorAll('th'));
		expect(heads.map((h) => h.textContent?.trim())).toEqual(['Capability', 'AN', 'IN', 'CO', 'AD']);
		expect(heads.slice(1).map((h) => h.title)).toEqual(['L1 Analyst', 'Investigator', 'Compliance Officer', 'Administrator']);
		const ticks = Array.from(matrix(c)!.querySelectorAll<HTMLTableRowElement>('tbody tr')).map((r) => [r.cells[0].textContent, Array.from(r.cells).slice(1).map((d) => (d.querySelector('svg') ? 'x' : '-')).join('')]);
		expect(ticks).toEqual([
			['Triage and close alerts', 'xxxx'],
			['Screen names, onboard customers', 'xxxx'],
			['Investigate cases, freeze accounts', '-xxx'],
			['Draft SARs', '-xxx'],
			['Approve and file SARs', '--xx'],
			['Tune detection rules, override risk', '--xx'],
			['Manage users', '---x']
		]);
		const note = matrix(c)!.closest('section')!.querySelector('p')!;
		expect(note.textContent?.replace(/\s+/g, ' ').trim()).toBe('AN = Analyst · IN = Investigator · CO = Compliance officer · AD = Admin. Enforced by route guards, the *appHasRole directive and the API.');
		expect(note.querySelector('code')?.textContent).toBe('*appHasRole');
	});

	it('AC4 the area layout shows the header and three tabs, "Users & roles" active only on exactly /admin', async () => {
		const Layout = await part(LAYOUT_PATH);
		const children = createRawSnippet(() => ({ render: () => '<p id="child">child</p>' }));
		const cases: [string, string][] = [['/admin', 'Users & roles'], ['/admin/audit', 'Audit trail'], ['/admin/system', 'System & mock API']];
		for (const [address, active] of cases) {
			page.url = new URL(address, 'http://localhost');
			const { container: c, unmount } = await render(Layout, { children });
			expect(c.querySelector('h1')?.textContent?.trim()).toBe('Administration');
			expect(c.textContent).toContain('Access control, the immutable audit trail and demo environment settings.');
			const tabs = Array.from(c.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Administration sections"] a'));
			expect(tabs.map((a) => [a.getAttribute('href'), a.textContent?.trim()])).toEqual(cases);
			expect(tabs.filter((a) => a.classList.contains('tabs__tab--active')).map((a) => a.textContent?.trim())).toEqual([active]);
			expect(c.querySelector('#child')).not.toBeNull();
			await unmount();
		}
	});
});

describe('RISC-61 AC4 saving', () => {
	it('AC4 a role change sends only the role for that user, locks only that row meanwhile, and says so', async () => {
		const c = await open();
		const { spy, release } = holdWrites();
		await choose(c, 'Priya Sharma', 'investigator');
		expect(spy.mock.calls).toEqual([['/api/users/U001', { role: 'investigator' }]]);
		expect([role(c, 'Priya Sharma').disabled, box(c, 'Priya Sharma').disabled]).toEqual([true, true]);
		expect([role(c, 'Daniel Okafor').disabled, box(c, 'Daniel Okafor').disabled]).toEqual([false, false]);
		release(0);
		await until(() => toast.toasts.length === 1, 'the toast');
		expect(toast.toasts[0]).toMatchObject({ kind: 'success', title: 'User updated', message: 'Priya Sharma is now Investigator.' });
		expect([role(c, 'Priya Sharma').disabled, box(c, 'Priya Sharma').disabled]).toEqual([false, false]);
		expect(role(c, 'Priya Sharma').value).toBe('investigator');
		expect(stored('Priya Sharma').role).toBe('investigator');
	});

	it('AC4 switching on sends only the active flag, with no question', async () => {
		const c = await open();
		const patch = vi.spyOn(api, 'patch');
		box(c, 'Tom Becker').click();
		await until(() => toast.toasts.length === 1, 'the toast');
		expect(confirm.pending).toBeNull();
		expect(patch.mock.calls).toEqual([[`/api/users/${stored('Tom Becker').id}`, { active: true }]]);
		expect(toast.toasts[0]).toMatchObject({ kind: 'success', title: 'User updated', message: 'Tom Becker can sign in again.' });
		expect(box(c, 'Tom Becker').checked).toBe(true);
		expect(row(c, 'Tom Becker').classList.contains('is-muted')).toBe(false);
	});

	it('AC4 switching off asks first: Cancel sends nothing and leaves it on; Deactivate sends only the active flag', async () => {
		const c = await open();
		const patch = vi.spyOn(api, 'patch');
		box(c, 'Daniel Okafor').click();
		await until(() => !!confirm.pending, 'the question');
		expect(confirm.pending!.options).toEqual({
			title: 'Deactivate Daniel Okafor?',
			message: 'They will be signed out and unable to access RiskGuard. Assigned alerts and cases stay with them until reassigned.',
			confirmLabel: 'Deactivate',
			danger: true
		});
		confirm.resolve(false);
		await settle();
		expect(patch).not.toHaveBeenCalled();
		expect(box(c, 'Daniel Okafor').checked).toBe(true);

		box(c, 'Daniel Okafor').click();
		await until(() => !!confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => toast.toasts.length === 1, 'the toast');
		expect(patch.mock.calls).toEqual([[`/api/users/${stored('Daniel Okafor').id}`, { active: false }]]);
		expect(toast.toasts[0]).toMatchObject({ kind: 'success', title: 'User updated', message: 'Daniel Okafor has been deactivated.' });
		expect(box(c, 'Daniel Okafor').checked).toBe(false);
		expect(row(c, 'Daniel Okafor').classList.contains('is-muted')).toBe(true);
	});

	it('AC4 a save on a second row frees the first row early, and both land', async () => {
		const c = await open();
		const { release } = holdWrites();
		await choose(c, 'Priya Sharma', 'investigator');
		await choose(c, 'Daniel Okafor', 'investigator');
		expect([role(c, 'Priya Sharma').disabled, role(c, 'Daniel Okafor').disabled]).toEqual([false, true]);
		release(0);
		release(1);
		await until(() => toast.toasts.length === 2, 'both toasts');
		expect([stored('Priya Sharma').role, stored('Daniel Okafor').role]).toEqual(['investigator', 'investigator']);
		expect([role(c, 'Priya Sharma').value, role(c, 'Daniel Okafor').value]).toEqual(['investigator', 'investigator']);
	});
});

describe('RISC-61 AC4 a failed save', () => {
	const fail = () => (mockDb.settings = { ...mockDb.settings, failureRate: 1 });
	const recover = () => (mockDb.settings = { ...mockDb.settings, failureRate: 0 });

	it('AC4 a failed role change toasts, stores nothing, frees the row and keeps showing the unsaved role', async () => {
		const c = await open();
		fail();
		await choose(c, 'Priya Sharma', 'investigator');
		await until(() => errorToasts().length === 1, 'the error toast');
		await settle();
		expect(errorToasts()).toEqual([['Action failed', OUTAGE]]);
		expect(toast.toasts).toHaveLength(1);
		expect(stored('Priya Sharma').role).toBe('analyst');
		expect([role(c, 'Priya Sharma').disabled, box(c, 'Priya Sharma').disabled]).toEqual([false, false]);
		expect(role(c, 'Priya Sharma').value).toBe('investigator');
	});

	it('AC4 a failed switch, on or off, toasts, stores nothing, frees the row and keeps showing the unsaved position', async () => {
		const c = await open();
		fail();
		box(c, 'Tom Becker').click();
		await until(() => errorToasts().length === 1, 'the error toast');
		box(c, 'Daniel Okafor').click();
		await until(() => !!confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => errorToasts().length === 2, 'the second error toast');
		await settle();
		expect([stored('Tom Becker').active, stored('Daniel Okafor').active]).toEqual([false, true]);
		expect([box(c, 'Tom Becker').checked, box(c, 'Daniel Okafor').checked]).toEqual([true, false]);
		expect([box(c, 'Tom Becker').disabled, box(c, 'Daniel Okafor').disabled]).toEqual([false, false]);
		expect([row(c, 'Tom Becker'), row(c, 'Daniel Okafor')].map((r) => r.classList.contains('is-muted'))).toEqual([true, false]);
	});

	it('AC4 the unsaved role stays while another row saves, and gives way to the stored one when its own row saves', async () => {
		const c = await open();
		fail();
		await choose(c, 'Priya Sharma', 'investigator');
		await until(() => errorToasts().length === 1, 'the error toast');
		recover();
		await choose(c, 'Daniel Okafor', 'admin');
		await until(() => toast.toasts.length === 2, 'the other row saved');
		await settle();
		expect([role(c, 'Priya Sharma').value, role(c, 'Daniel Okafor').value]).toEqual(['investigator', 'admin']);
		box(c, 'Priya Sharma').click();
		await until(() => !!confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => toast.toasts.length === 3, 'the same row saved');
		await settle();
		expect(role(c, 'Priya Sharma').value).toBe('analyst');
		expect(box(c, 'Priya Sharma').checked).toBe(false);
	});
});
