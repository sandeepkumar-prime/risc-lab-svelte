// RISC-19 AC3: the stat card draws the old app-stat-card template (fixture lines 31-53). The old
// routerLink and queryParams become one href, written as Angular's router writes it.
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { StatCard } from '#lib';
import { classes, iconOf, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(StatCard, props);
	const host = container.querySelector('app-stat-card');
	return { host, a: host?.querySelector(':scope > a') };
}

describe('StatCard', () => {
	it('AC3 defaults: a blue card with no link, the activity icon at 20px, empty label and value, no hint', async () => {
		const { host, a } = await draw();
		expect(tags(host)).toEqual(['a']);
		expect(classes(a)).toEqual(['stat-card', 'stat-card--blue']);
		expect(a?.hasAttribute('href')).toBe(false);
		expect(tags(a)).toEqual(['div', 'div']);
		const [iconBox, body] = Array.from(a?.children ?? []);
		expect(classes(iconBox)).toEqual(['stat-card__icon']);
		expect(tags(iconBox)).toEqual(['app-icon']);
		expect(iconOf(iconBox?.firstElementChild)).toEqual({ name: 'activity', size: '20' });
		expect(classes(body)).toEqual(['stat-card__body']);
		expect(tags(body)).toEqual(['span', 'strong']);
		expect(classes(body?.children[0])).toEqual(['stat-card__label']);
		expect(classes(body?.children[1])).toEqual(['stat-card__value']);
		expect(text(body)).toBe('');
	});

	it('AC3 draws the label, value, hint, icon and tone it is given', async () => {
		const { a } = await draw({ label: 'Open alerts', value: 1234, hint: '+12 today', icon: 'bell', tone: 'red', link: '/alerts' });
		expect(classes(a)).toEqual(['stat-card', 'stat-card--red']);
		expect(iconOf(a?.querySelector('.stat-card__icon > app-icon'))).toEqual({ name: 'bell', size: '20' });
		const body = a?.querySelector('.stat-card__body');
		expect(tags(body)).toEqual(['span', 'strong', 'span']);
		expect(text(body?.querySelector('.stat-card__label'))).toBe('Open alerts');
		expect(text(body?.querySelector('.stat-card__value'))).toBe('1234');
		expect(text(body?.querySelector('.stat-card__hint'))).toBe('+12 today');
		expect(a?.getAttribute('href')).toBe('/alerts');
	});

	it('AC3 a null value draws nothing, as the old interpolation did', async () => {
		const { a } = await draw({ label: 'SARs', value: null });
		expect(text(a?.querySelector('.stat-card__value'))).toBe('');
	});

	it('AC3 the link takes its query parameters, encoded as the old router encoded them', async () => {
		const { a } = await draw({ link: '/alerts', queryParams: { riskLevel: 'high,critical', q: 'a b&c', at: '10:30', who: 'x@y;z$' } });
		expect(a?.getAttribute('href')).toBe('/alerts?riskLevel=high,critical&q=a%20b%26c&at=10:30&who=x@y;z$');
	});

	it('AC3 a link given as a list of parts is joined into one path', async () => {
		const { a } = await draw({ link: ['/cases', 'CASE-7'] });
		expect(a?.getAttribute('href')).toBe('/cases/CASE-7');
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ class: 'span-2' });
		expect(classes(host)).toEqual(['span-2']);
	});
});
