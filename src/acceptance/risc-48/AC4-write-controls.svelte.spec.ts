// RISC-48 AC4: on the rendered case detail page, in Chromium, over the in-browser mock back end:
// - for every seeded case and each of the four roles, which write controls are shown and enabled is the old
//   template's rule (risc-lab cba2465, features/cases/case-detail.component.html): the transition buttons (shown as
//   the old `transitions` getter lists them, enabled when allowed), summary Edit (active only), the note form (active
//   only), the evidence drop zone with its file input and a Remove button per file (active only), the Investigator
//   and Priority selects (enabled when active), Draft SAR (no SAR yet and a filing role; enabled when active). The
//   expected transitions and `isActive` are RISC-47's golden, recorded from the old getters;
// - saving a summary shows the new summary and toasts "Summary saved";
// - a failed write leaves the page as it was (a transition, a summary save, a note, Draft SAR), and a cancelled
//   transition sends nothing.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import readGolden from '../risc-47/AC4-case-detail-golden.json';
import { api, mockDb } from '../../lib/core/http/api';
import type { CaseDetail } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { cases } from '../../lib/core/services/cases';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { sars } from '../../lib/core/services/sars';
import { toast } from '../../lib/core/services/toast.svelte';
import { text } from '../../test-helpers/ui';
import { page } from '../../routes/(app)/cases/[id]/page-state.svelte';
import { DEMO_PASSWORD, USERS } from './modules';

const nav = vi.hoisted(() => ({ goto: vi.fn((_url: string) => Promise.resolve()) }));
vi.mock('$app/navigation', () => nav);
vi.mock('$app/state', async () => await import('../../routes/(app)/cases/[id]/page-state.svelte'));

import Page from '../../routes/(app)/cases/[id]/+page.svelte';

type Role = keyof typeof USERS;
const ROLES = Object.keys(USERS) as Role[];
const FILING: Role[] = ['investigator', 'compliance_officer', 'admin'];

type Calls = Record<string, (...args: unknown[]) => Promise<unknown>>;
/** A spy on a service write the design adds (typed loosely, so this file type checks before the build exists). */
const spy = (service: object, key: string) => vi.spyOn(service as Calls, key);

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

const sarIds = new Map<string, string | undefined>();

async function signIn(role: Role): Promise<void> {
	auth.logout(false);
	await auth.login(USERS[role], DEMO_PASSWORD);
}

beforeAll(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	await signIn('admin');
	for (const c of readGolden.cases) sarIds.set(c.id, (await api.get<CaseDetail>(`/api/cases/${c.id}`)).sarId);
});

afterEach(() => {
	vi.restoreAllMocks();
	nav.goto.mockClear();
});

afterAll(() => auth.logout(false));

/** Renders the page on a case and waits for its overview and, when it has one, its SAR. */
async function show(id: string) {
	page.params = { id };
	const r = await render(Page);
	const c = r.container;
	await until(() => !!c.querySelector('.kv-grid'), `the overview of ${id}`);
	if (sarIds.get(id)) await until(() => !!c.querySelector('.sar-mini'), `the SAR of ${id}`);
	return r;
}

const buttons = (root: Element | null) => Array.from(root?.querySelectorAll<HTMLButtonElement>('button') ?? []);
const byText = (root: Element | null, label: string) => buttons(root).find((b) => text(b) === label || text(b).endsWith(label));
const headerButtons = (c: HTMLElement) => buttons(c.querySelector('.page-header__actions'));

async function openTab(c: HTMLElement, label: string): Promise<void> {
	const tab = Array.from(c.querySelectorAll<HTMLButtonElement>('app-tabs button')).find((b) => text(b).startsWith(label));
	if (!tab) throw new Error(`no ${label} tab`);
	tab.click();
	await until(() => !c.querySelector('.kv-grid'), `the ${label} tab`);
}

function selects(c: HTMLElement): { investigator: HTMLSelectElement; priority: HTMLSelectElement } {
	const field = (label: string) => {
		const f = Array.from(c.querySelectorAll('label.field')).find((l) => text(l.querySelector('.field__label')) === label);
		const s = f?.querySelector('select');
		if (!s) throw new Error(`no ${label} select`);
		return s;
	};
	return { investigator: field('Investigator'), priority: field('Priority') };
}

describe("AC4 the page's write controls follow the old template's rules", () => {
	for (const role of ROLES) {
		it(`AC4 as ${role}, for every seeded case: transitions, summary Edit, notes, evidence, selects and Draft SAR`, async () => {
			await signIn(role);
			for (const g of readGolden.cases) {
				const where = `${g.id} (${g.input.status}) as ${role}`;
				const r = await show(g.id);
				const c = r.container;
				const active = g.isActive;

				const expected = (g.transitions as Record<string, { label: string; allowed: boolean }[]>)[role];
				const shown = headerButtons(c);
				expect(shown.map((b) => text(b)), `${where}: transition buttons`).toEqual(expected.map((t) => t.label));
				expect(shown.map((b) => !b.disabled), `${where}: transition buttons enabled`).toEqual(expected.map((t) => t.allowed));

				expect(!!byText(c.querySelector('.section-head'), 'Edit'), `${where}: summary Edit`).toBe(active);

				const { investigator, priority } = selects(c);
				expect(investigator.disabled, `${where}: Investigator disabled`).toBe(!active);
				expect(priority.disabled, `${where}: Priority disabled`).toBe(!active);

				const draft = byText(c, 'Draft SAR');
				const drawn = !sarIds.get(g.id) && FILING.includes(role);
				expect(!!draft, `${where}: Draft SAR shown`).toBe(drawn);
				if (draft) expect(draft.disabled, `${where}: Draft SAR disabled`).toBe(!active);

				await openTab(c, 'Notes');
				expect(!!c.querySelector('form.notes__form textarea'), `${where}: note form`).toBe(active);

				await openTab(c, 'Evidence');
				const zone = c.querySelector('label.dropzone');
				expect(!!zone, `${where}: drop zone`).toBe(active);
				if (zone) {
					expect(text(zone), `${where}: drop zone text`).toContain('Drop evidence files here or click to browse');
					const input = zone.querySelector<HTMLInputElement>('input[type=file]');
					expect(input?.multiple && input.hidden, `${where}: hidden multiple file input`).toBe(true);
				}
				const removes = Array.from(c.querySelectorAll<HTMLButtonElement>('ul.files button'));
				const names = Array.from(c.querySelectorAll('ul.files li strong'), text);
				expect(
					removes.map((b) => b.getAttribute('aria-label')),
					`${where}: Remove buttons`
				).toEqual(active ? names.map((n) => `Remove ${n}`) : []);
				r.unmount();
			}
		});
	}
});

describe('AC4 summary and failed writes', () => {
	it('AC4 saving a summary shows the new summary and toasts "Summary saved"', async () => {
		mockDb.reset();
		await signIn('investigator');
		const success = vi.spyOn(toast, 'success');
		const { container: c } = await show('CS-02051');
		byText(c.querySelector('.section-head'), 'Edit')!.click();
		await until(() => !!c.querySelector('textarea'), 'the summary editor');
		const area = c.querySelector('textarea')!;
		expect(area.rows).toBe(5);
		area.value = 'Rewritten summary of concern.';
		area.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		byText(c, 'Save summary')!.click();
		await until(() => success.mock.calls.length > 0, 'the toast');
		expect(success).toHaveBeenCalledWith('Summary saved');
		await until(() => !c.querySelector('textarea'), 'edit mode to end');
		expect(text(c.querySelector('p.prose'))).toBe('Rewritten summary of concern.');
		expect((await api.get<CaseDetail>('/api/cases/CS-02051')).summary).toBe('Rewritten summary of concern.');
	});

	it('AC4 a cancelled transition sends nothing', async () => {
		mockDb.reset();
		await signIn('investigator');
		const ask = vi.spyOn(confirm, 'ask').mockResolvedValue({ confirmed: false, comment: '' });
		const transition = spy(cases, 'transition');
		const { container: c } = await show('CS-02051');
		byText(c.querySelector('.page-header__actions'), 'Submit for QA review')!.click();
		await until(() => ask.mock.calls.length > 0, 'the dialog');
		await new Promise((r) => setTimeout(r, 30));
		expect(transition).not.toHaveBeenCalled();
	});

	it('AC4 a failed transition leaves the page as it was', async () => {
		mockDb.reset();
		await signIn('investigator');
		vi.spyOn(confirm, 'ask').mockResolvedValue({ confirmed: true, comment: 'x' });
		const transition = spy(cases, 'transition').mockRejectedValue(new Error('down'));
		const success = vi.spyOn(toast, 'success');
		const { container: c } = await show('CS-02051');
		const before = c.innerHTML;
		byText(c.querySelector('.page-header__actions'), 'Submit for QA review')!.click();
		await until(() => transition.mock.calls.length > 0, 'the request');
		await new Promise((r) => setTimeout(r, 30));
		await tick();
		expect(success).not.toHaveBeenCalled();
		expect(c.innerHTML).toBe(before);
	});

	it('AC4 a failed summary save keeps the editor and the old summary', async () => {
		mockDb.reset();
		await signIn('investigator');
		const update = spy(cases, 'update').mockRejectedValue(new Error('down'));
		const success = vi.spyOn(toast, 'success');
		const { container: c } = await show('CS-02051');
		const summary = text(c.querySelector('p.prose'));
		byText(c.querySelector('.section-head'), 'Edit')!.click();
		await until(() => !!c.querySelector('textarea'), 'the summary editor');
		byText(c, 'Save summary')!.click();
		await until(() => update.mock.calls.length > 0, 'the request');
		await new Promise((r) => setTimeout(r, 30));
		await tick();
		expect(success).not.toHaveBeenCalled();
		expect(c.querySelector('textarea')).not.toBeNull();
		expect((await api.get<CaseDetail>('/api/cases/CS-02051')).summary).toBe(summary === 'No summary recorded.' ? '' : summary);
	});

	it('AC4 a failed note leaves the notes as they were and the form usable', async () => {
		mockDb.reset();
		await signIn('investigator');
		const addNote = spy(cases, 'addNote').mockRejectedValue(new Error('down'));
		const { container: c } = await show('CS-02051');
		await openTab(c, 'Notes');
		const before = c.querySelectorAll('li.note').length;
		const area = c.querySelector<HTMLTextAreaElement>('form.notes__form textarea')!;
		area.value = 'A note that fails';
		area.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		byText(c.querySelector('form.notes__form'), 'Add note')!.click();
		await until(() => addNote.mock.calls.length > 0, 'the request');
		await until(() => !!byText(c.querySelector('form.notes__form'), 'Add note'), 'busy to clear');
		expect(c.querySelectorAll('li.note').length).toBe(before);
		area.value = 'Try again';
		area.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		expect(byText(c.querySelector('form.notes__form'), 'Add note')!.disabled).toBe(false);
	});

	it('AC4 a failed Draft SAR stays on the case and enables the button again', async () => {
		mockDb.reset();
		await signIn('investigator');
		const create = spy(sars, 'createFromCase').mockRejectedValue(new Error('down'));
		const { container: c } = await show('CS-02051');
		const draft = byText(c, 'Draft SAR')!;
		draft.click();
		await until(() => create.mock.calls.length > 0, 'the request');
		await until(() => !byText(c, 'Draft SAR')!.disabled, 'busy to clear');
		expect(nav.goto).not.toHaveBeenCalled();
	});
});
