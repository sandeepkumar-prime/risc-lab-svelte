// RISC-14 AC3: Icon draws the same markup as the old app-icon, for each of its 50 names.
// The names and shapes come from a byte-for-byte copy of the old component, checked by its git blob hash.
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import oldSource from '../../../tests/acceptance/fixtures/risc-lab-icon.component.ts?raw';
import { Icon } from '#lib';

// git rev-parse cba2465:src/app/shared/components/icon.component.ts in risc-lab
const OLD_BLOB = 'c24db7af151ca070ff72ddf7d5295a62322a3b4d';

async function gitBlobHash(source: string): Promise<string> {
	const body = new TextEncoder().encode(source);
	const head = new TextEncoder().encode(`blob ${body.length}\0`);
	const all = new Uint8Array(head.length + body.length);
	all.set(head);
	all.set(body, head.length);
	const digest = await crypto.subtle.digest('SHA-1', all);
	return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const OLD_ICONS: Record<string, string> = Object.fromEntries(
	Array.from(oldSource.matchAll(/^\s+'?([a-z-]+)'?: '(M[^']+)',$/gm), (m) => [m[1], m[2]])
);

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(Icon, props);
	const host = container.querySelector('app-icon');
	const svg = host?.querySelector(':scope > svg');
	const paths = svg?.querySelectorAll(':scope > path') ?? [];
	return { host, svg, paths };
}

describe('Icon', () => {
	it('AC3 the fixture is the old icon component, byte for byte, with 50 icons', async () => {
		expect(await gitBlobHash(oldSource)).toBe(OLD_BLOB);
		expect(Object.keys(OLD_ICONS)).toHaveLength(50);
		expect(OLD_ICONS['info']).toBeTruthy();
	});

	it('AC3 draws the old shape for each of the 50 names', async () => {
		for (const [name, d] of Object.entries(OLD_ICONS)) {
			const { paths } = await draw({ name });
			expect(paths, name).toHaveLength(1);
			expect(paths[0]?.getAttribute('d'), name).toBe(d);
		}
	});

	it('AC3 an unknown name draws the info icon', async () => {
		const { paths } = await draw({ name: 'no-such-icon' });
		expect(paths[0]?.getAttribute('d')).toBe(OLD_ICONS['info']);
	});

	it('AC3 defaults: name info, size 18, stroke 2, with the old svg attributes', async () => {
		const { host, svg, paths } = await draw();
		expect(host).toBeTruthy();
		expect(svg).toBeTruthy();
		expect(paths[0]?.getAttribute('d')).toBe(OLD_ICONS['info']);
		expect(svg?.getAttribute('width')).toBe('18');
		expect(svg?.getAttribute('height')).toBe('18');
		expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
		expect(svg?.getAttribute('fill')).toBe('none');
		expect(svg?.getAttribute('stroke')).toBe('currentColor');
		expect(svg?.getAttribute('stroke-width')).toBe('2');
		expect(svg?.getAttribute('stroke-linecap')).toBe('round');
		expect(svg?.getAttribute('stroke-linejoin')).toBe('round');
		expect(svg?.getAttribute('aria-hidden')).toBe('true');
	});

	it('AC3 takes size and stroke', async () => {
		const { svg } = await draw({ name: 'bell', size: 14, stroke: 1.5 });
		expect(svg?.getAttribute('width')).toBe('14');
		expect(svg?.getAttribute('height')).toBe('14');
		expect(svg?.getAttribute('stroke-width')).toBe('1.5');
	});

	it('AC3 the app-icon element is inline-flex, does not shrink, line height 0', async () => {
		const { host } = await draw({ name: 'x' });
		const s = getComputedStyle(host as Element);
		expect(s.display).toBe('inline-flex');
		expect(s.flexShrink).toBe('0');
		expect(['0', '0px']).toContain(s.lineHeight);
	});
});
