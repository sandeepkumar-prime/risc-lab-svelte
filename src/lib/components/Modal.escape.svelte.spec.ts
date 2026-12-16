// RISC-23: the old app-modal listened on document:keydown.escape (risc-lab cba2465, ui.components.ts:383).
// Angular 15.2.10's key matching (KeyEventsPlugin.matchEventFullKeyCode) maps the key values Esc and \x1B to
// Escape and adds every held modifier among alt, control, meta and shift to the key's name, so a listener for
// plain `escape` did not fire while one was held. One render per test, so no earlier modal listens on the document.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Modal } from '#lib';

function press(init: KeyboardEventInit) {
	document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
}

async function drawModal(open: boolean) {
	const onclose = vi.fn();
	const r = await render(Modal, { open, title: 'Delete risk', onclose });
	return { onclose, r };
}

/** The listener is live: a plain Escape on the open modal asks to close exactly once. */
function expectPlainEscapeStillCloses(onclose: ReturnType<typeof vi.fn>) {
	press({ key: 'Escape' });
	expect(onclose).toHaveBeenCalledTimes(1);
}

describe('Modal Escape, as the old app matched it', () => {
	const modifiers = ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const;

	for (const modifier of modifiers) {
		it(`AC1 Escape with ${modifier} held does not close the open modal`, async () => {
			const { onclose } = await drawModal(true);
			press({ key: 'Escape', [modifier]: true });
			expect(onclose).not.toHaveBeenCalled();
			expectPlainEscapeStillCloses(onclose);
		});
	}

	it('AC1 Escape with Alt, Ctrl, Meta and Shift all held does not close the open modal', async () => {
		const { onclose } = await drawModal(true);
		press({ key: 'Escape', altKey: true, ctrlKey: true, metaKey: true, shiftKey: true });
		expect(onclose).not.toHaveBeenCalled();
		expectPlainEscapeStillCloses(onclose);
	});

	it('AC1 Esc with Shift held does not close the open modal', async () => {
		const { onclose } = await drawModal(true);
		press({ key: 'Esc', shiftKey: true });
		expect(onclose).not.toHaveBeenCalled();
		expectPlainEscapeStillCloses(onclose);
	});

	it('AC2 Escape with no modifier held closes the open modal once', async () => {
		const { onclose } = await drawModal(true);
		press({ key: 'Escape' });
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC2 Escape and Esc do nothing while the modal is closed', async () => {
		const { onclose, r } = await drawModal(false);
		press({ key: 'Escape' });
		press({ key: 'Esc' });
		expect(onclose).not.toHaveBeenCalled();
		await r.rerender({ open: true });
		expectPlainEscapeStillCloses(onclose);
	});

	it('AC2 the key value Esc counts as Escape and closes the open modal', async () => {
		const { onclose } = await drawModal(true);
		press({ key: 'Esc' });
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC2 the key value \\x1B counts as Escape and closes the open modal, as in the old key map', async () => {
		const { onclose } = await drawModal(true);
		press({ key: '\x1B' });
		expect(onclose).toHaveBeenCalledTimes(1);
	});

	it('AC2 a key other than Escape, such as Enter, does not close the open modal', async () => {
		const { onclose } = await drawModal(true);
		press({ key: 'Enter' });
		expect(onclose).not.toHaveBeenCalled();
		expectPlainEscapeStillCloses(onclose);
	});
});
