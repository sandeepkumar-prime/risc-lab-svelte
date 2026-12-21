// RISC-48 AC4, Draft SAR in flight: in the old page (risc-lab cba2465, features/cases/case-detail.component.ts
// draftSar sets `busy`; case-detail.component.html `[disabled]="!isActive || busy"` on Draft SAR and on every
// transition button) Draft SAR and the transition buttons are disabled while the SAR request is open, a second click
// sends nothing, and a failed request enables them again (the person kept this quirk in RISC-Q93 item 2). Added after
// Verify of 2026-12-20, which found that switching `busy` off in the page left every test passing.
// In Chromium, over the in-browser mock back end; the SAR request is held open by a spy on `sars.createFromCase`.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { mockDb } from '../../lib/core/http/api';
import type { Sar } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { sars } from '../../lib/core/services/sars';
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

async function show() {
	page.params = { id: CASE };
	const r = await render(Page);
	const c = r.container;
	await until(() => !!c.querySelector('.kv-grid'), `the overview of ${CASE}`);
	return c;
}

const draftButton = (c: HTMLElement) => Array.from(c.querySelectorAll('button')).find((b) => text(b).endsWith('Draft SAR'))!;
/** The transition buttons in the page header, by label, with whether each is disabled. */
const transitionState = (c: HTMLElement) =>
	Array.from(c.querySelectorAll<HTMLButtonElement>('.page-header__actions button')).map((b) => [text(b), b.disabled] as const);

describe('AC4 Draft SAR in flight disables Draft SAR and the transitions', () => {
	it('AC4 while the SAR request is open, Draft SAR and every transition are disabled and a second click sends nothing', async () => {
		const c = await show();
		const before = transitionState(c);
		expect(before.length).toBeGreaterThan(0);
		expect(before.some(([, off]) => !off)).toBe(true);
		expect(draftButton(c).disabled).toBe(false);
		const request = held<Sar>();
		const create = vi.spyOn(sars, 'createFromCase').mockImplementation(() => request.promise);
		draftButton(c).click();
		await tick();
		expect(create).toHaveBeenCalledTimes(1);
		expect(draftButton(c).disabled).toBe(true);
		expect(transitionState(c)).toStrictEqual(before.map(([label]) => [label, true]));
		draftButton(c).click();
		await tick();
		expect(create).toHaveBeenCalledTimes(1);
		request.resolve({ id: 'SAR-HELD', caseId: CASE } as Sar);
		await until(() => nav.goto.mock.calls.length > 0, 'the navigation');
		expect(nav.goto).toHaveBeenCalledWith('/sar/SAR-HELD');
	});

	it('AC4 when the SAR request fails, Draft SAR and the transitions are enabled again as before', async () => {
		const c = await show();
		const before = transitionState(c);
		const request = held<Sar>();
		vi.spyOn(sars, 'createFromCase').mockImplementation(() => request.promise);
		draftButton(c).click();
		await tick();
		expect(draftButton(c).disabled).toBe(true);
		request.reject(new Error('refused'));
		await until(() => !draftButton(c).disabled, 'Draft SAR enabled again');
		expect(transitionState(c)).toStrictEqual(before);
		expect(nav.goto).not.toHaveBeenCalled();
	});
});
