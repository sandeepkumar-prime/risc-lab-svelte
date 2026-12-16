// RISC-27 AC1, added after the second blind review: the bar chart draws what the old app-bar-chart drew (risc-lab
// cba2465, charts.components.ts) when every value lies between 0 and 1. No set of the first record did, so an axis
// floor of 0 in place of the old Math.max(1, ...) still passed. Expected values:
// docs/cards/RISC-27-review/golden-review.json, written by characterise-review.mjs from the old component.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import review from '../../../docs/cards/RISC-27-review/golden-review.json';
import { attrs, chart, kids, removeStages, stage, styleAs, whole, type BarRecord } from '../../test-helpers/charts';

afterEach(removeStages);

type Inputs = { labels: string[]; series: { values: number[] }[] };
const sets = review.bar as unknown as Record<string, BarRecord & { inputs: Inputs }>;

async function read(props: Record<string, unknown>, r: BarRecord) {
	const target = stage();
	await render(chart('BarChart'), { target, props });
	const box = target.querySelector(':scope > app-bar-chart > div.chart');
	const svg = box?.querySelector(':scope > svg');
	const legend = box?.querySelector(':scope > .chart__legend') ?? null;
	const bars = r.groups.flatMap((g) => g.bars);
	return {
		viewBox: svg?.getAttribute('viewBox') ?? null,
		height: styleAs(svg, 'height', r.height),
		legend: legend
			? kids(legend, 'span').map((s, i) => ({ color: styleAs(s.querySelector(':scope > i'), 'background', r.legend?.[i]?.color), text: whole(s) }))
			: null,
		grid: kids(svg?.querySelector(':scope > g.chart__grid'), 'line').map((l) => attrs(l, ['x1', 'x2', 'y1', 'y2'] as const)),
		bars: kids(svg, 'rect').map((rect, i) => ({
			...attrs(rect, ['x', 'y', 'width', 'height'] as const),
			fill: styleAs(rect, 'fill', bars[i]?.fill),
			title: whole(rect.querySelector(':scope > title'))
		})),
		labels: kids(svg, 'text').map((t) => ({ x: t.getAttribute('x'), y: t.getAttribute('y'), text: whole(t) }))
	};
}

describe('BarChart, every value under one', () => {
	it('AC1 the review record holds two bar chart sets whose every value is between 0 and 1', () => {
		expect(Object.keys(sets)).toHaveLength(2);
		for (const r of Object.values(sets)) {
			for (const s of r.inputs.series) for (const v of s.values) expect(v > 0 && v < 1).toBe(true);
		}
	});

	for (const [name, r] of Object.entries(sets)) {
		it(`AC1 "${name}": draws the old legend, grid, bars with their titles, and labels`, async () => {
			expect(await read(r.inputs, r)).toEqual({
				viewBox: r.viewBox,
				height: r.height,
				legend: r.legend ? r.legend.map((l) => ({ color: l.color, text: l.text })) : null,
				grid: r.grid,
				bars: r.groups.flatMap((g) => g.bars.map((b) => ({ x: b.x, y: b.y, width: b.width, height: b.height, fill: b.fill, title: b.title }))),
				labels: r.groups.map((g) => g.label)
			});
		});
	}
});
