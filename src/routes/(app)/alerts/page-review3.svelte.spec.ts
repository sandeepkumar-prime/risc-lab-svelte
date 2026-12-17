// RISC-16, added in Build after the third blind review: six things the alert page shows or does that no card or
// reference test noticed when removed. In Chromium, on the real alert service, request layer and mock back end
// (latency 0). `goto` is a stand-in that writes the shallow navigation's state, as SvelteKit's does, so a filter
// change reaches the page as it does in the app.
// 1. The search box shows the query string's q (old [ngModel]="q"), and Clear empties it.  (AC2)
// 2. The status list shows the query string's status (old [ngModel]="status").             (AC2)
// 3. A failed Refresh shows the error alone, without the old table (old *ngIf="!error").    (AC2)
// 4. Escape, the backdrop and the X close the bulk dialog (old (close)="bulkOpen = false"). (AC3)
// 5. Select-all is disabled when the page has no open alert (old [disabled]).               (AC3)
// 6. A selected row is marked (old [class.is-selected]).                                     (AC3)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { mockDb } from '../../../lib/core/http/api';
import { auth } from '../../../lib/core/services/auth.svelte';
import { SCENARIO_LABEL } from '../../../lib/core/reference';
import { page } from './page-state.svelte';

vi.mock('$app/navigation', async () => {
	const { page } = await import('./page-state.svelte');
	return {
		goto: vi.fn((_url: string, opts?: { state?: { alertSearch?: string } }) => {
			page.state = opts?.state ?? {};
			return Promise.resolve();
		})
	};
});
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
const searchBox = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[aria-label="Search alerts"]')!;
const rows = (c: HTMLElement) => c.querySelectorAll('table.table tbody tr');

async function openBulkDialog(container: HTMLElement): Promise<HTMLElement> {
	(await until(() => button(container, 'Assign…'), 'the Assign… button')).click();
	return await until(dialog, 'the bulk dialog');
}

describe('alert page after the third blind review', () => {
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
		mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
		auth.logout(false);
		localStorage.removeItem(SESSION_KEY);
		document.body.innerHTML = '';
	});

	it('AC2 a reloaded address with ?q= shows that text in the search box', async () => {
		page.url = new URL('http://localhost/alerts?q=ALT-00042');
		const { container } = await render(Page);
		await until(() => button(container, 'Clear (1)'), 'the filter count');
		expect(searchBox(container).value).toBe('ALT-00042');
	});

	it('AC2 Clear empties the search box of the text that was searched', async () => {
		const { container } = await render(Page);
		await until(() => rows(container).length > 0, 'the first page of alerts');
		const box = searchBox(container);
		box.value = 'zzz-no-such-alert';
		box.closest('form')!.requestSubmit();
		(await until(() => button(container, 'Clear (1)'), 'the filter count')).click();
		await until(() => !button(container, 'Clear (1)'), 'the filters to clear');
		await tick();
		expect(page.state.alertSearch).toBe('');
		expect(searchBox(container).value).toBe('');
	});

	it('AC2 a reloaded address with ?status=all shows "All statuses" in the status list', async () => {
		page.url = new URL('http://localhost/alerts?status=all');
		const { container } = await render(Page);
		await until(() => rows(container).length > 0, 'the first page of alerts');
		const status = container.querySelector<HTMLSelectElement>('select[aria-label="Status"]')!;
		expect(status.value).toBe('all');
		expect(status.selectedOptions[0].textContent).toBe('All statuses');
	});

	// Not in the review: the same kept value for the other three lists, found in the lead's own sweep.
	it('AC2 a reloaded address shows its priority, scenario and assignee in their lists', async () => {
		const scenario = Object.keys(SCENARIO_LABEL)[0];
		page.url = new URL(`http://localhost/alerts?status=all&priority=high&scenario=${scenario}&assignee=unassigned`);
		const { container } = await render(Page);
		await until(() => container.querySelector('app-empty-state, table.table'), 'the list or its empty state');
		const value = (label: string) => container.querySelector<HTMLSelectElement>(`form select[aria-label="${label}"]`)!.value;
		expect(value('Priority')).toBe('high');
		expect(value('Scenario')).toBe(scenario);
		expect(value('Assignee')).toBe('unassigned');
	});

	it('AC2 a failed Refresh shows the error without the table it had before', async () => {
		const { container } = await render(Page);
		await until(() => rows(container).length > 0, 'the first page of alerts');
		mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 1, persist: false };
		button(container, 'Refresh')!.click();
		await until(() => container.querySelector('app-error-state'), 'the error');
		await tick();
		expect(container.querySelector('app-error-state')?.textContent).toContain('Could not load data');
		expect(container.querySelector('table.table')).toBeNull();
	});

	it('AC3 Escape, the backdrop and the X each close the bulk dialog without assigning', async () => {
		const { container } = await render(Page);
		const first = await until(
			() => container.querySelector<HTMLInputElement>('tbody input[type="checkbox"]:not([disabled])'),
			'an open alert to select'
		);
		first.click();
		await tick();

		await openBulkDialog(container);
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await until(() => !dialog(), 'Escape to close the dialog');

		await openBulkDialog(container);
		(document.querySelector<HTMLElement>('.modal-backdrop'))!.click();
		await until(() => !dialog(), 'the backdrop to close the dialog');

		const modal = await openBulkDialog(container);
		modal.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click();
		await until(() => !dialog(), 'the X to close the dialog');

		expect(container.querySelector('.bulkbar')?.textContent).toContain('1 selected');
	});

	it('AC3 select-all is disabled when no alert on the page is open', async () => {
		page.url = new URL('http://localhost/alerts?status=closed_fp');
		const { container } = await render(Page);
		await until(() => rows(container).length > 0, 'a page of closed alerts');
		expect(container.querySelectorAll('tbody input[type="checkbox"]:not([disabled])')).toHaveLength(0);
		const all = container.querySelector<HTMLInputElement>('input[aria-label="Select all open alerts"]')!;
		expect(all.disabled).toBe(true);
	});

	it('AC3 a selected row is marked, and unmarked when it is cleared', async () => {
		const { container } = await render(Page);
		const box = await until(
			() => container.querySelector<HTMLInputElement>('tbody input[type="checkbox"]:not([disabled])'),
			'an open alert to select'
		);
		const row = box.closest('tr')!;
		expect(row.classList.contains('is-selected')).toBe(false);
		box.click();
		await tick();
		expect(row.classList.contains('is-selected')).toBe(true);
		box.click();
		await tick();
		expect(row.classList.contains('is-selected')).toBe(false);
	});
});
