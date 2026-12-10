// RISC-19 AC3: the risk score draws the old app-risk-score gauge (fixture lines 102-119).
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { RiskScore } from '#lib';
import { classes, cssValue, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(RiskScore, props);
	const host = container.querySelector('app-risk-score');
	const gauge = host?.querySelector(':scope > div') as HTMLElement | null | undefined;
	return { host, gauge };
}

function expectGauge(gauge: HTMLElement | null | undefined, score: number, level: string, size: number) {
	expect(classes(gauge)).toEqual(['risk-gauge']);
	expect(gauge?.style.width).toBe(cssValue('width', `${size}px`));
	expect(gauge?.style.height).toBe(cssValue('height', `${size}px`));
	expect(gauge?.getAttribute('title')).toBe(`Risk score ${score}`);
	expect(tags(gauge)).toEqual(['svg', 'span']);
	const svg = gauge?.querySelector(':scope > svg');
	expect(svg?.getAttribute('viewBox')).toBe('0 0 36 36');
	expect(tags(svg)).toEqual(['circle', 'circle']);
	const [track, bar] = Array.from(svg?.children ?? []);
	for (const c of [track, bar]) {
		expect(c?.getAttribute('cx')).toBe('18');
		expect(c?.getAttribute('cy')).toBe('18');
		expect(c?.getAttribute('r')).toBe('15.9');
	}
	expect(classes(track)).toEqual(['risk-gauge__track']);
	expect(classes(bar)).toEqual(['risk-gauge__bar', `risk-gauge__bar--${level}`]);
	expect(bar?.getAttribute('stroke-dasharray')).toBe(`${score} 100`);
	const value = gauge?.querySelector(':scope > span') as HTMLElement | null | undefined;
	expect(classes(value)).toEqual(['risk-gauge__value']);
	expect(value?.style.fontSize).toBe(cssValue('font-size', `${size / 3.2}px`));
	expect(text(value)).toBe(String(score));
}

describe('RiskScore', () => {
	it('AC3 defaults: score 0, level low, 44px', async () => {
		const { host, gauge } = await draw();
		expect(tags(host)).toEqual(['div']);
		expectGauge(gauge, 0, 'low', 44);
	});

	it('AC3 draws the score, level and size it is given', async () => {
		const { gauge } = await draw({ score: 72, level: 'high', size: 60 });
		expectGauge(gauge, 72, 'high', 60);
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ class: 'lg' });
		expect(classes(host)).toEqual(['lg']);
	});
});
