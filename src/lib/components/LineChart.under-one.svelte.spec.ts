// RISC-27 AC1 and AC2, added after the second blind review: the line chart draws and hovers as the old
// app-line-chart did (risc-lab cba2465, charts.components.ts) when every value lies between 0 and 1. No set of
// the first record did, so an axis floor of 0 in place of the old Math.max(..., 1) still passed. Expected values:
// docs/cards/RISC-27-review/golden-review.json, written by characterise-review.mjs from the old component.
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
// The app's global stylesheet, as on a page: .chart__svg is 100% wide, so the SVG takes the 600 px box.
import '../../app.css';
import review from '../../../docs/cards/RISC-27-review/golden-review.json';
import { attrs, chart, kids, removeStages, stage, styleAs, whole, type LineRecord, type Point } from '../../test-helpers/charts';

afterEach(removeStages);

const sets = review.line as unknown as Record<string, LineRecord & { inputs: Record<string, unknown> }>;

function parts(target: HTMLElement) {
	const box = target.querySelector(':scope > app-line-chart > div.chart');
	const svg = box?.querySelector(':scope > svg') as SVGSVGElement | null | undefined;
	return {
		box,
		svg,
		grid: svg?.querySelector(':scope > g.chart__grid'),
		area: svg?.querySelector(':scope > path.chart__area'),
		line: svg?.querySelector(':scope > path.chart__line'),
		cursor: svg?.querySelector('.chart__cursor') ?? null,
		dot: svg?.querySelector('.chart__dot') ?? null,
		tooltip: box?.querySelector('.chart__tooltip') ?? null
	};
}

function read(target: HTMLElement, r: LineRecord) {
	const { svg, grid, area, line } = parts(target);
	return {
		viewBox: svg?.getAttribute('viewBox') ?? null,
		height: styleAs(svg, 'height', r.height),
		areaFill: styleAs(area, 'fill', r.color),
		lineStroke: styleAs(line, 'stroke', r.color),
		grid: kids(grid, 'line').map((l) => attrs(l, ['x1', 'x2', 'y1', 'y2'] as const)),
		area: area?.getAttribute('d') ?? null,
		line: line?.getAttribute('d') ?? null,
		ticks: kids(svg, 'text.chart__tick').map((t) => ({ y: t.getAttribute('y'), text: whole(t) })),
		labels: kids(svg, 'text.chart__label').map((t) => ({ x: t.getAttribute('x'), y: t.getAttribute('y'), text: whole(t) }))
	};
}

function readHover(target: HTMLElement, recordedLeft: string) {
	const { cursor, dot, tooltip } = parts(target);
	return {
		cursorX: cursor?.getAttribute('x1') ?? null,
		dotCx: dot?.getAttribute('cx') ?? null,
		dotCy: dot?.getAttribute('cy') ?? null,
		tooltipLeft: styleAs(tooltip, 'left', recordedLeft),
		tooltipValue: whole(tooltip?.querySelector(':scope > strong')),
		tooltipLabel: whole(tooltip?.querySelector(':scope > span')),
		tooltipText: whole(tooltip)
	};
}

describe('LineChart, every value under one', () => {
	it('AC1 the review record holds two line chart sets whose every value is between 0 and 1', () => {
		expect(Object.keys(sets)).toHaveLength(2);
		for (const r of Object.values(sets)) {
			for (const d of r.inputs['data'] as Point[]) expect(d.value > 0 && d.value < 1).toBe(true);
		}
	});

	for (const [name, r] of Object.entries(sets)) {
		it(`AC1 "${name}": draws the old grid, area, line, ticks and labels`, async () => {
			const target = stage();
			await render(chart('LineChart'), { target, props: r.inputs });
			expect(read(target, r)).toEqual({
				viewBox: r.viewBox,
				height: r.height,
				areaFill: r.color,
				lineStroke: r.color,
				grid: r.grid,
				area: r.area,
				line: r.line,
				ticks: r.ticks,
				labels: r.labels
			});
		});

		it(`AC2 "${name}": at each recorded mouse position the cursor, dot and tooltip match`, async () => {
			const target = stage();
			await render(chart('LineChart'), { target, props: r.inputs });
			const svg = parts(target).svg!;
			for (const [position, h] of Object.entries(r.hover)) {
				const rect = svg.getBoundingClientRect();
				flushSync(() => {
					svg.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + Number(position), clientY: rect.top + 50 }));
				});
				expect({ position, ...readHover(target, h.tooltipLeft) }).toEqual({
					position,
					cursorX: h.cursorX,
					dotCx: h.dotCx,
					dotCy: h.dotCy,
					tooltipLeft: h.tooltipLeft,
					tooltipValue: h.tooltipValue,
					tooltipLabel: h.tooltipLabel,
					tooltipText: h.tooltipText
				});
			}
		});
	}
});
