// RISC-19 AC3 and AC4: the tabs draw the old app-tabs (fixture lines 262-277); a click asks for that tab, and the
// page that uses them moves the active tab.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Tabs } from '#lib';
import { classes, tags, text } from '../../test-helpers/ui';

const TABS = [
	{ id: 'open', label: 'Open', count: 4 },
	{ id: 'closed', label: 'Closed', count: 0 },
	{ id: 'all', label: 'All' }
];

function buttonsOf(container: HTMLElement) {
	return Array.from(container.querySelectorAll('app-tabs > div > button')) as HTMLButtonElement[];
}

describe('Tabs', () => {
	it('AC3 defaults: an empty tab list', async () => {
		const { container } = await render(Tabs);
		const host = container.querySelector('app-tabs');
		expect(tags(host)).toEqual(['div']);
		const list = host?.firstElementChild;
		expect(classes(list)).toEqual(['tabs']);
		expect(list?.getAttribute('role')).toBe('tablist');
		expect(list?.childElementCount).toBe(0);
	});

	it('AC3 draws a tab button for each tab, with its count when it has one, the active one marked', async () => {
		const { container } = await render(Tabs, { tabs: TABS, active: 'closed' });
		const buttons = buttonsOf(container);
		expect(buttons).toHaveLength(3);
		for (const b of buttons) {
			expect(b.getAttribute('type')).toBe('button');
			expect(b.getAttribute('role')).toBe('tab');
		}
		expect(buttons.map(classes)).toEqual([['tabs__tab'], ['tabs__tab', 'tabs__tab--active'], ['tabs__tab']]);
		expect(buttons.map((b) => b.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
		expect(buttons.map(text)).toEqual(['Open 4', 'Closed 0', 'All']);
		expect(buttons.map((b) => tags(b))).toEqual([['span'], ['span'], []]);
		expect(classes(buttons[0]?.firstElementChild)).toEqual(['tabs__count']);
		expect(text(buttons[1]?.firstElementChild)).toBe('0');
	});

	it('AC4 a click asks for that tab', async () => {
		const onactivechange = vi.fn();
		const { container } = await render(Tabs, { tabs: TABS, active: 'closed', onactivechange });
		buttonsOf(container)[2]?.click();
		expect(onactivechange).toHaveBeenCalledTimes(1);
		expect(onactivechange).toHaveBeenCalledWith('all');
	});

	it('AC4 the active tab follows the page', async () => {
		const { container, rerender } = await render(Tabs, { tabs: TABS, active: 'closed' });
		await rerender({ active: 'open' });
		expect(buttonsOf(container).map((b) => b.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
		expect(classes(buttonsOf(container)[0])).toEqual(['tabs__tab', 'tabs__tab--active']);
	});

	it('AC3 keeps a class given by the page', async () => {
		const { container } = await render(Tabs, { tabs: TABS, class: 'mb' });
		expect(classes(container.querySelector('app-tabs'))).toEqual(['mb']);
	});
});
