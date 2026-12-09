// RISC-19 AC3: the avatar draws the old app-avatar (fixture lines 121-135): initials, a colour from the name, sizes.
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Avatar } from '#lib';
import { classes, cssValue, tags, text } from '../../test-helpers/ui';

// The old colour rule, fixture lines 130-134.
function oldColor(name: string | null | undefined): string {
	const palette = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed', '#2563eb', '#dc2626'];
	const hash = (name ?? '').split('').reduce((h, c) => h + c.charCodeAt(0), 0);
	return palette[hash % palette.length] ?? '';
}

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(Avatar, props);
	const host = container.querySelector('app-avatar');
	return { host, span: host?.querySelector(':scope > span') as HTMLElement | null | undefined };
}

function expectAvatar(span: HTMLElement | null | undefined, name: string | null, size: number, initials: string) {
	expect(classes(span)).toEqual(['avatar']);
	expect(span?.style.backgroundColor).toBe(cssValue('background-color', oldColor(name)));
	expect(span?.style.width).toBe(cssValue('width', `${size}px`));
	expect(span?.style.height).toBe(cssValue('height', `${size}px`));
	expect(span?.style.fontSize).toBe(cssValue('font-size', `${size * 0.4}px`));
	expect(text(span)).toBe(initials);
	expect(span?.childElementCount).toBe(0);
}

describe('Avatar', () => {
	it('AC3 defaults: no name gives "?", the first colour, 28px', async () => {
		const { host, span } = await draw();
		expect(tags(host)).toEqual(['span']);
		expectAvatar(span, '', 28, '?');
		expect(span?.getAttribute('title')).toBe('');
	});

	it('AC3 draws the initials, colour, title and size for a name', async () => {
		const { span } = await draw({ name: 'Sarah Whitfield', size: 40 });
		expectAvatar(span, 'Sarah Whitfield', 40, 'SW');
		expect(span?.getAttribute('title')).toBe('Sarah Whitfield');
		expect(oldColor('Sarah Whitfield')).not.toBe(oldColor(''));
	});

	it('AC3 a null name has no title', async () => {
		const { span } = await draw({ name: null });
		expectAvatar(span, null, 28, '?');
		expect(span?.hasAttribute('title')).toBe(false);
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ name: 'Ada', class: 'stack' });
		expect(classes(host)).toEqual(['stack']);
	});
});
