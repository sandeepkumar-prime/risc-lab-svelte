// RISC-19 AC3 and AC4: the modal draws the old app-modal (fixture lines 361-387) and closes as it did: from its
// close button, a click on the backdrop (not inside the dialog), or Escape; it fades in over 150 ms and out over 120 ms.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Modal } from '#lib';
import { classes, html, iconOf, tags, text } from '../../test-helpers/ui';

const content = {
	children: html('<p class="body-text">Close this alert?</p>'),
	footer: html('<button class="btn btn--primary">Confirm</button>')
};

async function draw(props: Record<string, unknown> = {}) {
	const r = await render(Modal, props);
	const host = () => r.container.querySelector('app-modal');
	const backdrop = () => host()?.querySelector(':scope > .modal-backdrop') as HTMLElement | null | undefined;
	return { ...r, host, backdrop, dialog: () => backdrop()?.querySelector(':scope > .modal') as HTMLElement | null | undefined };
}

function pressEscape() {
	document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

/** The running animations on an element: duration and the first and last opacity. */
function fades(el: Element | null | undefined) {
	return (el?.getAnimations() ?? []).map((a) => {
		const frames = (a.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
		return {
			duration: Number(a.effect?.getTiming().duration),
			from: Number(frames[0]?.['opacity']),
			to: Number(frames[frames.length - 1]?.['opacity'])
		};
	});
}

describe('Modal', () => {
	it('AC3 draws nothing while closed (the default)', async () => {
		const { host } = await draw(content);
		expect(host()).toBeTruthy();
		expect(host()?.childElementCount).toBe(0);
	});

	it('AC3 open: backdrop, a medium dialog with its title, close button, body and footer', async () => {
		const { host, backdrop, dialog } = await draw({ open: true, title: 'Close alert', ...content });
		expect(tags(host())).toEqual(['div']);
		expect(classes(backdrop())).toEqual(['modal-backdrop']);
		expect(tags(backdrop())).toEqual(['div']);
		const d = dialog();
		expect(classes(d)).toEqual(['modal', 'modal--md']);
		expect(d?.getAttribute('role')).toBe('dialog');
		expect(d?.getAttribute('aria-modal')).toBe('true');
		expect(d?.getAttribute('aria-label')).toBe('Close alert');
		expect(tags(d)).toEqual(['header', 'div', 'footer']);
		const [header, body, footer] = Array.from(d?.children ?? []);
		expect(classes(header)).toEqual(['modal__header']);
		expect(tags(header)).toEqual(['h2', 'button']);
		expect(text(header?.querySelector('h2'))).toBe('Close alert');
		const close = header?.querySelector('button');
		expect(classes(close)).toEqual(['btn', 'btn--ghost', 'btn--icon']);
		expect(close?.getAttribute('aria-label')).toBe('Close');
		expect(tags(close)).toEqual(['app-icon']);
		expect(iconOf(close?.firstElementChild)).toEqual({ name: 'x', size: '18' });
		expect(classes(body)).toEqual(['modal__body']);
		expect(tags(body)).toEqual(['p']);
		expect(text(body)).toBe('Close this alert?');
		expect(classes(footer)).toEqual(['modal__footer']);
		expect(tags(footer)).toEqual(['button']);
		expect(text(footer)).toBe('Confirm');
	});

	it('AC3 takes its size', async () => {
		for (const size of ['sm', 'lg']) {
			const { dialog } = await draw({ open: true, title: 't', size });
			expect(classes(dialog())).toEqual(['modal', `modal--${size}`]);
		}
	});

	it('AC4 the close button asks to close, once', async () => {
		const onclose = vi.fn();
		const { dialog } = await draw({ open: true, title: 't', onclose, ...content });
		(dialog()?.querySelector('.modal__header > button') as HTMLButtonElement | null)?.click();
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC4 a click on the backdrop asks to close; a click inside the dialog does not', async () => {
		const onclose = vi.fn();
		const { backdrop, dialog } = await draw({ open: true, title: 't', onclose, ...content });
		dialog()?.click();
		(dialog()?.querySelector('.body-text') as HTMLElement | null)?.click();
		(dialog()?.querySelector('.modal__footer > button') as HTMLElement | null)?.click();
		expect(onclose).not.toHaveBeenCalled();
		backdrop()?.click();
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC4 Escape asks to close while open, and not while closed', async () => {
		const onclose = vi.fn();
		const { rerender } = await draw({ open: false, title: 't', onclose });
		pressEscape();
		expect(onclose).not.toHaveBeenCalled();
		await rerender({ open: true });
		pressEscape();
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC4 fades in over 150 ms when opened and out over 120 ms when closed', async () => {
		const { rerender, backdrop } = await draw({ open: false, title: 't' });
		await rerender({ open: true });
		const opening = backdrop();
		expect(opening).toBeTruthy();
		await expect.poll(() => fades(opening), { interval: 5, timeout: 1000 }).toContainEqual({ duration: 150, from: 0, to: 1 });

		await new Promise((r) => setTimeout(r, 200));
		await rerender({ open: false });
		const closing = backdrop();
		expect(closing, 'the backdrop stays while it fades out').toBeTruthy();
		await expect.poll(() => fades(closing), { interval: 5, timeout: 1000 }).toContainEqual({ duration: 120, from: 1, to: 0 });
		await expect.poll(() => backdrop(), { interval: 20, timeout: 2000 }).toBeFalsy();
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ class: 'confirm' });
		expect(classes(host())).toEqual(['confirm']);
	});
});
