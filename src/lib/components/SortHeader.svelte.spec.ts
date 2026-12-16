// RISC-19 AC3 and AC4: the sort header draws the old th[appSort] (fixture lines 177-208): a table header cell
// with aria-sort, a button, and a chevron; a click asks for descending first, then toggles.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { SortHeader } from '#lib';
import { classes, html, iconOf, tableRow, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown>) {
	const target = tableRow();
	await render(SortHeader, { target, props: { children: html('<span>Amount</span>'), ...props } });
	const th = target.querySelector(':scope > th');
	const button = th?.querySelector(':scope > button') as HTMLButtonElement | null | undefined;
	return { target, th, button, icon: button?.querySelector(':scope > app-icon') };
}

describe('SortHeader', () => {
	it('AC3 draws a header cell with the button, its label and an idle down chevron when not sorted', async () => {
		const { target, th, button, icon } = await draw({ key: 'amount', state: { sort: 'date', dir: 'desc' } });
		expect(tags(target)).toEqual(['th']);
		expect(th?.getAttribute('aria-sort')).toBe('none');
		expect(tags(th)).toEqual(['button']);
		expect(button?.getAttribute('type')).toBe('button');
		expect(classes(button)).toEqual(['sort-header']);
		expect(tags(button)).toEqual(['span', 'app-icon']);
		expect(text(button)).toBe('Amount');
		expect(iconOf(icon)).toEqual({ name: 'chevron-down', size: '14' });
		expect(icon?.classList.contains('sort-header__icon--idle')).toBe(true);
	});

	it('AC3 defaults: with no state given, a column is not sorted', async () => {
		const { th, icon } = await draw({ key: 'amount' });
		expect(th?.getAttribute('aria-sort')).toBe('none');
		expect(icon?.classList.contains('sort-header__icon--idle')).toBe(true);
	});

	it('AC4 sorted descending: aria-sort descending, a down chevron, not idle', async () => {
		const { th, icon } = await draw({ key: 'amount', state: { sort: 'amount', dir: 'desc' } });
		expect(th?.getAttribute('aria-sort')).toBe('descending');
		expect(iconOf(icon)).toEqual({ name: 'chevron-down', size: '14' });
		expect(icon?.classList.contains('sort-header__icon--idle')).toBe(false);
	});

	it('AC4 sorted ascending: aria-sort ascending, an up chevron', async () => {
		const { th, icon } = await draw({ key: 'amount', state: { sort: 'amount', dir: 'asc' } });
		expect(th?.getAttribute('aria-sort')).toBe('ascending');
		expect(iconOf(icon)).toEqual({ name: 'chevron-up', size: '14' });
		expect(icon?.classList.contains('sort-header__icon--idle')).toBe(false);
	});

	it('AC4 a click asks for descending first, then toggles', async () => {
		for (const [state, asked] of [
			[{ sort: 'date', dir: 'asc' }, { sort: 'amount', dir: 'desc' }],
			[{ sort: 'amount', dir: 'desc' }, { sort: 'amount', dir: 'asc' }],
			[{ sort: 'amount', dir: 'asc' }, { sort: 'amount', dir: 'desc' }]
		] as const) {
			const onsortchange = vi.fn();
			const { button } = await draw({ key: 'amount', state, onsortchange });
			button?.click();
			expect(onsortchange, JSON.stringify(state)).toHaveBeenCalledTimes(1);
			expect(onsortchange, JSON.stringify(state)).toHaveBeenCalledWith(asked);
		}
	});

	it('AC4 a click on a column while another is sorted descending asks for descending', async () => {
		// Added after the blind review of 0b24978: the test above has no other column sorted 'desc', so a toggle
		// that ignored whether its own column is the sorted one passed it. The old toggle() asks 'desc' for any
		// column that is not the sorted one, whatever the other column's direction.
		const onsortchange = vi.fn();
		const { button } = await draw({ key: 'amount', state: { sort: 'date', dir: 'desc' }, onsortchange });
		button?.click();
		expect(onsortchange).toHaveBeenCalledTimes(1);
		expect(onsortchange).toHaveBeenCalledWith({ sort: 'amount', dir: 'desc' });
	});

	it('AC3 keeps a class given by the page on the header cell', async () => {
		const { th } = await draw({ key: 'amount', class: 'num hide-sm' });
		expect(classes(th)).toEqual(['hide-sm', 'num']);
		expect(th?.getAttribute('aria-sort')).toBe('none');
	});
});
