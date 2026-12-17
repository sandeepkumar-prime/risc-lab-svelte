// RISC-16, added in Build after the second blind review: what the alert page's bulk dialog sends and does,
// beyond the old e2e specs, in Chromium. The page runs on the real alert service, request layer and mock back
// end (latency 0); `api.post` is watched, calling through, so the test sees the body the page sends.
// - Finding of the second review: "— Unassign —" sends {"assigneeId":null}, as the old page's
//   `this.bulkAssignee || null` did, not the select's empty string (the mock treats both as unassign).
// - The person's comment on the card: the dialog's Cancel closes it without assigning (old `bulkOpen = false`),
//   and the selection stays.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { api, mockDb } from '../../../lib/core/http/api';
import { auth } from '../../../lib/core/services/auth.svelte';
import { page } from './page-state.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-state.svelte'));

import Page from './+page.svelte';

const ANALYST = 'priya.sharma@riskguard.demo';
const SESSION_KEY = 'riskguard.session';

async function until<T>(get: () => T | null | undefined | false, what: string): Promise<T> {
	for (let i = 0; i < 200; i++) {
		const v = get();
		if (v) return v;
		await tick();
		await new Promise((r) => setTimeout(r, 10));
	}
	throw new Error(`timed out waiting for ${what}`);
}

function button(root: ParentNode, text: string): HTMLButtonElement | undefined {
	return [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

/** Renders /alerts, selects the first open alert on page 1 and opens the bulk dialog. */
async function openBulkDialog(container: HTMLElement): Promise<{ id: string; modal: HTMLElement }> {
	const box = await until(
		() => container.querySelector<HTMLInputElement>('tbody input[type="checkbox"]:not([disabled])'),
		'an open alert to select'
	);
	const id = (box.getAttribute('aria-label') ?? '').replace('Select ', '');
	box.click();
	await tick();
	(await until(() => button(container, 'Assign…'), 'the Assign… button')).click();
	const modal = await until(dialog, 'the bulk dialog');
	expect(modal.textContent).toContain('Assign selected alerts');
	// The users come from the API after the page mounts.
	await until(() => modal.querySelectorAll('select option').length > 1, 'the users in the dialog');
	return { id, modal };
}

function bulkPosts(post: ReturnType<typeof vi.spyOn>): unknown[][] {
	return post.mock.calls.filter((c: unknown[]) => c[0] === '/api/alerts/bulk-assign');
}

describe('alert page bulk dialog', () => {
	beforeEach(async () => {
		mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		mockDb.reset();
		localStorage.removeItem(SESSION_KEY);
		await auth.login(ANALYST, 'demo123');
		page.url = new URL('http://localhost/alerts');
		page.state = {};
	});

	afterEach(() => {
		vi.restoreAllMocks();
		auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		document.body.innerHTML = '';
	});

	it('AC3 "— Unassign —" in the bulk dialog sends assigneeId null, as the old page did, not an empty string', async () => {
		const post = vi.spyOn(api, 'post');
		const { container } = await render(Page);
		const { id, modal } = await openBulkDialog(container);
		const select = modal.querySelector<HTMLSelectElement>('select[aria-label="Assignee"]')!;
		expect(select.value).toBe('');
		expect(select.selectedOptions[0].textContent).toContain('Unassign');

		button(modal, 'Assign')!.click();
		await until(() => !dialog(), 'the dialog to close after assigning');
		const calls = bulkPosts(post);
		expect(calls).toHaveLength(1);
		expect(JSON.stringify(calls[0][1])).toBe(`{"ids":["${id}"],"assigneeId":null}`);
	});

	it('AC3 an analyst chosen in the bulk dialog is sent by id', async () => {
		const post = vi.spyOn(api, 'post');
		const { container } = await render(Page);
		const { id, modal } = await openBulkDialog(container);
		const select = modal.querySelector<HTMLSelectElement>('select[aria-label="Assignee"]')!;
		const userId = select.options[1].value;
		select.value = userId;
		select.dispatchEvent(new Event('change', { bubbles: true }));
		await tick();

		button(modal, 'Assign')!.click();
		await until(() => !dialog(), 'the dialog to close after assigning');
		const calls = bulkPosts(post);
		expect(calls).toHaveLength(1);
		expect(JSON.stringify(calls[0][1])).toBe(`{"ids":["${id}"],"assigneeId":"${userId}"}`);
	});

	it("AC3 the bulk dialog's Cancel closes it without assigning, and the selection stays", async () => {
		const post = vi.spyOn(api, 'post');
		const { container } = await render(Page);
		const { id, modal } = await openBulkDialog(container);

		button(modal, 'Cancel')!.click();
		await until(() => !dialog(), 'the dialog to close on Cancel');
		// Past any request a click could have started (latency 0).
		await new Promise((r) => setTimeout(r, 100));
		expect(bulkPosts(post)).toHaveLength(0);
		expect(container.querySelector('.bulkbar')?.textContent).toContain('1 selected');
		expect(container.querySelector<HTMLInputElement>(`input[aria-label="Select ${id}"]`)?.checked).toBe(true);
		expect(document.body.textContent).not.toContain('Alerts reassigned');
	});
});
