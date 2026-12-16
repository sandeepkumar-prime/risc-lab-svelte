// RISC-19 AC3: the empty state draws the old app-empty-state (fixture lines 210-226).
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { EmptyState } from '#lib';
import { classes, html, iconOf, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(EmptyState, props);
	const host = container.querySelector('app-empty-state');
	return { host, box: host?.querySelector(':scope > div') };
}

describe('EmptyState', () => {
	it('AC3 defaults: the search icon at 28px, "Nothing here yet", no message', async () => {
		const { host, box } = await draw();
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['state']);
		expect(box?.hasAttribute('role')).toBe(false);
		expect(tags(box)).toEqual(['div', 'h3']);
		const iconBox = box?.children[0];
		expect(classes(iconBox)).toEqual(['state__icon']);
		expect(tags(iconBox)).toEqual(['app-icon']);
		expect(iconOf(iconBox?.firstElementChild)).toEqual({ name: 'search', size: '28' });
		expect(text(box?.querySelector('h3'))).toBe('Nothing here yet');
	});

	it('AC3 draws the title, message, icon and content it is given', async () => {
		const { box } = await draw({
			title: 'No notes yet',
			message: 'Document your findings.',
			icon: 'message',
			children: html('<button class="btn">Add note</button>')
		});
		expect(tags(box)).toEqual(['div', 'h3', 'p', 'button']);
		expect(iconOf(box?.querySelector('.state__icon > app-icon'))).toEqual({ name: 'message', size: '28' });
		expect(text(box?.querySelector('h3'))).toBe('No notes yet');
		expect(text(box?.querySelector('p'))).toBe('Document your findings.');
		expect(text(box?.querySelector('button'))).toBe('Add note');
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ class: 'pad' });
		expect(classes(host)).toEqual(['pad']);
	});
});
