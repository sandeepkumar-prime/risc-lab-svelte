// RISC-61 AC3 and AC4: parts of the page a person sees that AC4-page-behaviour.svelte.spec.ts does not look at, from
// Verify's and the blind reviewer's findings (docs/cards/RISC-61.md): the "Last sign-in" texts, the greyed look of a
// locked switch, the avatars, and the tab highlight when the address has a query string. Expected values are the old
// component's (risc-lab cba2465, features/admin/, shared/pipes/pipes.ts), rendered over the in-browser mock back end.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, tick } from 'svelte';
import { api, mockDb } from '../../lib/core/http/api';
import { auth } from '../../lib/core/services/auth.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import Layout from '../../routes/(app)/admin/+layout.svelte';
import Page from '../../routes/(app)/admin/+page.svelte';
import { page } from './page-url.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-url.svelte'));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const rows = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLTableRowElement>('table:not(.matrix) tbody tr'));
const nameOf = (r: HTMLTableRowElement) => r.querySelector('strong')!.textContent!;
const greyed = (c: HTMLElement) => rows(c).filter((r) => r.querySelector('label.switch')!.classList.contains('is-disabled')).map(nameOf);

async function signIn(email: string): Promise<void> {
	auth.logout(false);
	await auth.login(email, 'demo123');
}

async function open(): Promise<HTMLElement> {
	const { container } = await render(Page);
	await vi.waitFor(() => expect(rows(container)).toHaveLength(8));
	return container;
}

beforeEach(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	toast.toasts = [];
	page.url = new URL('http://localhost/admin');
	await signIn('arjun.mehta@riskguard.demo');
});

afterEach(() => vi.restoreAllMocks());
afterAll(() => auth.logout(false));

describe('RISC-61 what a person sees in each row', () => {
	it('AC3 "Last sign-in" says how long ago each user signed in, in the old words', async () => {
		// Half a unit past each boundary, so the time the test takes cannot change the text.
		const ages: [number, string][] = [
			[0, 'just now'],
			[5.5 * MINUTE, '5m ago'],
			[3.5 * HOUR, '3h ago'],
			[2.5 * DAY, '2d ago'],
			[65 * DAY, '2mo ago'],
			[800 * DAY, '2y ago'],
			[23.5 * HOUR, '23h ago'],
			[29.5 * DAY, '29d ago']
		];
		mockDb.state.users.forEach((u, i) => (u.lastLogin = new Date(Date.now() - ages[i][0]).toISOString()));
		const expected = mockDb.state.users.map((u, i) => [u.name, ages[i][1]]);
		const c = await open();
		expect(rows(c).map((r) => [nameOf(r), r.cells[3].textContent!.trim()])).toEqual(expected);
	});

	it('AC4 for an administrator only their own switch looks locked, also while another row is saving', async () => {
		const c = await open();
		expect(greyed(c)).toEqual(['Arjun Mehta']);
		vi.spyOn(api, 'patch').mockReturnValue(new Promise<never>(() => {}));
		const select = c.querySelector<HTMLSelectElement>('select[aria-label="Role for Priya Sharma"]')!;
		select.value = 'investigator';
		select.dispatchEvent(new Event('change', { bubbles: true }));
		await tick();
		expect(select.disabled).toBe(true);
		expect(greyed(c)).toEqual(['Arjun Mehta']);
	});

	it('AC4 for a compliance officer every switch looks locked', async () => {
		await signIn('sarah.whitfield@riskguard.demo');
		const c = await open();
		expect(greyed(c)).toEqual(mockDb.state.users.map((u) => u.name));
	});

	it('AC3 each row has the user\'s avatar, 32 pixels wide', async () => {
		const c = await open();
		const avatars = rows(c).map((r) => r.querySelector<HTMLElement>('.avatar'));
		expect(avatars.map((a) => [a?.title, a?.style.width])).toEqual(mockDb.state.users.map((u) => [u.name, '32px']));
	});
});

describe('RISC-61 the tab highlight and the query string', () => {
	// Angular's exact match compares the query string and ignores the fragment; the other two tabs ignore both.
	const cases: [string, string[]][] = [
		['/admin', ['Users & roles']],
		['/admin#y', ['Users & roles']],
		['/admin?x=1', []],
		['/admin?x=1#y', []],
		['/admin/audit?x=1', ['Audit trail']],
		['/admin/system?x=1', ['System & mock API']]
	];
	it.each(cases)('AC4 at %s the highlighted tabs are %j, as in the old app', async (address, active) => {
		page.url = new URL(address, 'http://localhost');
		const { container } = await render(Layout, { children: createRawSnippet(() => ({ render: () => '<p>child</p>' })) });
		expect(Array.from(container.querySelectorAll('.tabs__tab--active')).map((a) => a.textContent?.trim())).toEqual(active);
	});
});
