// RISC-19 AC3 and AC4: the error state draws the old app-error-state (fixture lines 228-244); its button asks to retry.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { ErrorState } from '#lib';
import { classes, iconOf, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(ErrorState, props);
	const host = container.querySelector('app-error-state');
	const box = host?.querySelector(':scope > div');
	return { host, box, button: box?.querySelector(':scope > button') as HTMLButtonElement | null | undefined };
}

describe('ErrorState', () => {
	it('AC3 defaults: an alert box with the alert icon, "Could not load data", an empty message and "Try again"', async () => {
		const { host, box, button } = await draw();
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['state', 'state--error']);
		expect(box?.getAttribute('role')).toBe('alert');
		expect(tags(box)).toEqual(['div', 'h3', 'p', 'button']);
		expect(classes(box?.children[0])).toEqual(['state__icon']);
		expect(iconOf(box?.querySelector('.state__icon > app-icon'))).toEqual({ name: 'alert', size: '28' });
		expect(text(box?.querySelector('h3'))).toBe('Could not load data');
		expect(text(box?.querySelector('p'))).toBe('');
		expect(classes(button)).toEqual(['btn', 'btn--secondary']);
		expect(tags(button)).toEqual(['app-icon']);
		expect(iconOf(button?.firstElementChild)).toEqual({ name: 'refresh', size: '16' });
		expect(text(button)).toBe('Try again');
	});

	it('AC3 draws the title and message it is given', async () => {
		const { box } = await draw({ title: 'Alerts failed', message: 'The server did not answer.' });
		expect(text(box?.querySelector('h3'))).toBe('Alerts failed');
		expect(text(box?.querySelector('p'))).toBe('The server did not answer.');
	});

	it('AC4 "Try again" asks to retry', async () => {
		const onretry = vi.fn();
		const { button } = await draw({ onretry });
		button?.click();
		expect(onretry).toHaveBeenCalledTimes(1);
	});

	it('AC4 "Try again" is drawn and harmless with nothing to retry', async () => {
		const { button } = await draw();
		expect(button).toBeTruthy();
		expect(() => button?.click()).not.toThrow();
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ class: 'pad' });
		expect(classes(host)).toEqual(['pad']);
	});
});
