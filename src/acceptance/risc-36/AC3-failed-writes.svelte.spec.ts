// RISC-36 AC3, "a failed action leaves the page and dialog as they were": the investigation page in Chromium,
// with the alert service's writes held and then rejected, as the old component's `error: () => (this.busy =
// false)` handlers expect (risc-lab cba2465, features/alerts/alert-detail.component.ts). While a write runs the
// actions are disabled (busy); when it fails, busy clears, the dialog stays open with what the person entered,
// the alert is unchanged and the page does not navigate. Reads (the alert, the users, the customer's cases) go to
// the real service, request layer and mock back end (latency 0). The mock's own failure rate cannot do this: its
// settings are read once at start, and after a reload the read fails too (docs/cards/RISC-36.md, Plan).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { goto } from '$app/navigation';
import { api, mockDb } from '../../lib/core/http/api';
import type { Alert, Case, Paged } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { ANALYST, DEMO_PASSWORD, SESSION_KEY } from './modules';
import { page } from './page-state.svelte';

/** Writes the test holds: each call waits until the test rejects it. Reads go through. */
const writes = vi.hoisted(() => ({
	hold: false,
	pending: [] as { name: string; args: unknown[]; reject: (e: unknown) => void }[]
}));

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-state.svelte'));
vi.mock('../../lib/core/services/alerts', async (importOriginal) => {
	const real = await importOriginal<typeof import('../../lib/core/services/alerts')>();
	const calls = real.alerts as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
	const held =
		(name: string) =>
		(...args: unknown[]) =>
			writes.hold ? new Promise((_, reject) => writes.pending.push({ name, args, reject })) : calls[name](...args);
	return {
		...real,
		alerts: {
			...real.alerts,
			assign: held('assign'),
			setStatus: held('setStatus'),
			bulkAssign: held('bulkAssign'),
			addNote: held('addNote'),
			escalate: held('escalate')
		}
	};
});

import Page from '../../routes/(app)/alerts/[id]/+page.svelte';

const FP_SECOND_LAST = 'Duplicate of previously reviewed alert';
const TP_LAST = 'Referred to fraud team';

async function until<T>(get: () => T | null | undefined | false, what: string): Promise<T> {
	for (let i = 0; i < 300; i++) {
		const v = get();
		if (v) return v;
		await tick();
		await new Promise((r) => setTimeout(r, 10));
	}
	throw new Error(`timed out waiting for ${what}`);
}

const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

function button(root: ParentNode, text: string): HTMLButtonElement | undefined {
	return [...root.querySelectorAll('button')].find((b) => norm(b.textContent) === text);
}

const dialog = (name: string) => document.querySelector<HTMLElement>(`[role="dialog"][aria-label="${name}"]`);
const heading = () => norm(document.querySelector('h1')?.textContent);
const assignee = () => document.querySelector<HTMLSelectElement>('select[aria-label="Assignee"]');

/** The input, select or textarea of the form field whose label reads `label`. */
function field<T extends HTMLElement>(root: ParentNode, label: string): T {
	const labels = [...root.querySelectorAll('label')].filter((l) => norm(l.querySelector('.field__label')?.textContent ?? l.textContent) === label);
	expect(labels, `one field labelled "${label}"`).toHaveLength(1);
	const control = labels[0].querySelector('input, select, textarea');
	expect(control, `a control in "${label}"`).not.toBeNull();
	return control as T;
}

function choose(select: HTMLSelectElement, value: string): void {
	select.value = value;
	select.dispatchEvent(new Event('change', { bubbles: true }));
}

function type(control: HTMLInputElement | HTMLTextAreaElement, value: string): void {
	control.value = value;
	control.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Waits for the held write `name`, then fails it (and any other held write). */
async function fail(name: string): Promise<unknown[]> {
	const call = await until(() => writes.pending.find((p) => p.name === name), `the ${name} request`);
	const all = writes.pending.splice(0);
	for (const p of all) p.reject(new Error('Action failed (held by the test)'));
	await tick();
	return call.args;
}

/** Renders the page for `id` and waits for the alert and the users. */
async function open(id: string): Promise<HTMLElement> {
	page.params = { id };
	page.url = new URL(`http://localhost/alerts/${id}`);
	const { container } = await render(Page);
	await until(() => heading().startsWith(id) && button(document, 'Close as false positive'), `the page of ${id}`);
	await until(() => (assignee()?.options.length ?? 0) > 1, 'the users in the assignment list');
	return container;
}

const headerActions = ['Close as false positive', 'Close as true positive', 'Escalate to case'];

function expectActions(enabled: boolean): void {
	for (const name of headerActions) {
		const b = button(document, name);
		expect(b, name).toBeDefined();
		expect(b!.disabled, `${name} disabled`).toBe(!enabled);
	}
}

/** An open alert whose customer has an active case, found through the mock back end. */
async function alertWithActiveCase(): Promise<{ alert: Alert; caseIds: string[] }> {
	const cases = await api.get<Paged<Case>>('/api/cases?status=active&pageSize=200');
	const open = await api.get<Paged<Alert>>('/api/alerts?status=open&pageSize=200');
	const alert = open.items.find((a) => cases.items.some((c) => c.customerId === a.customerId));
	expect(alert, 'an open alert whose customer has an active case').toBeDefined();
	return { alert: alert!, caseIds: cases.items.filter((c) => c.customerId === alert!.customerId).map((c) => c.id) };
}

describe('AC3 a failed action leaves the page and dialog as they were', () => {
	beforeEach(async () => {
		mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await auth.login(ANALYST, DEMO_PASSWORD);
		writes.hold = true;
		writes.pending.length = 0;
		vi.mocked(goto).mockClear();
	});

	afterEach(() => {
		writes.hold = false;
		for (const p of writes.pending.splice(0)) p.reject(new Error('test over'));
		auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		document.body.innerHTML = '';
	});

	it('AC3 a failed "Assign to me" disables the actions while it runs, then clears busy and keeps the alert as it was', async () => {
		await open('AL-00051');
		expect(heading()).toContain('New');
		button(document, 'Assign to me')!.click();
		await until(() => writes.pending.length, 'the assign request');
		await tick();
		expectActions(false);
		expect(assignee()!.disabled, 'assignment list disabled while busy').toBe(true);

		expect(await fail('assign')).toEqual(['AL-00051', 'U001']);
		await until(() => !button(document, 'Escalate to case')?.disabled, 'busy to clear');
		expectActions(true);
		expect(button(document, 'Assign to me')?.disabled).toBe(false);
		expect(assignee()!.disabled).toBe(false);
		expect(heading()).toContain('New');
		expect(goto).not.toHaveBeenCalled();
	});

	it('AC3 a failed change in the assignment panel clears busy and leaves the actions usable', async () => {
		await open('AL-00051');
		choose(assignee()!, 'U002');
		await until(() => writes.pending.length, 'the assign request');
		await tick();
		expectActions(false);

		expect(await fail('assign')).toEqual(['AL-00051', 'U002']);
		await until(() => !button(document, 'Escalate to case')?.disabled, 'busy to clear');
		expectActions(true);
		expect(assignee()!.disabled).toBe(false);
		expect(button(document, 'Assign to me')).toBeDefined();
		expect(heading()).toContain('New');
		expect(goto).not.toHaveBeenCalled();
	});

	for (const [kind, title, reason, status] of [
		['false', 'Close as false positive', FP_SECOND_LAST, 'closed_fp'],
		['true', 'Close as true positive', TP_LAST, 'closed_tp']
	] as const) {
		it(`AC3 a failed close as ${kind} positive keeps the dialog open with the reason and rationale, and clears busy`, async () => {
			await open('AL-00051');
			button(document, title)!.click();
			const modal = await until(() => dialog(title), `the "${title}" dialog`);
			const select = field<HTMLSelectElement>(modal, 'Disposition reason *');
			choose(select, reason);
			const rationale = field<HTMLTextAreaElement>(modal, 'Rationale (recommended)');
			type(rationale, '  Checked the source of funds.  ');
			await tick();
			button(modal, 'Close alert')!.click();

			await until(() => button(modal, 'Closing…'), 'the busy label "Closing…"');
			expect(button(modal, 'Closing…')!.disabled).toBe(true);
			expect(await fail('setStatus')).toEqual(['AL-00051', status, `${reason} – Checked the source of funds.`]);

			await until(() => button(modal, 'Close alert'), 'the label "Close alert" back');
			expect(dialog(title), 'the dialog stays open').not.toBeNull();
			expect(button(modal, 'Close alert')!.disabled).toBe(false);
			expect(field<HTMLSelectElement>(modal, 'Disposition reason *').value).toBe(reason);
			expect(field<HTMLTextAreaElement>(modal, 'Rationale (recommended)').value).toBe('  Checked the source of funds.  ');
			expect(heading()).toContain('New');
			expect(goto).not.toHaveBeenCalled();
		});
	}

	it('AC3 a failed escalation to a new case keeps the dialog open with its title, summary and investigator, and does not navigate', async () => {
		await open('AL-00051');
		button(document, 'Escalate to case')!.click();
		const modal = await until(() => dialog('Escalate to investigation'), 'the escalate dialog');
		type(field<HTMLInputElement>(modal, 'Case title *'), 'Cash deposits above threshold');
		type(field<HTMLTextAreaElement>(modal, 'Summary'), 'One cash deposit of $37,320.');
		const investigator = field<HTMLSelectElement>(modal, 'Assign investigator');
		await until(() => investigator.options.length > 1, 'the investigators');
		const chosen = investigator.options[1].value;
		choose(investigator, chosen);
		await tick();
		button(modal, 'Escalate')!.click();

		await until(() => button(modal, 'Escalating…'), 'the busy label "Escalating…"');
		expect(button(modal, 'Escalating…')!.disabled).toBe(true);
		const [id, payload] = await fail('escalate');
		expect(id).toBe('AL-00051');
		expect(payload).toEqual({ title: 'Cash deposits above threshold', summary: 'One cash deposit of $37,320.', assigneeId: chosen });

		await until(() => button(modal, 'Escalate'), 'the label "Escalate" back');
		expect(dialog('Escalate to investigation'), 'the dialog stays open').not.toBeNull();
		expect(button(modal, 'Escalate')!.disabled).toBe(false);
		expect(field<HTMLInputElement>(modal, 'Case title *').value).toBe('Cash deposits above threshold');
		expect(field<HTMLTextAreaElement>(modal, 'Summary').value).toBe('One cash deposit of $37,320.');
		expect(field<HTMLSelectElement>(modal, 'Assign investigator').value).toBe(chosen);
		expect(heading()).toContain('New');
		expect(goto).not.toHaveBeenCalled();
	});

	it("AC3 a failed escalation to an existing case keeps the dialog open on that case, and does not navigate", async () => {
		writes.hold = false;
		const { alert, caseIds } = await alertWithActiveCase();
		writes.hold = true;
		await open(alert.id);
		button(document, 'Escalate to case')!.click();
		const modal = await until(() => dialog('Escalate to investigation'), 'the escalate dialog');
		const select = await until(() => {
			const s = modal.querySelector('label select') as HTMLSelectElement | null;
			return s && s.options.length ? s : null;
		}, 'the active cases');
		const cases = field<HTMLSelectElement>(modal, 'Active cases for this customer');
		expect(cases).toBe(select);
		expect(caseIds).toContain(cases.value);
		const chosen = cases.value;
		button(modal, 'Escalate')!.click();

		await until(() => button(modal, 'Escalating…'), 'the busy label "Escalating…"');
		const [id, payload] = await fail('escalate');
		expect(id).toBe(alert.id);
		expect(payload).toEqual({ caseId: chosen });

		await until(() => button(modal, 'Escalate'), 'the label "Escalate" back');
		expect(dialog('Escalate to investigation'), 'the dialog stays open').not.toBeNull();
		expect(button(modal, 'Escalate')!.disabled).toBe(false);
		expect(field<HTMLSelectElement>(modal, 'Active cases for this customer').value).toBe(chosen);
		expect(goto).not.toHaveBeenCalled();
	});

	it('AC3 a failed note clears the saving state and adds nothing to the list', async () => {
		await open('AL-00051');
		const notesTab = [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => norm(t.textContent).startsWith('Notes'));
		expect(notesTab).toBeDefined();
		notesTab!.click();
		const box = await until(() => document.querySelector<HTMLTextAreaElement>('app-notes textarea'), 'the note box');
		expect(document.body.textContent).toContain('No notes yet');
		type(box, 'Called branch.');
		await tick();
		button(document, 'Add note')!.click();

		await until(() => button(document, 'Saving…'), 'the busy label "Saving…"');
		expect(await fail('addNote')).toEqual(['AL-00051', 'Called branch.']);
		await until(() => button(document, 'Add note'), 'the label "Add note" back');
		expect(document.querySelectorAll('app-notes .note')).toHaveLength(0);
		expect(document.body.textContent).toContain('No notes yet');
		expect(norm(notesTab!.textContent)).toMatch(/^Notes ?0$/);
		expect(goto).not.toHaveBeenCalled();
	});
});
