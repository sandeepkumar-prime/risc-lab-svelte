// RISC-12 AC4: the toast list and confirm dialog are mounted once in the root layout and keep the
// reference's markup, classes, roles, labels and default texts ("Cancel", "Confirm"), the icon per
// toast kind, the required comment (confirm disabled while blank, trimmed, box focused) and backdrop
// cancel, with the same transition timings (duration and curve; Plan, finding 1).
// Reference: risc-lab cba2465 src/app/shared/components/overlay.components.ts and shared/animations.ts.
// The port's files are found by path, so each test fails on its own while a file is missing.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, type Component } from 'svelte';
import { Icon } from '#lib';
import * as lib from '#lib';
import Layout from '../../routes/+layout.svelte';

type Toasts = {
	toasts: { id: number }[];
	success(t: string, m?: string): void;
	error(t: string, m?: string): void;
	info(t: string, m?: string): void;
	show(k: string, t: string, m?: string, ms?: number): void;
	dismiss(id: number): void;
};
type Confirms = {
	pending: unknown;
	ask(o: Record<string, unknown>): Promise<{ confirmed: boolean; comment: string }>;
	resolve(c: boolean, comment?: string): void;
};
type TransitionConfig = { delay?: number; duration?: number; easing?: (t: number) => number; css?: (t: number, u: number) => string };
type TransitionFn = (node: Element, params?: unknown) => TransitionConfig;

const files = import.meta.glob(['/src/lib/core/services/*.ts', '/src/lib/shared/**/*.{ts,svelte}']);

async function load<T>(path: string): Promise<T> {
	const importer = files[path];
	if (!importer) throw new Error(`RISC-12: ${path} does not exist yet`);
	return (await importer()) as T;
}
const services = async () => ({
	toast: (await load<{ toast: Toasts }>('/src/lib/core/services/toast.svelte.ts')).toast,
	confirm: (await load<{ confirm: Confirms }>('/src/lib/core/services/confirm.svelte.ts')).confirm
});
const component = async (name: string) => (await load<{ default: Component }>(`/src/lib/shared/components/${name}.svelte`)).default;

const tick = () => new Promise((r) => setTimeout(r, 0));
const until = async (ok: () => boolean, ms = 2000) => {
	const end = Date.now() + ms;
	while (!ok() && Date.now() < end) await new Promise((r) => setTimeout(r, 10));
	return ok();
};

async function iconPath(name: string): Promise<string | null | undefined> {
	const { container, unmount } = await render(Icon, { name });
	const d = container.querySelector('path')?.getAttribute('d');
	await unmount();
	return d;
}

/** Reference cubic-bezier, as CSS defines it, solved by bisection. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
	const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
	return (x: number) => {
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 60; i++) {
			const mid = (lo + hi) / 2;
			if (at(x1, x2, mid) < x) lo = mid;
			else hi = mid;
		}
		return at(y1, y2, (lo + hi) / 2);
	};
}
const EASE_OUT = cubicBezier(0, 0, 0.58, 1);
const EASE_IN = cubicBezier(0.42, 0, 1, 1);
const SLIDE = cubicBezier(0.2, 0.8, 0.2, 1);

const opacity = (css: string) => Number(/opacity:\s*([\d.]+)/.exec(css)?.[1]);
const shift = (css: string) => Number(/translateX\(\s*(-?[\d.]+)px\s*\)/.exec(css)?.[1] ?? 0);

/** An element's classes, sorted, without Svelte's own scoping classes (svelte-xxxx). */
function classes(el: Element | null | undefined): string[] {
	return [...(el?.classList ?? [])].filter((c) => !c.startsWith('svelte-')).sort();
}

function durations(el: Element | null | undefined): number[] {
	return (el?.getAnimations() ?? []).map((a) => Number(a.effect?.getTiming().duration));
}

/** Whether the element runs an animation of this many ms within the next second (Svelte may start
 * with a zero-length animation for the delay before the real one). */
async function plays(el: Element | null | undefined, ms: number): Promise<number[] | true> {
	const seen = new Set<number>();
	const end = Date.now() + 1000;
	while (Date.now() < end) {
		for (const d of durations(el)) seen.add(d);
		if (seen.has(ms)) return true;
		await new Promise((r) => setTimeout(r, 2));
	}
	return [...seen];
}

afterEach(async () => {
	try {
		const { toast, confirm } = await services();
		for (const t of [...toast.toasts]) toast.dismiss(t.id);
		if (confirm.pending) confirm.resolve(false);
	} catch {
		// a service not built yet: nothing to reset
	}
});

describe('RISC-12 toast list', () => {
	it('AC4 the list is a polite live region, empty to start', async () => {
		const { container } = await render(await component('ToastContainer'));
		const list = container.querySelector('div.toasts');
		expect(list?.getAttribute('aria-live')).toBe('polite');
		expect(list?.children).toHaveLength(0);
	});

	it('AC4 each toast keeps the old markup: kind class, icon by kind at 18, title, message, dismiss button', async () => {
		const { toast } = await services();
		const { container } = await render(await component('ToastContainer'));
		const icons: Record<string, string> = { success: 'check', error: 'alert', info: 'info', warning: 'alert' };
		toast.success('Saved', 'All good');
		toast.error('Action failed');
		toast.info('Note', '');
		toast.show('warning', 'Careful', 'Line');
		await tick();
		const items = [...container.querySelectorAll('div.toasts > div.toast')];
		expect(items.map((e) => classes(e))).toEqual([
			['toast', 'toast--success'],
			['toast', 'toast--error'],
			['toast', 'toast--info'],
			['toast', 'toast--warning']
		]);
		const kinds = ['success', 'error', 'info', 'warning'];
		for (const [i, el] of items.entries()) {
			const kind = kinds[i]!;
			const [first, body, button] = [...el.children];
			expect(first?.tagName.toLowerCase(), kind).toBe('app-icon');
			expect(first?.querySelector('svg')?.getAttribute('width'), kind).toBe('18');
			expect(first?.querySelector('path')?.getAttribute('d'), kind).toBe(await iconPath(icons[kind]!));
			expect(classes(body), kind).toEqual(['toast__body']);
			expect(button?.tagName.toLowerCase(), kind).toBe('button');
			expect(classes(button), kind).toEqual(['btn', 'btn--ghost', 'btn--icon', 'btn--sm']);
			expect(button?.getAttribute('aria-label'), kind).toBe('Dismiss');
			expect(button?.querySelector('svg')?.getAttribute('width'), kind).toBe('14');
			expect(button?.querySelector('path')?.getAttribute('d'), kind).toBe(await iconPath('x'));
		}
		const bodies = items.map((e) => e.querySelector('.toast__body'));
		expect(bodies.map((b) => b?.querySelector('strong')?.textContent?.trim())).toEqual(['Saved', 'Action failed', 'Note', 'Careful']);
		expect(bodies.map((b) => b?.querySelector('p')?.textContent?.trim() ?? null)).toEqual(['All good', null, null, 'Line']);
	});

	it('AC4 the dismiss button removes its toast; the newest five are shown', async () => {
		const { toast } = await services();
		const { container } = await render(await component('ToastContainer'));
		for (let i = 1; i <= 6; i++) toast.success(`T${i}`);
		await tick();
		const titles = () => [...container.querySelectorAll('div.toast:not([inert]) strong')].map((s) => s.textContent?.trim());
		expect(titles()).toEqual(['T2', 'T3', 'T4', 'T5', 'T6']);
		const second = container.querySelectorAll<HTMLButtonElement>('div.toast button[aria-label="Dismiss"]')[1]!;
		second.click();
		expect(toast.toasts.map((t) => (t as unknown as { title: string }).title)).toEqual(['T2', 'T4', 'T5', 'T6']);
		expect(await until(() => container.querySelectorAll('div.toast').length === 4)).toBe(true);
	});

	it('AC4 a toast slides in over 200 ms and out over 150 ms', async () => {
		const { toast } = await services();
		const { container } = await render(await component('ToastContainer'));
		toast.success('Moving');
		await tick();
		const el = container.querySelector('div.toast');
		expect(await plays(el, 200)).toBe(true);
		toast.dismiss(toast.toasts[0]!.id);
		expect(await plays(el, 150)).toBe(true);
	});
});

describe('RISC-12 confirm dialog', () => {
	const backdrop = (c: Element) => c.querySelector<HTMLElement>('div.modal-backdrop');

	it('AC4 nothing is shown while no question is open', async () => {
		const { container } = await render(await component('ConfirmDialog'));
		expect(backdrop(container)).toBeNull();
	});

	it('AC4 the dialog keeps the old markup, roles, title, message and default button texts', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		void confirm.ask({ title: 'Reset demo data', message: 'All changes are lost.' });
		await tick();
		const modal = backdrop(container)?.querySelector(':scope > div.modal');
		expect(classes(modal)).toEqual(['modal', 'modal--sm']);
		expect(modal?.getAttribute('role')).toBe('alertdialog');
		expect(modal?.getAttribute('aria-modal')).toBe('true');
		expect(modal?.getAttribute('aria-label')).toBe('Reset demo data');
		expect(modal?.querySelector(':scope > header.modal__header > h2')?.textContent?.trim()).toBe('Reset demo data');
		expect(modal?.querySelector(':scope > div.modal__body > p')?.textContent?.trim()).toBe('All changes are lost.');
		expect(modal?.querySelector('label.field')).toBeNull();
		const buttons = [...(modal?.querySelectorAll(':scope > footer.modal__footer > button') ?? [])];
		expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Cancel', 'Confirm']);
		expect(buttons.map((b) => classes(b))).toEqual([
			['btn', 'btn--ghost'],
			['btn', 'btn--primary']
		]);
	});

	it('AC4 given labels are used, an empty one falls back, and danger makes the confirm button red', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		void confirm.ask({ title: 'Discard unsaved changes?', message: 'm', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing', danger: true });
		await tick();
		let buttons = [...container.querySelectorAll('footer.modal__footer > button')];
		expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Keep editing', 'Discard changes']);
		expect(classes(buttons[1])).toEqual(['btn', 'btn--danger']);
		confirm.resolve(false);
		void confirm.ask({ title: 't', message: 'm', confirmLabel: '', cancelLabel: '', danger: false });
		expect(await until(() => [...container.querySelectorAll('footer.modal__footer > button')].map((b) => b.textContent?.trim()).join('|') === 'Cancel|Confirm')).toBe(true);
		buttons = [...container.querySelectorAll('footer.modal__footer > button')];
		expect(classes(buttons[1])).toEqual(['btn', 'btn--primary']);
	});

	it('AC4 a required comment: label with " *", box focused, confirm disabled while blank, the answer trimmed', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		const answer = confirm.ask({ title: 'Close alert', message: 'Give a reason.', commentLabel: 'Reason', commentRequired: true });
		await tick();
		const label = container.querySelector('div.modal__body > label.field');
		expect(label?.querySelector(':scope > span.field__label')?.textContent).toBe('Reason *');
		expect(label?.querySelector(':scope > span.field__label > em')?.textContent).toBe(' *');
		const box = label?.querySelector<HTMLTextAreaElement>(':scope > textarea.input');
		expect(box?.getAttribute('rows')).toBe('3');
		expect(await until(() => document.activeElement === box)).toBe(true);
		const ok = container.querySelectorAll<HTMLButtonElement>('footer.modal__footer > button')[1]!;
		expect(ok.disabled).toBe(true);
		box!.value = '   ';
		box!.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		expect(ok.disabled).toBe(true);
		box!.value = '  false positive  ';
		box!.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		expect(ok.disabled).toBe(false);
		ok.click();
		await expect(answer).resolves.toEqual({ confirmed: true, comment: 'false positive' });
		void confirm.ask({ title: 'Again', message: 'm', commentLabel: 'Reason' });
		await tick();
		expect(container.querySelector<HTMLTextAreaElement>('textarea.input')?.value).toBe('');
	});

	it('AC4 an optional comment has no " *" and does not disable confirm', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		void confirm.ask({ title: 'Note', message: 'm', commentLabel: 'Note', commentRequired: false });
		await tick();
		expect(container.querySelector('span.field__label')?.textContent).toBe('Note');
		expect(container.querySelector('span.field__label > em')).toBeNull();
		expect(container.querySelectorAll<HTMLButtonElement>('footer.modal__footer > button')[1]?.disabled).toBe(false);
	});

	it('AC4 cancel answers not confirmed with no comment, and clears the box', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		const answer = confirm.ask({ title: 't', message: 'm', commentLabel: 'Reason' });
		await tick();
		const box = container.querySelector<HTMLTextAreaElement>('textarea.input')!;
		box.value = 'typed';
		box.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		container.querySelectorAll<HTMLButtonElement>('footer.modal__footer > button')[0]!.click();
		await expect(answer).resolves.toEqual({ confirmed: false, comment: '' });
		void confirm.ask({ title: 't2', message: 'm', commentLabel: 'Reason' });
		await tick();
		expect(container.querySelector<HTMLTextAreaElement>('textarea.input')?.value).toBe('');
	});

	it('AC4 a click on the backdrop cancels; a click inside the dialog does not', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		let settled: unknown = 'open';
		void confirm.ask({ title: 't', message: 'inside' }).then((r) => (settled = r));
		await tick();
		container.querySelector<HTMLElement>('div.modal__body > p')!.click();
		await tick();
		expect(settled).toBe('open');
		expect(confirm.pending).not.toBeNull();
		backdrop(container)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await tick();
		expect(settled).toEqual({ confirmed: false, comment: '' });
	});

	it('AC4 a new question replacing an open one keeps the dialog and the typed comment', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		const first = confirm.ask({ title: 'First', message: 'm', commentLabel: 'Reason' });
		await tick();
		const box = container.querySelector<HTMLTextAreaElement>('textarea.input')!;
		box.value = 'kept';
		box.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		void confirm.ask({ title: 'Second', message: 'm', commentLabel: 'Reason' });
		await expect(first).resolves.toEqual({ confirmed: false, comment: '' });
		await tick();
		expect(container.querySelector('h2')?.textContent?.trim()).toBe('Second');
		expect(container.querySelector('textarea.input')).toBe(box);
		expect(box.value).toBe('kept');
	});

	it('AC4 the backdrop fades in over 150 ms and out over 120 ms', async () => {
		const { confirm } = await services();
		const { container } = await render(await component('ConfirmDialog'));
		void confirm.ask({ title: 't', message: 'm' });
		await tick();
		const el = backdrop(container);
		expect(await plays(el, 150)).toBe(true);
		confirm.resolve(true);
		expect(await plays(el, 120)).toBe(true);
	});
});

describe('RISC-12 transitions', () => {
	const transitions = () =>
		load<{ fadeIn: TransitionFn; fadeOut: TransitionFn; slideIn: TransitionFn; slideOut: TransitionFn }>('/src/lib/shared/transitions.ts');
	const samples = [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9];

	it('AC4 fade: in 150 ms ease-out from opacity 0, out 120 ms ease-in to opacity 0', async () => {
		const t = await transitions();
		const node = document.createElement('div');
		const fin = t.fadeIn(node);
		const fout = t.fadeOut(node);
		expect([fin.delay ?? 0, fin.duration, fout.delay ?? 0, fout.duration]).toEqual([0, 150, 0, 120]);
		for (const s of samples) {
			expect(fin.easing!(s), `in ${s}`).toBeCloseTo(EASE_OUT(s), 2);
			expect(fout.easing!(s), `out ${s}`).toBeCloseTo(EASE_IN(s), 2);
		}
		expect(opacity(fin.css!(0, 1))).toBe(0);
		expect(opacity(fin.css!(1, 0))).toBe(1);
		expect(opacity(fout.css!(0, 1))).toBe(0);
	});

	it('AC4 slide: in 200 ms on cubic-bezier(.2,.8,.2,1) from 24 px right, out 150 ms ease-in back to 24 px', async () => {
		const t = await transitions();
		const node = document.createElement('div');
		const sin = t.slideIn(node);
		const sout = t.slideOut(node);
		expect([sin.delay ?? 0, sin.duration, sout.delay ?? 0, sout.duration]).toEqual([0, 200, 0, 150]);
		for (const s of samples) {
			expect(sin.easing!(s), `in ${s}`).toBeCloseTo(SLIDE(s), 2);
			expect(sout.easing!(s), `out ${s}`).toBeCloseTo(EASE_IN(s), 2);
		}
		expect([opacity(sin.css!(0, 1)), shift(sin.css!(0, 1))]).toEqual([0, 24]);
		expect([opacity(sin.css!(1, 0)), shift(sin.css!(1, 0))]).toEqual([1, 0]);
		expect([opacity(sout.css!(0, 1)), shift(sout.css!(0, 1))]).toEqual([0, 24]);
	});
});

describe('RISC-12 root layout', () => {
	it('AC4 the root layout mounts the toast list and the confirm dialog once each', async () => {
		const { toast, confirm } = await services();
		const children = createRawSnippet(() => ({ render: () => '<main>page</main>' }));
		const { container } = await render(Layout, { children } as never);
		expect(container.querySelectorAll('div.toasts')).toHaveLength(1);
		toast.info('Hello');
		void confirm.ask({ title: 'Once', message: 'm' });
		await tick();
		expect(container.querySelectorAll('div.toast')).toHaveLength(1);
		expect(container.querySelectorAll('div.modal-backdrop')).toHaveLength(1);
		expect(container.querySelector('main')?.textContent).toBe('page');
	});

	it('AC4 ToastContainer and ConfirmDialog are exported from #lib', () => {
		const exported = lib as unknown as Record<string, unknown>;
		expect(exported['ToastContainer']).toBeTruthy();
		expect(exported['ConfirmDialog']).toBeTruthy();
	});
});
