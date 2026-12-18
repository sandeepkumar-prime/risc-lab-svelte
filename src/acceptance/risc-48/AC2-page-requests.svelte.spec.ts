// RISC-48 AC2, on the page: the case detail page sends the old requests (risc-lab cba2465,
// features/cases/case-detail.component.ts assign, setPriority, draftSar), watched on RISC-11's `api` (the spies
// call through to the mock back end). Added after the blind review of 2026-12-18, which found AC2 checked the
// services only: the Investigator select's "Team queue" (empty value) must send `assigneeId: null`, a person must
// send their id, Priority sends the new priority, and Draft SAR posts `{ caseId }` and goes to `/sar/<new id>`.
// In Chromium, over the in-browser mock back end.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { api, mockDb } from '../../lib/core/http/api';
import type { CaseDetail, Sar } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { text } from '../../test-helpers/ui';
import { page } from '../../routes/(app)/cases/[id]/page-state.svelte';
import { DEMO_PASSWORD, USERS } from './modules';

const nav = vi.hoisted(() => ({ goto: vi.fn((_url: string) => Promise.resolve()) }));
vi.mock('$app/navigation', () => nav);
vi.mock('$app/state', async () => await import('../../routes/(app)/cases/[id]/page-state.svelte'));

import Page from '../../routes/(app)/cases/[id]/+page.svelte';

const CASE = 'CS-02051';

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

async function signIn(role: keyof typeof USERS): Promise<void> {
	auth.logout(false);
	await auth.login(USERS[role], DEMO_PASSWORD);
}

beforeAll(() => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
});

afterEach(() => {
	vi.restoreAllMocks();
	nav.goto.mockClear();
});

afterAll(() => auth.logout(false));

async function show(id: string) {
	page.params = { id };
	const r = await render(Page);
	const c = r.container;
	await until(() => !!c.querySelector('.kv-grid'), `the overview of ${id}`);
	return c;
}

function select(c: HTMLElement, label: string): HTMLSelectElement {
	const f = Array.from(c.querySelectorAll('label.field')).find((l) => text(l.querySelector('.field__label')) === label);
	const s = f?.querySelector('select');
	if (!s) throw new Error(`no ${label} select`);
	return s;
}

async function choose(s: HTMLSelectElement, value: string): Promise<void> {
	s.value = value;
	s.dispatchEvent(new Event('change', { bubbles: true }));
	await tick();
}

/** The PATCH requests made to the case, as [path, body] pairs. */
const patches = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((a) => [a[0], a[1]]);

describe('AC2 the page sends the old requests', () => {
	it('AC2 Investigator "Team queue" sends PATCH { assigneeId: null }, toasts and reloads', async () => {
		mockDb.reset();
		await signIn('admin');
		const someone = (await api.get<CaseDetail>(`/api/cases/${CASE}`)).assigneeId ?? 'U005';
		await api.patch(`/api/cases/${CASE}`, { assigneeId: someone });
		const c = await show(CASE);
		const investigator = select(c, 'Investigator');
		// The investigators' options arrive after the case; the select shows the assignee once they have.
		await until(() => investigator.value === someone, `the Investigator select to show ${someone}`);
		const patch = vi.spyOn(api, 'patch');
		const get = vi.spyOn(api, 'get');
		const success = vi.spyOn(toast, 'success');
		await choose(investigator, '');
		await until(() => success.mock.calls.length > 0, 'the toast');
		expect(patches(patch)).toStrictEqual([[`/api/cases/${CASE}`, { assigneeId: null }]]);
		expect(success).toHaveBeenCalledWith('Investigator updated');
		await until(() => get.mock.calls.some((a) => a[0] === `/api/cases/${CASE}`), 'the reload');
		expect((await api.get<CaseDetail>(`/api/cases/${CASE}`)).assigneeId ?? null).toBeNull();
	});

	it('AC2 Investigator set to a person sends PATCH { assigneeId: <id> }', async () => {
		mockDb.reset();
		await signIn('admin');
		await api.patch(`/api/cases/${CASE}`, { assigneeId: null });
		const c = await show(CASE);
		const investigator = select(c, 'Investigator');
		await until(() => investigator.options.length > 1, 'the investigators');
		const person = Array.from(investigator.options).find((o) => o.value !== '')!.value;
		const patch = vi.spyOn(api, 'patch');
		const success = vi.spyOn(toast, 'success');
		await choose(investigator, person);
		await until(() => success.mock.calls.length > 0, 'the toast');
		expect(patches(patch)).toStrictEqual([[`/api/cases/${CASE}`, { assigneeId: person }]]);
		expect((await api.get<CaseDetail>(`/api/cases/${CASE}`)).assigneeId).toBe(person);
	});

	it('AC2 Priority sends PATCH { priority } and reloads, with no toast', async () => {
		mockDb.reset();
		await signIn('admin');
		const c = await show(CASE);
		const priority = select(c, 'Priority');
		const next = priority.value === 'low' ? 'critical' : 'low';
		const patch = vi.spyOn(api, 'patch');
		const get = vi.spyOn(api, 'get');
		const success = vi.spyOn(toast, 'success');
		await choose(priority, next);
		await until(() => get.mock.calls.some((a) => a[0] === `/api/cases/${CASE}`), 'the reload');
		expect(patches(patch)).toStrictEqual([[`/api/cases/${CASE}`, { priority: next }]]);
		expect(success).not.toHaveBeenCalled();
		expect((await api.get<CaseDetail>(`/api/cases/${CASE}`)).priority).toBe(next);
	});

	it('AC2 Draft SAR posts { caseId }, toasts the new id and goes to /sar/<id>', async () => {
		mockDb.reset();
		await signIn('investigator');
		const c = await show(CASE);
		const post = vi.spyOn(api, 'post');
		const success = vi.spyOn(toast, 'success');
		const draft = Array.from(c.querySelectorAll('button')).find((b) => text(b).endsWith('Draft SAR'))!;
		draft.click();
		await until(() => nav.goto.mock.calls.length > 0, 'the navigation');
		expect(post.mock.calls.map((a) => [a[0], a[1]])).toStrictEqual([['/api/sars', { caseId: CASE }]]);
		const created = (await post.mock.results[0].value) as Sar;
		expect(created.caseId).toBe(CASE);
		expect(success).toHaveBeenCalledWith('SAR draft created', created.id);
		expect(nav.goto).toHaveBeenCalledWith(`/sar/${created.id}`);
	});
});
