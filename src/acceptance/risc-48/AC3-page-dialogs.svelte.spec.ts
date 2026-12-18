// RISC-48 AC3, on the page: what the case detail page hands to the confirm dialog, and what it does with the answer.
// Added after the second blind review of 2026-12-18, which found AC3 pinned the helpers (transitionConfirm,
// removeConfirm) only: a page that called confirm.ask with other options, or sent a transition without the
// confirmed comment, passed every spec. Here each transition button of every status, and an evidence Remove, is
// clicked on the rendered page; confirm.ask must receive the options the old component built (the same golden as
// AC3-confirm-upload.spec.ts, recorded by running risc-lab cba2465's runTransition and removeDocument), and the
// confirmed comment must reach POST /api/cases/<id>/transition. In Chromium, over the in-browser mock back end.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import golden from './AC3-confirm-upload-golden.json';
import { api, mockDb } from '../../lib/core/http/api';
import type { Case, CaseStatus } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { text } from '../../test-helpers/ui';
import { page } from '../../routes/(app)/cases/[id]/page-state.svelte';
import { transitionsFor } from '../../routes/(app)/cases/[id]/case-detail';
import { DEMO_PASSWORD, USERS } from './modules';

const nav = vi.hoisted(() => ({ goto: vi.fn((_url: string) => Promise.resolve()) }));
vi.mock('$app/navigation', () => nav);
vi.mock('$app/state', async () => await import('../../routes/(app)/cases/[id]/page-state.svelte'));

import Page from '../../routes/(app)/cases/[id]/+page.svelte';

type Role = keyof typeof USERS;
const ROLES = Object.keys(USERS) as Role[];

/** The options as the dialog receives them (a key left undefined counts as absent), as in AC3-confirm-upload.spec.ts. */
const asReceived = (o: unknown) => JSON.parse(JSON.stringify(o)) as unknown;

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

async function signIn(role: Role): Promise<void> {
	auth.logout(false);
	await auth.login(USERS[role], DEMO_PASSWORD);
}

beforeAll(() => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
});

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
	nav.goto.mockClear();
});

afterAll(() => auth.logout(false));

/** The case in the mock back end; the golden's second id (CS-00007, not seeded) is a copy of CS-02051 under that id. */
function caseFor(caseId: string): Case {
	// The mock back end is the reference's own code and is typed loosely here.
	const all = (mockDb.state as unknown as { cases: Case[] }).cases;
	let c = all.find((x) => x.id === caseId);
	if (!c) {
		const base = all.find((x) => x.id === 'CS-02051');
		if (!base) throw new Error('no seeded case CS-02051');
		c = { ...$state.snapshot(base), id: caseId };
		all.push(c);
	}
	return c;
}

/** Puts a case into a status in the mock back end. */
function setStatus(caseId: string, status: CaseStatus): void {
	caseFor(caseId).status = status;
}

async function show(id: string) {
	page.params = { id };
	const r = await render(Page);
	await until(() => !!r.container.querySelector('.kv-grid'), `the overview of ${id}`);
	return r;
}

const headerButton = (c: HTMLElement, label: string) =>
	Array.from(c.querySelectorAll<HTMLButtonElement>('.page-header__actions button')).find((b) => text(b) === label);

/** The transition requests made, as [path, body] pairs. */
const transitionPosts = (spy: { mock: { calls: unknown[][] } }) =>
	spy.mock.calls.filter((a) => String(a[0]).endsWith('/transition')).map((a) => [a[0], a[1]]);

const transitions = golden.transitions.filter((g) => g.caseId === 'CS-02051' || g.caseId === 'CS-00007');

describe('AC3 the page hands the old options to the confirm dialog and sends the confirmed comment', () => {
	it('AC3 the golden gives the page a transition to click for every status but closed', () => {
		const statuses = new Set(transitions.map((g) => g.status));
		for (const s of ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed']) expect(statuses, s).toContain(s);
	});

	for (const g of transitions) {
		it(`AC3 ${g.caseId} ${g.status}: "${g.transition.label}" asks with the old options and posts the comment`, async () => {
			const role = ROLES.find((r) => transitionsFor(g.status as CaseStatus, r).some((t) => t.to === g.transition.to && t.label === g.transition.label && t.allowed));
			expect(role, `a role allowed to ${g.transition.label}`).toBeDefined();
			mockDb.reset();
			await signIn(role!);
			setStatus(g.caseId, g.status as CaseStatus);
			const r = await show(g.caseId);
			const button = headerButton(r.container, g.transition.label);
			expect(button, `the ${g.transition.label} button`).toBeDefined();
			expect(button!.disabled).toBe(false);

			const ask = vi.spyOn(confirm, 'ask');
			const post = vi.spyOn(api, 'post');
			button!.click();
			await until(() => !!confirm.pending, 'the confirm dialog');
			expect(ask).toHaveBeenCalledTimes(1);
			expect(asReceived(ask.mock.calls[0][0]), 'the options handed to confirm.ask').toEqual(g.options);

			const comment = `AC3 comment for ${g.transition.to}`;
			confirm.resolve(true, comment);
			await until(() => transitionPosts(post).length > 0, 'the transition request');
			expect(transitionPosts(post)).toStrictEqual([[`/api/cases/${g.caseId}/transition`, { to: g.transition.to, comment }]]);
			r.unmount();
		});
	}

	it('AC3 a cancelled transition dialog sends no request', async () => {
		const g = transitions.find((x) => x.status === 'open' && x.caseId === 'CS-02051')!;
		mockDb.reset();
		await signIn('admin');
		setStatus(g.caseId, 'open');
		const r = await show(g.caseId);
		const post = vi.spyOn(api, 'post');
		headerButton(r.container, g.transition.label)!.click();
		await until(() => !!confirm.pending, 'the confirm dialog');
		confirm.resolve(false, 'ignored');
		for (let i = 0; i < 20; i++) await tick();
		expect(transitionPosts(post)).toStrictEqual([]);
		r.unmount();
	});

	for (const g of golden.removals) {
		it(`AC3 Remove "${g.doc.name}" asks with the old options and deletes the document`, async () => {
			mockDb.reset();
			await signIn('investigator');
			const c = caseFor(g.caseId);
			c.status = 'investigating';
			c.documents = [{ ...g.doc, uploadedBy: 'Mei Lin', uploadedAt: new Date().toISOString() }];
			const r = await show(g.caseId);
			const tab = Array.from(r.container.querySelectorAll<HTMLButtonElement>('app-tabs button')).find((b) => text(b).startsWith('Evidence'));
			tab!.click();
			await until(() => !!r.container.querySelector('ul.files button'), 'the Remove button');
			const remove = r.container.querySelector<HTMLButtonElement>(`ul.files button[aria-label="Remove ${g.doc.name}"]`);
			expect(remove, `Remove ${g.doc.name}`).not.toBeNull();

			const ask = vi.spyOn(confirm, 'ask');
			const del = vi.spyOn(api, 'delete');
			remove!.click();
			await until(() => !!confirm.pending, 'the confirm dialog');
			expect(ask).toHaveBeenCalledTimes(1);
			expect(asReceived(ask.mock.calls[0][0]), 'the options handed to confirm.ask').toEqual(g.options);

			confirm.resolve(true);
			await until(() => !r.container.querySelector('ul.files li'), 'the document to leave the list');
			expect(del.mock.calls.map((a) => a[0])).toStrictEqual([`/api/cases/${g.caseId}/documents/${g.doc.id}`]);
			r.unmount();
		});
	}
});
