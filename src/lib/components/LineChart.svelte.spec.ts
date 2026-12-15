// RISC-27 AC1, AC2, AC3 and AC7: the line chart draws what the old app-line-chart drew (risc-lab cba2465,
// charts.components.ts) for each recorded input set, hovers as it did at the six recorded mouse positions,
// keeps the old inputs, markup and fixed attributes, and draws no hover for a point that does not exist.
// Expected values: docs/cards/RISC-27-sbs/golden-ref.json. Styles are compared as the browser serialises them.
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
// The app's global stylesheet (RISC-14), as on a page: .chart__svg is 100% wide, so the SVG takes the 600 px box.
import '../../app.css';
import { classes, tags } from '../../test-helpers/ui';
import {
	attrs,
	chart,
	golden,
	kids,
	removeStages,
	scenarios,
	stage,
	styleAs,
	whole,
	type LineRecord,
	type Point
} from '../../test-helpers/charts';

afterEach(removeStages);

async function draw(props: Record<string, unknown>) {
	const target = stage();
	const result = await render(chart('LineChart'), { target, props });
	return { target, ...result };
}

function parts(target: HTMLElement) {
	const host = target.querySelector(':scope > app-line-chart');
	const box = host?.querySelector(':scope > div.chart');
	const svg = box?.querySelector(':scope > svg') as SVGSVGElement | null | undefined;
	return {
		host,
		box,
		svg,
		grid: svg?.querySelector(':scope > g.chart__grid'),
		area: svg?.querySelector(':scope > path.chart__area'),
		line: svg?.querySelector(':scope > path.chart__line'),
		cursor: svg?.querySelector('.chart__cursor') ?? null,
		dot: svg?.querySelector('.chart__dot') ?? null,
		hoverGroup: kids(svg, 'g:not(.chart__grid)')[0] ?? null,
		tooltip: box?.querySelector('.chart__tooltip') ?? null
	};
}

/** What the chart draws, in the record's shape (hover apart); styles through styleAs against the record. */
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

function expected(r: LineRecord) {
	return {
		viewBox: r.viewBox,
		height: r.height,
		areaFill: r.color,
		lineStroke: r.color,
		grid: r.grid,
		area: r.area,
		line: r.line,
		ticks: r.ticks,
		labels: r.labels
	};
}

/** Moves the mouse over the SVG at the recorded position, measured from the SVG's left edge. */
function moveTo(svg: SVGSVGElement, position: number) {
	const rect = svg.getBoundingClientRect();
	flushSync(() => {
		svg.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + position, clientY: rect.top + 50 }));
	});
}

function leave(box: Element) {
	flushSync(() => {
		box.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
	});
}

/** The hover drawing, in the record's shape. */
function readHover(target: HTMLElement, recordedLeft?: string) {
	const { cursor, dot, tooltip } = parts(target);
	return {
		cursorX: cursor?.getAttribute('x1') ?? null,
		cursorX2: cursor?.getAttribute('x2') ?? null,
		dotCx: dot?.getAttribute('cx') ?? null,
		dotCy: dot?.getAttribute('cy') ?? null,
		tooltipLeft: styleAs(tooltip, 'left', recordedLeft),
		tooltipValue: whole(tooltip?.querySelector(':scope > strong')),
		tooltipLabel: whole(tooltip?.querySelector(':scope > span')),
		tooltipText: whole(tooltip)
	};
}

function nothingHovered(target: HTMLElement) {
	const { cursor, dot, tooltip, hoverGroup } = parts(target);
	return { cursor, dot, tooltip, hoverGroup };
}
const NOTHING = { cursor: null, dot: null, tooltip: null, hoverGroup: null };

/** Collects errors the page reports (an event handler or an update that throws) while a test runs. */
function watchErrors() {
	const errors: string[] = [];
	const onError = (e: ErrorEvent) => errors.push(String(e.message));
	const onRejection = (e: PromiseRejectionEvent) => errors.push(String(e.reason));
	window.addEventListener('error', onError);
	window.addEventListener('unhandledrejection', onRejection);
	return {
		errors,
		stop: () => {
			window.removeEventListener('error', onError);
			window.removeEventListener('unhandledrejection', onRejection);
		}
	};
}

describe('LineChart', () => {
	it('AC1 the record holds the eleven line chart input sets, none of which threw', () => {
		expect(Object.keys(golden.line)).toEqual(Object.keys(scenarios.line));
		expect(Object.keys(golden.line)).toHaveLength(11);
		for (const r of Object.values(golden.line)) expect(typeof r).toBe('object');
	});

	for (const [name, props] of Object.entries(scenarios.line)) {
		it(`AC1 "${name}": draws the old grid, area, line, ticks and labels`, async () => {
			const { target } = await draw(props);
			expect(read(target, golden.line[name]!)).toEqual(expected(golden.line[name]!));
		});
	}

	for (const [name, props] of Object.entries(scenarios.line)) {
		const hover = golden.line[name]!.hover;
		if (!Object.keys(hover).length) continue;
		it(`AC2 "${name}": at each recorded mouse position the cursor, dot and tooltip match; leaving hides them`, async () => {
			const { target } = await draw(props);
			const { svg, box } = parts(target);
			expect(svg?.getBoundingClientRect().width).toBe(600);
			// Off the page's left edge, so a chart that ignored the SVG's left would hover the wrong point; whole
			// pixels, as a MouseEvent's clientX is.
			const left = svg?.getBoundingClientRect().left ?? 0;
			expect(left).toBeGreaterThanOrEqual(40);
			expect(Number.isInteger(left)).toBe(true);
			expect(nothingHovered(target)).toEqual(NOTHING);
			const data = props.data as Point[];
			for (const [position, h] of Object.entries(hover)) {
				// The old index is compared through the tooltip's label: the record's index names this datum.
				expect(data[h.index]?.label, `record at ${position}`).toBe(h.tooltipLabel);
				moveTo(svg!, Number(position));
				expect({ position, ...readHover(target, h.tooltipLeft) }).toEqual({
					position,
					cursorX: h.cursorX,
					cursorX2: h.cursorX,
					dotCx: h.dotCx,
					dotCy: h.dotCy,
					tooltipLeft: h.tooltipLeft,
					tooltipValue: h.tooltipValue,
					tooltipLabel: h.tooltipLabel,
					tooltipText: h.tooltipText
				});
			}
			leave(box!);
			expect(nothingHovered(target)).toEqual(NOTHING);
		});
	}

	it('AC3 with no inputs: the old defaults (no data, height 220, colour #4f46e5, no unit) and the old empty markup', async () => {
		expect(golden.defaults['line']).toEqual({ height: 220, color: '#4f46e5', unit: '' });
		const { target } = await draw({});
		const { host, box, svg, grid, area, line } = parts(target);
		expect(tags(target)).toEqual(['app-line-chart']);
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['chart']);
		expect(tags(box)).toEqual(['svg']);
		expect(classes(svg)).toEqual(['chart__svg']);
		expect(attrs(svg, ['viewBox', 'preserveAspectRatio'] as const)).toEqual({ viewBox: '0 0 600 220', preserveAspectRatio: 'none' });
		expect(styleAs(svg, 'height', '220px')).toBe('220px');
		expect(tags(svg)).toEqual(['g', 'path', 'path', 'text', 'text', 'text']);
		expect(tags(grid)).toEqual(['line', 'line', 'line']);
		expect(classes(area)).toEqual(['chart__area']);
		expect(classes(line)).toEqual(['chart__line']);
		expect(styleAs(area, 'fill', '#4f46e5')).toBe('#4f46e5');
		expect(styleAs(line, 'stroke', '#4f46e5')).toBe('#4f46e5');
		for (const t of kids(svg, 'text')) {
			expect(classes(t)).toEqual(['chart__tick']);
			expect(t.getAttribute('x')).toBe('2');
		}
		expect(read(target, golden.line['empty']!)).toEqual(expected(golden.line['empty']!));
	});

	it('AC3 with data and a hover ("height, colour and unit set"): the old label, cursor, dot and tooltip markup and fixed attributes', async () => {
		const record = golden.line['height, colour and unit set']!;
		const { target } = await draw(scenarios.line['height, colour and unit set']!);
		const { svg } = parts(target);
		expect(styleAs(svg, 'height', '160px')).toBe('160px');
		for (const t of kids(svg, 'text.chart__label')) {
			expect(classes(t)).toEqual(['chart__label']);
			expect(t.getAttribute('text-anchor')).toBe('middle');
		}
		moveTo(svg!, 300);
		const { box, hoverGroup, cursor, dot, tooltip } = parts(target);
		const texts = [...record.ticks, ...record.labels].map(() => 'text');
		expect(tags(svg)).toEqual(['g', 'path', 'path', 'g', ...texts]);
		expect(tags(hoverGroup)).toEqual(['line', 'circle']);
		expect(classes(cursor)).toEqual(['chart__cursor']);
		expect(attrs(cursor, ['y1', 'y2'] as const)).toEqual({ y1: '6', y2: '198' });
		expect(classes(dot)).toEqual(['chart__dot']);
		expect(dot?.getAttribute('r')).toBe('4');
		expect(styleAs(dot, 'fill', '#10b981')).toBe('#10b981');
		expect(tags(box)).toEqual(['svg', 'div']);
		expect(classes(tooltip)).toEqual(['chart__tooltip']);
		expect(tags(tooltip)).toEqual(['strong', 'br', 'span']);
		expect(whole(tooltip)).toBe(record.hover['300']!.tooltipText);
	});

	it('AC7 hovering a chart with no data draws no cursor, dot or tooltip and raises no error', async () => {
		const watch = watchErrors();
		try {
			const { target, rerender } = await draw({ data: [] });
			const { svg, box } = parts(target);
			for (const position of [0, 28, 300, 600]) {
				expect(() => moveTo(svg!, position)).not.toThrow();
				expect(nothingHovered(target)).toEqual(NOTHING);
			}
			leave(box!);
			// The chart still updates: given data, it draws and hovers as recorded.
			const props = scenarios.line['7 days, label every point']!;
			await rerender(props);
			expect(read(target, golden.line['7 days, label every point']!)).toEqual(expected(golden.line['7 days, label every point']!));
			moveTo(parts(target).svg!, 300);
			expect(readHover(target).tooltipLabel).toBe(golden.line['7 days, label every point']!.hover['300']!.tooltipLabel);
			await new Promise((r) => setTimeout(r, 50));
			expect(watch.errors).toEqual([]);
		} finally {
			watch.stop();
		}
	});

	it('AC7 when the data shrinks under the hover, no cursor, dot or tooltip is drawn and no error is raised', async () => {
		const watch = watchErrors();
		try {
			const before = scenarios.line['dashboard 30 days, unit alerts']!;
			const { target, rerender } = await draw(before);
			moveTo(parts(target).svg!, 599);
			expect(readHover(target).tooltipLabel).toBe(golden.line['dashboard 30 days, unit alerts']!.hover['599']!.tooltipLabel);
			// The same chart given seven points, the unit set back to the default (the recorded "7 days" set).
			const after = scenarios.line['7 days, label every point']!;
			await rerender({ unit: '', ...after });
			flushSync();
			expect(nothingHovered(target)).toEqual(NOTHING);
			// The chart still updates: it draws the new data as recorded, and hovers again.
			expect(read(target, golden.line['7 days, label every point']!)).toEqual(expected(golden.line['7 days, label every point']!));
			moveTo(parts(target).svg!, 100);
			expect(readHover(target).tooltipLabel).toBe(golden.line['7 days, label every point']!.hover['100']!.tooltipLabel);
			await new Promise((r) => setTimeout(r, 50));
			expect(watch.errors).toEqual([]);
		} finally {
			watch.stop();
		}
	});
});
