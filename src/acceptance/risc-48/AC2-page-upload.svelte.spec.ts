// RISC-48 AC2, an upload from the page: in the old page (risc-lab cba2465, features/cases/case-detail.component.ts
// onFiles) each file under the limit is sent as `uploadDocument(caseId, { name: f.name, size: f.size })`, and
// case.service.ts posts that object to /api/cases/<id>/documents; the person kept "an upload sends name and size only".
// Added after Verify of 2026-12-21, which found that sending size 0 from the page left every test passing (users
// would see "0 B" against each new file).
// In Chromium, over the in-browser mock back end; the file is put in the Evidence tab's file input.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { api, mockDb } from '../../lib/core/http/api';
import type { CaseDetail } from '../../lib/core/models';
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

async function evidenceTab() {
	page.params = { id: CASE };
	const r = await render(Page);
	const c = r.container;
	await until(() => !!c.querySelector('.kv-grid'), `the overview of ${CASE}`);
	const tab = Array.from(c.querySelectorAll<HTMLButtonElement>('app-tabs button')).find((b) => text(b).startsWith('Evidence'));
	if (!tab) throw new Error('no Evidence tab');
	tab.click();
	await until(() => !!c.querySelector('label.dropzone input[type=file]'), 'the evidence file input');
	return c;
}

/** Puts files of the given sizes in the file input and fires its change event, as a person choosing them does. */
async function choose(c: HTMLElement, files: { name: string; size: number }[]): Promise<void> {
	const input = c.querySelector<HTMLInputElement>('label.dropzone input[type=file]')!;
	const dt = new DataTransfer();
	for (const f of files) dt.items.add(new File([new Uint8Array(f.size)], f.name, { type: 'application/pdf' }));
	input.files = dt.files;
	input.dispatchEvent(new Event('change', { bubbles: true }));
	await tick();
}

/** The posts to the case's documents, as [path, body] pairs. */
const uploads = (post: { mock: { calls: unknown[][] } }) =>
	post.mock.calls.filter((a) => a[0] === `/api/cases/${CASE}/documents`).map((a) => [a[0], a[1]]);

describe('AC2 an upload from the page sends the file name and its real size', () => {
	it('AC2 choosing a file posts { name, size } with the file real size, and the Evidence list shows that size', async () => {
		const c = await evidenceTab();
		const post = vi.spyOn(api, 'post');
		const success = vi.spyOn(toast, 'success');
		const file = { name: 'bank-statement.pdf', size: 777 * 1024 };
		await choose(c, [file]);
		await until(() => success.mock.calls.length > 0, 'the toast');
		expect(uploads(post)).toStrictEqual([[`/api/cases/${CASE}/documents`, { name: file.name, size: file.size }]]);
		expect(success).toHaveBeenCalledWith('Evidence uploaded', file.name);
		const stored = (await api.get<CaseDetail>(`/api/cases/${CASE}`)).documents.find((d) => d.name === file.name);
		expect(stored?.size).toBe(file.size);
		const row = Array.from(c.querySelectorAll('ul.files li')).find((li) => text(li.querySelector('strong')) === file.name);
		expect(text(row ?? null)).toContain('777.0 KB');
		expect(text(row ?? null)).not.toContain('0 B ·');
	});

	it('AC2 two files chosen together post one request each, each with its own name and size', async () => {
		const c = await evidenceTab();
		const post = vi.spyOn(api, 'post');
		const success = vi.spyOn(toast, 'success');
		const files = [
			{ name: 'id-scan.png', size: 1 },
			{ name: 'ledger.xlsx', size: 3 * 1024 * 1024 + 17 }
		];
		await choose(c, files);
		await until(() => success.mock.calls.length >= 2, 'both toasts');
		expect(uploads(post)).toStrictEqual(files.map((f) => [`/api/cases/${CASE}/documents`, { name: f.name, size: f.size }]));
	});
});
