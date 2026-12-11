// RISC-11 AC4, added in Build after the blind review: the pending-changes guard wired to SvelteKit's
// navigation (confirm-leave.ts). A page with unsaved edits holds any in-app navigation away from it,
// asks "Discard unsaved changes?", and goes on to the same place only if the user discards; a
// back/forward navigation is resumed by its history delta. Closing or reloading the tab is not asked
// about, as in the reference. The existing AC4 tests are unchanged; this file adds to them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beforeNavigate, goto } from '$app/navigation';
import { confirm } from '../../lib/core/services/confirm.svelte';

const nav = vi.hoisted(() => ({ callbacks: [] as ((n: unknown) => void)[] }));

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn((cb: (n: unknown) => void) => {
		nav.callbacks.push(cb);
	})
}));

interface ConfirmLeaveModule {
	confirmLeave(hasUnsavedChanges: () => boolean): void;
}

const guards = import.meta.glob('/src/lib/core/guards/confirm-leave.ts');
async function loadConfirmLeave(): Promise<ConfirmLeaveModule> {
	const importer = guards['/src/lib/core/guards/confirm-leave.ts'];
	if (!importer) throw new Error('/src/lib/core/guards/confirm-leave.ts is missing');
	return (await importer()) as ConfirmLeaveModule;
}

type NavType = 'link' | 'goto' | 'popstate' | 'leave' | 'form';

function navigation(type: NavType, to: string | null, delta?: number) {
	return {
		type,
		to: to === null ? null : { url: new URL(to, location.origin) },
		delta,
		cancel: vi.fn()
	};
}

/** Registers the guard and returns the beforeNavigate callback it gave SvelteKit. */
async function register(dirty: () => boolean) {
	const { confirmLeave } = await loadConfirmLeave();
	nav.callbacks.length = 0;
	confirmLeave(dirty);
	expect(beforeNavigate).toHaveBeenCalled();
	expect(nav.callbacks).toHaveLength(1);
	return nav.callbacks[0];
}

describe('AC4 leaving a page with unsaved edits, through navigation', () => {
	let historyGo: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		confirm.resolve(false);
		vi.mocked(goto).mockClear();
		vi.mocked(beforeNavigate).mockClear();
		historyGo = vi.spyOn(history, 'go').mockImplementation(() => {});
	});

	afterEach(() => {
		confirm.resolve(false);
		historyGo.mockRestore();
	});

	it('AC4 a link away with unsaved edits is held and "Discard unsaved changes?" is asked', async () => {
		const onNavigate = await register(() => true);
		const n = navigation('link', '/cases');
		onNavigate(n);
		expect(n.cancel).toHaveBeenCalledOnce();
		await expect.poll(() => confirm.pending).not.toBeNull();
		expect(confirm.pending?.options.title).toBe('Discard unsaved changes?');
		confirm.resolve(false);
		await Promise.resolve();
		await Promise.resolve();
		expect(goto).not.toHaveBeenCalled();
		expect(historyGo).not.toHaveBeenCalled();
	});

	it('AC4 discarding goes on to the same address, and that navigation is not asked about again', async () => {
		const onNavigate = await register(() => true);
		const n = navigation('link', '/cases?status=escalated');
		onNavigate(n);
		await expect.poll(() => confirm.pending).not.toBeNull();
		confirm.resolve(true);
		await expect.poll(() => vi.mocked(goto).mock.calls.length).toBe(1);
		const target = vi.mocked(goto).mock.calls[0][0] as URL;
		expect(String(target)).toBe(new URL('/cases?status=escalated', location.origin).href);

		const again = navigation('goto', '/cases?status=escalated');
		onNavigate(again);
		expect(again.cancel).not.toHaveBeenCalled();
		expect(confirm.pending).toBeNull();
	});

	it('AC4 a back or forward navigation is resumed by its history delta when the user discards', async () => {
		const onNavigate = await register(() => true);
		const n = navigation('popstate', '/alerts', -1);
		onNavigate(n);
		expect(n.cancel).toHaveBeenCalledOnce();
		await expect.poll(() => confirm.pending).not.toBeNull();
		confirm.resolve(true);
		await expect.poll(() => historyGo.mock.calls.length).toBe(1);
		expect(historyGo).toHaveBeenCalledWith(-1);
		expect(goto).not.toHaveBeenCalled();
	});

	it('AC4 with nothing unsaved the navigation goes ahead and nothing is asked', async () => {
		const onNavigate = await register(() => false);
		const n = navigation('link', '/cases');
		onNavigate(n);
		expect(n.cancel).not.toHaveBeenCalled();
		expect(confirm.pending).toBeNull();
	});

	it('AC4 closing or reloading the tab, or a navigation with no target, is not asked about', async () => {
		const onNavigate = await register(() => true);
		const leave = navigation('leave', '/cases');
		onNavigate(leave);
		const external = navigation('link', null);
		onNavigate(external);
		expect(leave.cancel).not.toHaveBeenCalled();
		expect(external.cancel).not.toHaveBeenCalled();
		expect(confirm.pending).toBeNull();
	});

	it('AC4 the unsaved state is read when the user navigates, not when the page starts', async () => {
		let dirty = false;
		const onNavigate = await register(() => dirty);
		dirty = true;
		const n = navigation('link', '/cases');
		onNavigate(n);
		expect(n.cancel).toHaveBeenCalledOnce();
		await expect.poll(() => confirm.pending).not.toBeNull();
	});
});
