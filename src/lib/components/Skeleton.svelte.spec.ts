// RISC-19 AC3: the skeleton draws the old app-skeleton (fixture lines 246-260): rows of a given height, in a
// grid with a 10px gap (the old :host style, now on its element).
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Skeleton } from '#lib';
import { classes, cssValue, tags } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(Skeleton, props);
	const host = container.querySelector('app-skeleton') as HTMLElement | null;
	return { host, rows: Array.from(host?.children ?? []) as HTMLElement[] };
}

describe('Skeleton', () => {
	it('AC3 defaults: 5 rows of 38px', async () => {
		const { host, rows } = await draw();
		expect(tags(host)).toEqual(Array(5).fill('div'));
		for (const row of rows) {
			expect(classes(row)).toEqual(['skeleton']);
			expect(row.style.height).toBe(cssValue('height', '38px'));
		}
	});

	it('AC3 draws the rows and height it is given', async () => {
		const { rows } = await draw({ rows: 3, height: 20 });
		expect(rows).toHaveLength(3);
		for (const row of rows) expect(row.style.height).toBe(cssValue('height', '20px'));
	});

	it('AC3 its element is a grid with a 10px gap', async () => {
		const { host } = await draw({ rows: 2 });
		const s = getComputedStyle(host as Element);
		expect(s.display).toBe('grid');
		expect(s.rowGap).toBe('10px');
		expect(s.columnGap).toBe('10px');
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ rows: 2, class: 'pad' });
		expect(classes(host)).toEqual(['pad']);
	});
});
