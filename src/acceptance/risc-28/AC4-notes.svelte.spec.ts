// RISC-28 AC4: the notes component behaves as the old app-notes (risc-lab cba2465, ui.components.ts lines 317-359):
// newest first with avatar, name and date; the old empty message with no notes; no form when read-only; a
// 2000-character limit and counter; "Add note" disabled when the text is blank or while saving, "Saving…" while
// saving; adding passes the trimmed text and clears the box. Lists and dates: docs/cards/RISC-28-sbs/golden-ref.json.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { flushSync, type Component } from 'svelte';
import { classes, iconOf, tags, text } from '../../test-helpers/ui';
import { NOTES_PATH, component, golden } from './modules';

let Notes: Component<any>;

beforeAll(async () => {
	Notes = await component(NOTES_PATH);
});

function parts(container: HTMLElement) {
	const host = container.querySelector('app-notes');
	const form = host?.querySelector(':scope > form') ?? null;
	return {
		host,
		form,
		textarea: form?.querySelector('textarea') ?? null,
		counter: form?.querySelector('.notes__actions > span') ?? null,
		button: (form?.querySelector('.notes__actions > button') ?? null) as HTMLButtonElement | null,
		empty: host?.querySelector(':scope > app-empty-state') ?? null,
		list: host?.querySelector(':scope > ul') ?? null
	};
}

describe('AC4 Notes: the list', () => {
	for (const [name, record] of Object.entries(golden.notes)) {
		it(`AC4 draws the old list, newest first with avatar, name and date: ${name}`, async () => {
			const { container } = await render(Notes, { notes: record.notes });
			const { list } = parts(container);
			expect(classes(list)).toEqual(['notes__list']);
			const drawn = Array.from(list?.children ?? []).map((li) => {
				const avatar = li.querySelector(':scope > app-avatar > span');
				const meta = li.querySelector(':scope > div > .note__meta');
				return {
					classes: classes(li),
					children: tags(li),
					avatarName: avatar?.getAttribute('title'),
					avatarSize: (avatar as HTMLElement | null)?.style.width,
					metaChildren: tags(meta),
					author: text(meta?.querySelector('strong')),
					dateClasses: classes(meta?.querySelector('span')),
					date: text(meta?.querySelector('span')),
					metaText: text(meta),
					textClasses: classes(li.querySelector(':scope > div > p')),
					text: li.querySelector(':scope > div > p')?.textContent
				};
			});
			expect(drawn).toEqual(
				record.drawn.map((d) => ({
					classes: ['note'],
					children: ['app-avatar', 'div'],
					avatarName: d.avatarName,
					avatarSize: '30px',
					metaChildren: ['strong', 'span'],
					author: d.author,
					dateClasses: ['muted'],
					date: d.date,
					metaText: `${d.author} ${d.date}`,
					textClasses: ['note__text'],
					text: d.text
				}))
			);
		});

		it(`AC4 shows the old empty message only when there are no notes: ${name}`, async () => {
			const { container } = await render(Notes, { notes: record.notes });
			const { empty } = parts(container);
			if (!record.emptyState) {
				expect(empty).toBeNull();
				return;
			}
			expect(text(empty?.querySelector('h3'))).toBe('No notes yet');
			expect(text(empty?.querySelector('p'))).toBe('Document your findings so reviewers can follow your reasoning.');
			expect(iconOf(empty?.querySelector('app-icon')).name).toBe('message');
		});
	}
});

describe('AC4 Notes: the form', () => {
	it('AC4 the old form: placeholder, 2000 limit, counter, "Add note" disabled while blank', async () => {
		const { container } = await render(Notes, { notes: [] });
		const p = parts(container);
		expect(classes(p.form)).toEqual(['notes__form']);
		expect(p.textarea?.getAttribute('placeholder')).toBe(golden.notesDefaults.placeholder);
		expect(p.textarea?.getAttribute('maxlength')).toBe('2000');
		expect(p.textarea?.getAttribute('rows')).toBe('3');
		expect(p.textarea?.value).toBe('');
		expect(text(p.counter)).toBe('0/2000');
		expect(p.button?.getAttribute('type')).toBe('submit');
		expect(classes(p.button)).toEqual(['btn', 'btn--primary', 'btn--sm']);
		expect(iconOf(p.button?.querySelector('app-icon'))).toEqual({ name: 'send', size: '14' });
		expect(text(p.button)).toBe('Add note');
		expect(p.button?.disabled).toBe(true);
	});

	it('AC4 no form when read-only', async () => {
		const { container } = await render(Notes, { notes: golden.notes['three notes, out of order']?.notes, readonly: true });
		expect(parts(container).form).toBeNull();
		expect(parts(container).list?.children).toHaveLength(3);
	});

	it('AC4 the counter follows the text, and the box stops at 2000 characters', async () => {
		const { container } = await render(Notes, { notes: [] });
		const p = parts(container);
		await userEvent.fill(p.textarea!, 'Wire from');
		expect(text(p.counter)).toBe('9/2000');
		await userEvent.fill(p.textarea!, 'a'.repeat(2000));
		await userEvent.type(p.textarea!, 'b');
		expect(p.textarea?.value).toHaveLength(2000);
		expect(text(p.counter)).toBe('2000/2000');
	});

	it('AC4 "Add note" stays disabled for blank text, and is enabled for text', async () => {
		const { container } = await render(Notes, { notes: [] });
		const p = parts(container);
		await userEvent.fill(p.textarea!, '   \n  ');
		expect(p.button?.disabled).toBe(true);
		await userEvent.fill(p.textarea!, ' x ');
		expect(p.button?.disabled).toBe(false);
	});

	it('AC4 while saving: "Saving…" and disabled, even with text', async () => {
		const { container, rerender } = await render(Notes, { notes: [], busy: true });
		const p = parts(container);
		await userEvent.fill(p.textarea!, 'Something to save');
		expect(text(p.button)).toBe('Saving…');
		expect(p.button?.disabled).toBe(true);
		await rerender({ busy: false });
		expect(text(p.button)).toBe('Add note');
		expect(p.button?.disabled).toBe(false);
	});

	it('AC4 adding passes the trimmed text once and clears the box', async () => {
		const onadd = vi.fn();
		const { container } = await render(Notes, { notes: [], onadd });
		const p = parts(container);
		await userEvent.fill(p.textarea!, '  Source of funds requested.  \n');
		await userEvent.click(p.button!);
		flushSync();
		expect(onadd).toHaveBeenCalledTimes(1);
		expect(onadd).toHaveBeenCalledWith('Source of funds requested.');
		expect(p.textarea?.value).toBe('');
		expect(text(p.counter)).toBe('0/2000');
		expect(p.button?.disabled).toBe(true);
	});
});
