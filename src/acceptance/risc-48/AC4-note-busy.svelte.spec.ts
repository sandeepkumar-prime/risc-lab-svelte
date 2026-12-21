// RISC-48 AC4, a note in flight: in the old page (risc-lab cba2465, features/cases/case-detail.component.ts addNote
// sets `noteBusy` until the request ends; shared/ui/ui.components.ts:325-326 the notes form's button is
// `[disabled]="!draft.trim() || busy"` and reads "Saving…" while busy, "Add note" otherwise) the Add note button is
// disabled and reads "Saving…" while the note saves, then reads "Add note" again after success and after failure.
// Added after Verify of 2026-12-21, which found that never setting `noteBusy` in the page left every test passing.
// In Chromium, over the in-browser mock back end; the note request is held open by a spy on `cases.addNote`.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { mockDb } from '../../lib/core/http/api';
import { auth } from '../../lib/core/services/auth.svelte';
import { cases } from '../../lib/core/services/cases';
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

beforeAll(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	auth.logout(false);
	await auth.login(USERS.investigator, DEMO_PASSWORD);
});

afterEach(() => {
	vi.restoreAllMocks();
	nav.goto.mockClear();
});

afterAll(() => auth.logout(false));

/** A promise the test settles by hand. */
function held<T>() {
	let resolve!: (v: T) => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

type Note = Awaited<ReturnType<typeof cases.addNote>>;

async function notesTab() {
	page.params = { id: CASE };
	const r = await render(Page);
	const c = r.container;
	await until(() => !!c.querySelector('.kv-grid'), `the overview of ${CASE}`);
	const tab = Array.from(c.querySelectorAll<HTMLButtonElement>('app-tabs button')).find((b) => text(b).startsWith('Notes'));
	if (!tab) throw new Error('no Notes tab');
	tab.click();
	await until(() => !!c.querySelector('form.notes__form textarea'), 'the note form');
	return c;
}

const submit = (c: HTMLElement) => c.querySelector<HTMLButtonElement>('form.notes__form button[type=submit]')!;

async function write(c: HTMLElement, note: string): Promise<void> {
	const area = c.querySelector<HTMLTextAreaElement>('form.notes__form textarea')!;
	area.value = note;
	area.dispatchEvent(new Event('input', { bubbles: true }));
	await tick();
}

describe('AC4 a note in flight disables Add note and reads "Saving…"', () => {
	it('AC4 while the note saves, the button is disabled and reads "Saving…"; after success it reads "Add note" again', async () => {
		const c = await notesTab();
		await write(c, 'Called the branch manager.');
		expect(text(submit(c))).toBe('Add note');
		expect(submit(c).disabled).toBe(false);
		const request = held<Note>();
		const add = vi.spyOn(cases, 'addNote').mockImplementation(() => request.promise);
		submit(c).click();
		await tick();
		expect(add).toHaveBeenCalledTimes(1);
		expect(text(submit(c))).toBe('Saving…');
		expect(submit(c).disabled).toBe(true);
		request.resolve({
			id: 'N-HELD',
			authorId: USERS.investigator,
			authorName: 'Investigator',
			text: 'Called the branch manager.',
			createdAt: new Date().toISOString()
		} as unknown as Note);
		await until(() => text(submit(c)) !== 'Saving…', 'the button to read Add note again');
		expect(text(submit(c))).toBe('Add note');
		await write(c, 'A second note.');
		expect(submit(c).disabled).toBe(false);
	});

	it('AC4 when the note fails, the button reads "Add note" and is enabled again', async () => {
		const c = await notesTab();
		await write(c, 'A note that fails.');
		const request = held<Note>();
		vi.spyOn(cases, 'addNote').mockImplementation(() => request.promise);
		submit(c).click();
		await tick();
		expect(text(submit(c))).toBe('Saving…');
		expect(submit(c).disabled).toBe(true);
		request.reject(new Error('refused'));
		await until(() => text(submit(c)) !== 'Saving…', 'the button to read Add note again');
		expect(text(submit(c))).toBe('Add note');
		await write(c, 'Try again.');
		expect(submit(c).disabled).toBe(false);
	});
});
