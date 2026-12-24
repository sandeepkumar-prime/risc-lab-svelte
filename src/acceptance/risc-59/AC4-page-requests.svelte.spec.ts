// RISC-59 AC4, in Chromium: the SAR editor page sends the old component's requests (risc-lab cba2465,
// features/sar/sar-editor.component.ts, with SarService.get/save/action in core/services/compliance.service.ts):
// - one load per SAR id; a newer id's load makes an older answer ignored (the old switchMap); a failed load shows
//   "Could not load SAR";
// - Save draft only when the form changed (disabled otherwise), one PUT with the old persist record; a failed save
//   re-enables the buttons and keeps the edits;
// - Submit touches every field; an incomplete form toasts "SAR is incomplete" and sends nothing; a complete one saves
//   first only when changed, then submits, then shows the answer;
// - Approve, Return to preparer and File ask the old confirm questions word for word and send their action only when
//   confirmed, with the comment; Return's question requires a reason; Approve is disabled for the preparer;
// - a read-only SAR has every field disabled and no Save or Submit;
// - leaving with unsaved edits asks first (RISC-11's confirmLeave), and not when nothing changed or after a save.
// sars.get/save/action are stand-ins the test settles by hand (harness.svelte.ts); confirm is the app's own service,
// answered with confirm.resolve; auth.hasRole and auth.user are spied. The page is found by path, so the placeholder
// fails test by test.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { type Component } from 'svelte';
import type { Role, Sar } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { navigateAway, page, reset, settle, stub, type, until } from './harness.svelte';
import { sar } from './modules';

vi.mock('$app/navigation', async () => (await import('./harness.svelte')).services.navigation);
vi.mock('$app/state', async () => (await import('./harness.svelte')).services.state);
vi.mock('../../lib/core/services/sars', async () => ({ sars: (await import('./harness.svelte')).services.sars }));

const PAGE_PATH = '/src/routes/(app)/sar/[id]/+page.svelte';
const pages = import.meta.glob('/src/routes/**/sar/*/+page.svelte');

async function editorPage(): Promise<Component> {
	const importer = pages[PAGE_PATH];
	if (!importer) throw new Error(`${PAGE_PATH} is missing`);
	return ((await importer()) as { default: Component }).default;
}

function signIn(role: Role, name: string): void {
	vi.spyOn(auth, 'hasRole').mockImplementation((...roles: Role[]) => roles.includes(role));
	vi.spyOn(auth, 'user', 'get').mockReturnValue({ id: 'U1', name, email: 'u@example.test', role } as never);
}

// The h1's own title text: the status badge is drawn inside the h1 after it, as the old page-header's [header-badge].
const heading = (c: HTMLElement) => c.querySelector('h1')?.firstChild?.textContent?.trim() ?? '';
const buttons = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('button')];
const button = (c: HTMLElement, label: string) => buttons(c).find((b) => b.textContent?.trim() === label);
const mustButton = (c: HTMLElement, label: string) => {
	const b = button(c, label);
	if (!b) throw new Error(`no button "${label}"`);
	return b;
};
const field = <T extends HTMLElement>(c: HTMLElement, label: string, tag = 'input') => {
	const l = [...c.querySelectorAll('label.field')].find((x) => x.querySelector('.field__label')?.textContent?.trim() === label);
	const el = l?.querySelector<T>(tag);
	if (!el) throw new Error(`no field "${label}"`);
	return el;
};
const narrative = (c: HTMLElement) => c.querySelector<HTMLTextAreaElement>('textarea.narrative')!;
const errorTexts = (c: HTMLElement) => [...c.querySelectorAll('.field__error')].map((e) => e.textContent?.trim());

/** The page on /sar/<id> with that SAR loaded. */
async function shown(s: Sar = sar()): Promise<HTMLElement> {
	reset(s.id);
	const Page = await editorPage();
	const c = (await render(Page)).container;
	await until(() => stub.gets.length === 1, 'the load request');
	stub.gets[0]!.resolve(s);
	await until(() => heading(c).startsWith(`${s.id} · `), 'the editor heading (RISC-59 is not built yet)');
	await settle();
	return c;
}

beforeEach(() => {
	reset();
	signIn('investigator', 'Ivan Investigator');
});
afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

describe('AC4 one load per SAR id', () => {
	it('AC4 opening the page sends one get for its id and shows the SAR', async () => {
		const c = await shown();
		expect(stub.gets.map((g) => g.query)).toEqual(['SAR-00501']);
		expect(stub.log).toEqual(['get']);
		expect(heading(c)).toBe('SAR-00501 · James Rossi');
	});

	it("AC4 a new id loads again, and the older id's late answer is ignored", async () => {
		reset('SAR-00501');
		const c = (await render(await editorPage())).container;
		await until(() => stub.gets.length === 1, 'the first load');
		page.params = { id: 'SAR-00502' };
		await until(() => stub.gets.length === 2, 'the second load (RISC-59 is not built yet)');
		expect(stub.gets.map((g) => g.query)).toEqual(['SAR-00501', 'SAR-00502']);
		stub.gets[1]!.resolve(sar({ id: 'SAR-00502', customerName: 'Acme Ltd' }));
		await until(() => heading(c) === 'SAR-00502 · Acme Ltd', 'the second SAR');
		stub.gets[0]!.resolve(sar({ id: 'SAR-00501' }));
		await settle();
		expect(heading(c)).toBe('SAR-00502 · Acme Ltd');
	});

	it("AC4 the older id's late failure is ignored too: no error state over the newer SAR", async () => {
		reset('SAR-00501');
		const c = (await render(await editorPage())).container;
		await until(() => stub.gets.length === 1, 'the first load');
		page.params = { id: 'SAR-00502' };
		await until(() => stub.gets.length === 2, 'the second load');
		stub.gets[1]!.resolve(sar({ id: 'SAR-00502', customerName: 'Acme Ltd' }));
		await until(() => heading(c) === 'SAR-00502 · Acme Ltd', 'the second SAR');
		stub.gets[0]!.reject(Object.assign(new Error('Server error'), { status: 500 }));
		await settle();
		expect(c.textContent).not.toContain('Could not load SAR');
		expect(heading(c)).toBe('SAR-00502 · Acme Ltd');
	});

	it('AC4 a new id starts afresh: the skeleton until its answer, then a clean, untouched form (the old load and form.reset)', async () => {
		const c = await shown(sar({ narrative: 'too short' }));
		mustButton(c, 'Submit for review').click();
		await settle();
		type(field<HTMLInputElement>(c, 'Total suspicious amount (USD) *'), '5');
		await settle();
		expect(errorTexts(c)).toEqual(['The narrative must be at least 200 characters.']);
		expect(mustButton(c, 'Save draft').disabled).toBe(false);
		page.params = { id: 'SAR-00502' };
		await until(() => stub.gets.length === 2, 'the second load');
		await settle();
		expect(c.querySelector('h1')).toBeNull();
		expect(c.querySelector('.skeleton, [class*="skeleton"]')).not.toBeNull();
		stub.gets[1]!.resolve(sar({ id: 'SAR-00502', customerName: 'Acme Ltd', narrative: 'also short' }));
		await until(() => heading(c) === 'SAR-00502 · Acme Ltd', 'the second SAR');
		await settle();
		expect(errorTexts(c)).toEqual([]);
		expect(mustButton(c, 'Save draft').disabled).toBe(true);
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC4 a failed load shows "Could not load SAR" and nothing else is sent', async () => {
		const c = (await render(await editorPage())).container;
		await until(() => stub.gets.length === 1, 'the load');
		stub.gets[0]!.reject(Object.assign(new Error('SAR SAR-00501 not found'), { status: 404 }));
		await until(() => (c.textContent ?? '').includes('Could not load SAR'), 'the error state (RISC-59 is not built yet)');
		expect(stub.log).toEqual(['get']);
	});

	it('AC4 the error state is titled "Could not load SAR" and shows the reason', async () => {
		const c = (await render(await editorPage())).container;
		await until(() => stub.gets.length === 1, 'the load');
		stub.gets[0]!.reject(Object.assign(new Error('SAR SAR-00999 not found'), { status: 404 }));
		await until(() => c.querySelector('h3') !== null, 'the error state');
		expect(c.querySelector('h3')!.textContent?.trim()).toBe('Could not load SAR');
		expect(c.textContent).toContain('SAR SAR-00999 not found');
		expect(c.querySelector('h1')).toBeNull();
	});
});

describe('AC4 Save draft only when the form changed', () => {
	it('AC4 an untouched draft has Save disabled; an edit enables it and Save sends one PUT with the old record', async () => {
		const success = vi.spyOn(toast, 'success');
		const c = await shown();
		expect(mustButton(c, 'Save draft').disabled).toBe(true);
		type(narrative(c), 'M'.repeat(210));
		await settle();
		expect(mustButton(c, 'Save draft').disabled).toBe(false);
		mustButton(c, 'Save draft').click();
		await until(() => stub.saves.length === 1, 'the save');
		expect(stub.saves[0]!.query).toEqual({
			...sar(),
			activityStart: '2026-09-01T00:00:00.000Z',
			activityEnd: '2026-10-15T00:00:00.000Z',
			subjects: [{ name: 'James Rossi', role: 'Primary subject', idNumber: 'P-123' }],
			narrative: 'M'.repeat(210)
		});
		expect(mustButton(c, 'Save draft').disabled).toBe(true);
		expect(mustButton(c, 'Submit for review').disabled).toBe(true);
		stub.saves[0]!.resolve(sar({ narrative: 'M'.repeat(210) }));
		await settle();
		expect(success).toHaveBeenCalledWith('Draft saved', 'SAR-00501');
		expect(mustButton(c, 'Save draft').disabled).toBe(true);
		expect(mustButton(c, 'Submit for review').disabled).toBe(false);
		expect(stub.log).toEqual(['get', 'save']);
	});

	it('AC4 a failed save re-enables the buttons and keeps the edits', async () => {
		const success = vi.spyOn(toast, 'success');
		const c = await shown();
		type(field<HTMLInputElement>(c, 'Total suspicious amount (USD) *'), '777');
		await settle();
		mustButton(c, 'Save draft').click();
		await until(() => stub.saves.length === 1, 'the save');
		expect(stub.saves[0]!.query.amount).toBe(777);
		stub.saves[0]!.reject(Object.assign(new Error('Server error'), { status: 500 }));
		await settle();
		expect(success).not.toHaveBeenCalled();
		expect(mustButton(c, 'Save draft').disabled).toBe(false);
		expect(mustButton(c, 'Submit for review').disabled).toBe(false);
		expect(field<HTMLInputElement>(c, 'Total suspicious amount (USD) *').value).toBe('777');
	});
});

describe('AC4 a subject name is checked once it is left', () => {
	// The old template shows "Name is required." under a subject's name once that control is touched (blurred) and
	// empty, before any submit (risc-lab cba2465, sar-editor.component.html line 78). After the blind review (finding 2).
	it('AC4 blurring an empty subject Name shows "Name is required.", and nothing shows before the blur', async () => {
		const c = await shown(sar({ subjects: [{ name: '', role: 'Primary subject', idNumber: 'P-123' }] }));
		const name = field<HTMLInputElement>(c, 'Name *');
		expect(name.value).toBe('');
		expect(errorTexts(c)).toEqual([]);
		name.focus();
		await settle();
		expect(errorTexts(c)).toEqual([]);
		name.blur();
		await settle();
		expect(errorTexts(c)).toEqual(['Name is required.']);
		expect(stub.log).toEqual(['get']);
	});
});

describe('AC4 Submit', () => {
	it('AC4 an incomplete form is refused before any request, with the toast and every message shown', async () => {
		const error = vi.spyOn(toast, 'error');
		const c = await shown(sar({ narrative: 'too short', typologies: [] }));
		expect(errorTexts(c)).toEqual([]);
		mustButton(c, 'Submit for review').click();
		await settle();
		expect(error).toHaveBeenCalledWith('SAR is incomplete', 'Complete every item in the filing checklist before submitting.');
		expect(stub.log).toEqual(['get']);
		expect(errorTexts(c)).toEqual(['Select at least one typology.', 'The narrative must be at least 200 characters.']);
	});

	it('AC4 a complete, unchanged form submits without a save, then shows the answer', async () => {
		const success = vi.spyOn(toast, 'success');
		const c = await shown();
		mustButton(c, 'Submit for review').click();
		await until(() => stub.actions.length === 1, 'the submit');
		expect(stub.log).toEqual(['get', 'action:submit']);
		expect(stub.actions[0]!.query).toMatchObject({ id: 'SAR-00501', action: 'submit', comment: undefined });
		stub.actions[0]!.resolve(sar({ status: 'in_review' }));
		await settle();
		expect(success).toHaveBeenCalledWith('Submitted for review', 'A compliance officer must approve it before filing.');
		expect(button(c, 'Submit for review')).toBeUndefined();
		expect(narrative(c).disabled).toBe(true);
	});

	it('AC4 a changed form is saved first, and submitted only after the save answers', async () => {
		const c = await shown();
		type(narrative(c), 'S'.repeat(205));
		await settle();
		mustButton(c, 'Submit for review').click();
		await until(() => stub.saves.length === 1, 'the save');
		await settle();
		expect(stub.actions).toEqual([]);
		stub.saves[0]!.resolve(sar({ narrative: 'S'.repeat(205) }));
		await until(() => stub.actions.length === 1, 'the submit after the save');
		expect(stub.log).toEqual(['get', 'save', 'action:submit']);
	});

	it('AC4 a failed save sends no submit', async () => {
		const c = await shown();
		type(narrative(c), 'S'.repeat(205));
		await settle();
		mustButton(c, 'Submit for review').click();
		await until(() => stub.saves.length === 1, 'the save');
		stub.saves[0]!.reject(Object.assign(new Error('Server error'), { status: 500 }));
		await settle();
		expect(stub.log).toEqual(['get', 'save']);
	});
});

describe('AC4 the reviewer actions ask first', () => {
	beforeEach(() => signIn('compliance_officer', 'Olivia Officer'));

	it('AC4 Approve: the old question; cancelled sends nothing; confirmed sends approve with the comment and toasts', async () => {
		const success = vi.spyOn(toast, 'success');
		const c = await shown(sar({ status: 'in_review' }));
		mustButton(c, 'Approve').click();
		await until(() => confirm.pending !== null, 'the question');
		expect(confirm.pending!.options).toEqual({
			title: 'Approve SAR-00501?',
			message: 'You confirm the narrative and supporting evidence meet the filing standard.',
			confirmLabel: 'Approve',
			commentLabel: 'Reviewer comment (optional)'
		});
		confirm.resolve(false);
		await settle();
		expect(stub.log).toEqual(['get']);
		mustButton(c, 'Approve').click();
		await until(() => confirm.pending !== null, 'the question again');
		confirm.resolve(true, 'Looks right');
		await until(() => stub.actions.length === 1, 'the approve');
		expect(stub.actions[0]!.query).toMatchObject({ id: 'SAR-00501', action: 'approve', comment: 'Looks right' });
		stub.actions[0]!.resolve(sar({ status: 'approved', reviewer: 'Olivia Officer' }));
		await settle();
		expect(success).toHaveBeenCalledWith('SAR approved', 'SAR-00501 is ready to file.');
		expect(button(c, 'File with regulator')).toBeDefined();
	});

	it('AC4 an approved SAR offers the reviewer Return to preparer and File, not Approve (template lines 8-12)', async () => {
		const c = await shown(sar({ status: 'approved' }));
		expect(['Return to preparer', 'Approve', 'File with regulator'].filter((l) => button(c, l))).toEqual(['Return to preparer', 'File with regulator']);
	});

	it('AC4 Approve is disabled, with the four-eyes title, for the officer who prepared the SAR', async () => {
		const c = await shown(sar({ status: 'in_review', preparedBy: 'Olivia Officer' }));
		const approve = mustButton(c, 'Approve');
		expect(approve.disabled).toBe(true);
		expect(approve.title).toBe('Four-eyes principle: you prepared this SAR');
		expect(c.textContent).toContain('You prepared this SAR, so a different compliance officer must approve it.');
	});

	it('AC4 Return to preparer: the old question, a reason required; confirmed sends reject with it and toasts', async () => {
		const info = vi.spyOn(toast, 'info');
		const c = await shown(sar({ status: 'in_review' }));
		mustButton(c, 'Return to preparer').click();
		await until(() => confirm.pending !== null, 'the question');
		expect(confirm.pending!.options).toEqual({
			title: 'Return to preparer',
			message: 'Ivan Investigator will be asked to revise the SAR.',
			confirmLabel: 'Return SAR',
			danger: true,
			commentLabel: 'What needs to change?',
			commentRequired: true
		});
		confirm.resolve(true, 'Add the dates');
		await until(() => stub.actions.length === 1, 'the reject');
		expect(stub.actions[0]!.query).toMatchObject({ id: 'SAR-00501', action: 'reject', comment: 'Add the dates' });
		stub.actions[0]!.resolve(sar({ status: 'rejected', reviewer: 'Olivia Officer', reviewComment: 'Add the dates' }));
		await settle();
		expect(info).toHaveBeenCalledWith('SAR returned', 'SAR-00501 sent back to Ivan Investigator.');
	});

	it('AC4 File with regulator: the old question; cancelled sends nothing; confirmed sends file and toasts the reference', async () => {
		const success = vi.spyOn(toast, 'success');
		const c = await shown(sar({ status: 'approved' }));
		mustButton(c, 'File with regulator').click();
		await until(() => confirm.pending !== null, 'the question');
		expect(confirm.pending!.options).toEqual({
			title: 'File with NCA (UK)?',
			message: 'The report will be transmitted to the regulator (simulated) and can no longer be edited.',
			confirmLabel: 'File SAR'
		});
		confirm.resolve(false);
		await settle();
		expect(stub.log).toEqual(['get']);
		mustButton(c, 'File with regulator').click();
		await until(() => confirm.pending !== null, 'the question again');
		confirm.resolve(true, '');
		await until(() => stub.actions.length === 1, 'the file');
		expect(stub.actions[0]!.query).toMatchObject({ id: 'SAR-00501', action: 'file', comment: '' });
		stub.actions[0]!.resolve(sar({ status: 'filed', referenceNo: 'NCA-2026-001', filedAt: '2026-12-01T10:00:00.000Z' }));
		await settle();
		expect(success).toHaveBeenCalledWith('SAR filed', 'Regulator reference NCA-2026-001');
	});
});

describe('AC4 a read-only SAR', () => {
	it('AC4 an investigator on a SAR in review: every field disabled, no Save, Submit or reviewer buttons', async () => {
		const c = await shown(sar({ status: 'in_review' }));
		const controls = [...c.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('form input, form select, form textarea')];
		expect(controls.length).toBeGreaterThanOrEqual(8);
		for (const el of controls) expect(el.disabled, el.outerHTML.slice(0, 80)).toBe(true);
		for (const b of c.querySelectorAll<HTMLButtonElement>('.chip-toggle')) expect(b.disabled).toBe(true);
		for (const label of ['Save draft', 'Submit for review', 'Approve', 'Return to preparer', 'File with regulator', 'Add subject']) expect(button(c, label), label).toBeUndefined();
		expect(c.textContent).toContain('Awaiting compliance officer review. The SAR is read-only until it is returned or approved.');
	});
});

describe('AC4 leaving with unsaved edits asks first', () => {
	it('AC4 an unchanged SAR lets the person leave', async () => {
		await shown();
		expect(stub.navigation.length).toBeGreaterThan(0);
		expect(navigateAway().cancelled).toBe(false);
	});

	it('AC4 an edit holds the navigation and asks; after a save it does not', async () => {
		const c = await shown();
		type(narrative(c), 'L'.repeat(220));
		await settle();
		expect(navigateAway().cancelled).toBe(true);
		await until(() => confirm.pending !== null, 'the discard question');
		confirm.resolve(false);
		await settle();
		mustButton(c, 'Save draft').click();
		await until(() => stub.saves.length === 1, 'the save');
		stub.saves[0]!.resolve(sar({ narrative: 'L'.repeat(220) }));
		await settle();
		expect(navigateAway().cancelled).toBe(false);
	});
});
