// RISC-27 AC1 and AC3: the bar chart draws what the old app-bar-chart drew (risc-lab cba2465,
// charts.components.ts) for each recorded input set, and keeps the old inputs, markup and fixed attributes.
// Expected values: docs/cards/RISC-27-sbs/golden-ref.json. Styles are compared as the browser serialises them.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { classes, tags } from '../../test-helpers/ui';
import { attrs, chart, golden, kids, removeStages, scenarios, stage, styleAs, whole, type BarRecord } from '../../test-helpers/charts';

afterEach(removeStages);

async function draw(props: Record<string, unknown>) {
	const target = stage();
	await render(chart('BarChart'), { target, props });
	const host = target.querySelector(':scope > app-bar-chart');
	const box = host?.querySelector(':scope > div.chart');
	const svg = box?.querySelector(':scope > svg');
	return { target, host, box, svg, legend: box?.querySelector(':scope > .chart__legend') ?? null };
}

function read({ svg, legend }: Awaited<ReturnType<typeof draw>>, r: BarRecord) {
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

function expected(r: BarRecord) {
	return {
		viewBox: r.viewBox,
		height: r.height,
		legend: r.legend ? r.legend.map((l) => ({ color: l.color, text: l.text })) : null,
		grid: r.grid,
		bars: r.groups.flatMap((g) => g.bars.map((b) => ({ x: b.x, y: b.y, width: b.width, height: b.height, fill: b.fill, title: b.title }))),
		labels: r.groups.map((g) => g.label)
	};
}

describe('BarChart', () => {
	it('AC1 the record holds the nine bar chart input sets, none of which threw', () => {
		expect(Object.keys(golden.bar)).toEqual(Object.keys(scenarios.bar));
		expect(Object.keys(golden.bar)).toHaveLength(9);
		for (const r of Object.values(golden.bar)) expect(typeof r).toBe('object');
	});

	for (const [name, props] of Object.entries(scenarios.bar)) {
		it(`AC1 "${name}": draws the old legend, grid, bars with their titles, and labels`, async () => {
			const drawn = await draw(props);
			expect(read(drawn, golden.bar[name]!)).toEqual(expected(golden.bar[name]!));
			// The legend's names are the series names, whole.
			const legend = golden.bar[name]!.legend;
			if (legend) expect(legend.map((l) => l.text)).toEqual(legend.map((l) => l.name));
		});
	}

	it('AC3 with no inputs: the old defaults (no labels or series, height 200, not money) and the old empty markup', async () => {
		expect(golden.defaults['bar']).toEqual({ height: 200, money: false });
		const drawn = await draw({});
		const { target, host, box, svg } = drawn;
		expect(tags(target)).toEqual(['app-bar-chart']);
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['chart']);
		expect(tags(box)).toEqual(['svg']);
		expect(classes(svg)).toEqual(['chart__svg']);
		expect(attrs(svg, ['viewBox', 'preserveAspectRatio'] as const)).toEqual({ viewBox: '0 0 600 200', preserveAspectRatio: 'none' });
		expect(tags(svg)).toEqual(['g']);
		expect(classes(svg?.querySelector('g'))).toEqual(['chart__grid']);
		expect(tags(svg?.querySelector('g'))).toEqual(['line', 'line', 'line']);
		expect(read(drawn, golden.bar['empty']!)).toEqual(expected(golden.bar['empty']!));
	});

	it('AC3 with three series ("three series"): the old legend, bar and label markup and fixed attributes; not money by default', async () => {
		const drawn = await draw(scenarios.bar['three series']!);
		const { box, svg, legend } = drawn;
		expect(tags(box)).toEqual(['div', 'svg']);
		expect(classes(legend)).toEqual(['chart__legend']);
		expect(tags(legend)).toEqual(['span', 'span', 'span']);
		for (const s of kids(legend)) expect(tags(s)).toEqual(['i']);
		// Per label: one bar per series, then the label.
		expect(tags(svg)).toEqual(['g', 'rect', 'rect', 'rect', 'text', 'rect', 'rect', 'rect', 'text']);
		for (const r of kids(svg, 'rect')) {
			expect(classes(r)).toEqual(['chart__bar']);
			expect(r.getAttribute('rx')).toBe('3');
			expect(tags(r)).toEqual(['title']);
		}
		for (const t of kids(svg, 'text')) {
			expect(classes(t)).toEqual(['chart__label']);
			expect(t.getAttribute('text-anchor')).toBe('middle');
		}
		for (const l of kids(svg?.querySelector('g.chart__grid'), 'line')) expect(l.getAttribute('x1')).toBe('0');
		// Not money: the value as String() writes it.
		expect(whole(svg?.querySelector('rect > title'))).toBe('x · Q1: 1');
	});
});
