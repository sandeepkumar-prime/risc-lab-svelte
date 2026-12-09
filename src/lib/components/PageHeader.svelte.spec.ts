// RISC-19 AC3: the page header draws the old app-page-header template (fixture lines 5-29).
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { PageHeader } from '#lib';
import { classes, html, iconOf, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(PageHeader, props);
	const host = container.querySelector('app-page-header');
	return { host, nav: host?.querySelector(':scope > nav'), header: host?.querySelector(':scope > div.page-header') };
}

describe('PageHeader', () => {
	it('AC3 defaults: no breadcrumbs, an empty title, no subtitle, an empty actions box', async () => {
		const { host, header } = await draw();
		expect(host).toBeTruthy();
		expect(tags(host)).toEqual(['div']);
		expect(classes(header)).toEqual(['page-header']);
		expect(tags(header)).toEqual(['div', 'div']);
		const [textBox, actions] = Array.from(header?.children ?? []);
		expect(classes(textBox)).toEqual(['page-header__text']);
		expect(tags(textBox)).toEqual(['h1']);
		expect(text(textBox?.querySelector('h1'))).toBe('');
		expect(classes(actions)).toEqual(['page-header__actions']);
		expect(actions?.childElementCount).toBe(0);
	});

	it('AC3 draws breadcrumbs: a link or plain text for each, a 14px chevron between them', async () => {
		const crumbs = [{ label: 'Alerts', link: '/alerts' }, { label: 'Queue' }, { label: 'ALT-1042', link: '/alerts/ALT-1042' }];
		const { host, nav } = await draw({ title: 'ALT-1042', crumbs });
		expect(tags(host)).toEqual(['nav', 'div']);
		expect(classes(nav)).toEqual(['breadcrumbs']);
		expect(nav?.getAttribute('aria-label')).toBe('Breadcrumb');
		expect(tags(nav)).toEqual(['a', 'app-icon', 'span', 'app-icon', 'a']);
		const [first, chevron1, plain, chevron2, last] = Array.from(nav?.children ?? []);
		expect(first?.getAttribute('href')).toBe('/alerts');
		expect(text(first)).toBe('Alerts');
		expect(text(plain)).toBe('Queue');
		expect(last?.getAttribute('href')).toBe('/alerts/ALT-1042');
		expect(text(last)).toBe('ALT-1042');
		expect(iconOf(chevron1)).toEqual({ name: 'chevron-right', size: '14' });
		expect(iconOf(chevron2)).toEqual({ name: 'chevron-right', size: '14' });
	});

	it('AC3 draws the title with its badge, the subtitle, and the actions', async () => {
		const { header } = await draw({
			title: 'Alerts',
			subtitle: 'Triage the queue',
			badge: html('<span class="badge badge--info">12</span>'),
			children: html('<button class="btn btn--primary">New rule</button>')
		});
		const h1 = header?.querySelector('.page-header__text > h1');
		expect(text(h1)).toBe('Alerts 12');
		expect(tags(h1)).toEqual(['span']);
		expect(h1?.firstChild?.textContent?.startsWith('Alerts')).toBe(true);
		const p = header?.querySelector('.page-header__text > p');
		expect(text(p)).toBe('Triage the queue');
		expect(tags(header?.querySelector('.page-header__text'))).toEqual(['h1', 'p']);
		const actions = header?.querySelector('.page-header__actions');
		expect(tags(actions)).toEqual(['button']);
		expect(text(actions)).toBe('New rule');
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ title: 'x', class: 'mt' });
		expect(classes(host)).toEqual(['mt']);
	});
});
