// RISC-27 AC1 and AC3, added after Verify sent the card back: the tests of f43486e read named attributes only and
// match a style against two serialisations, so an added attribute (role="presentation" on the line chart) and a
// style the browser serialises differently from the old one (a bar list width of 0.0651239% for the old
// 0.0651238%) both passed. These tests see both, without changing the earlier ones (SA-2):
// - AC3: every element under each chart's host has exactly the attributes the old template gave it (risc-lab
//   cba2465, charts.components.ts), no more and no fewer, at rest and, for the line chart, at every recorded hover.
// - AC1: every element's whole style attribute is what the old one held: the recorded values set one by one,
//   in the old template's binding order, through the style property, as Angular's renderer set them. One way only.
// Inputs and expected values: docs/cards/RISC-27-sbs/golden-ref.json and docs/cards/RISC-27-review/golden-review.json.
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import '../../app.css';
import review from '../../../docs/cards/RISC-27-review/golden-review.json';
import {
	chart,
	golden,
	kids,
	removeStages,
	scenarios,
	stage,
	type BarListRecord,
	type BarRecord,
	type DonutRecord,
	type LineRecord
} from '../../test-helpers/charts';

afterEach(removeStages);

type Kind = 'line' | 'bar' | 'donut' | 'barList';

const HOST: Record<Kind, string> = {
	line: 'app-line-chart',
	bar: 'app-bar-chart',
	donut: 'app-donut-chart',
	barList: 'app-bar-list'
};

const COMPONENT = { line: 'LineChart', bar: 'BarChart', donut: 'DonutChart', barList: 'BarList' } as const;

// The attributes each element of the old templates carries, static and bound ([attr.x], [style.x], class).
// Keyed by tag, then class. `style` is listed where the old template binds a style; it is expected only when a
// bound style holds a value (Angular writes no style attribute when every bound value is null or undefined).
const OLD: Record<Kind, Record<string, string[]>> = {
	line: {
		'app-line-chart': [],
		'div.chart': ['class'],
		'svg.chart__svg': ['class', 'preserveAspectRatio', 'style', 'viewBox'],
		'g.chart__grid': ['class'],
		line: ['x1', 'x2', 'y1', 'y2'],
		'path.chart__area': ['class', 'd', 'style'],
		'path.chart__line': ['class', 'd', 'style'],
		g: [],
		'line.chart__cursor': ['class', 'x1', 'x2', 'y1', 'y2'],
		'circle.chart__dot': ['class', 'cx', 'cy', 'r', 'style'],
		'text.chart__tick': ['class', 'x', 'y'],
		'text.chart__label': ['class', 'text-anchor', 'x', 'y'],
		'div.chart__tooltip': ['class', 'style'],
		strong: [],
		br: [],
		span: []
	},
	bar: {
		'app-bar-chart': [],
		'div.chart': ['class'],
		'div.chart__legend': ['class'],
		span: [],
		i: ['style'],
		'svg.chart__svg': ['class', 'preserveAspectRatio', 'style', 'viewBox'],
		'g.chart__grid': ['class'],
		line: ['x1', 'x2', 'y1', 'y2'],
		'rect.chart__bar': ['class', 'height', 'rx', 'style', 'width', 'x', 'y'],
		title: [],
		'text.chart__label': ['class', 'text-anchor', 'x', 'y']
	},
	donut: {
		'app-donut-chart': [],
		'div.donut': ['class'],
		'svg.donut__svg': ['class', 'style', 'viewBox'],
		circle: ['cx', 'cy', 'fill', 'r', 'stroke', 'stroke-width'],
		'circle(segment)': ['cx', 'cy', 'fill', 'r', 'stroke', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-width'],
		title: [],
		'text.donut__total': ['class', 'x', 'y'],
		'text.donut__caption': ['class', 'x', 'y'],
		'ul.donut__legend': ['class'],
		li: [],
		i: ['style'],
		'span.donut__label': ['class'],
		strong: []
	},
	barList: {
		'app-bar-list': [],
		'ul.bar-list': ['class'],
		li: [],
		'div.bar-list__row': ['class'],
		span: [],
		strong: [],
		'div.bar-list__track': ['class'],
		'div.bar-list__fill': ['class', 'style']
	}
};

/** The old template's key for an element: tag and class; a donut circle with a title is a segment. */
function keyOf(kind: Kind, el: Element): string {
	const tag = el.tagName.toLowerCase();
	if (kind === 'donut' && tag === 'circle' && el.querySelector(':scope > title')) return 'circle(segment)';
	const cls = el.getAttribute('class');
	return cls ? `${tag}.${cls}` : tag;
}

/** The whole style attribute the old renderer left: each recorded value set through the style property, in order. */
function oldStyle(pairs: [string, string | undefined][]): string | null {
	const probe = document.createElement('div');
	for (const [property, value] of pairs) if (value !== undefined && value !== null) probe.style.setProperty(property, value);
	return probe.getAttribute('style');
}

/** Every element from the host down, in document order. */
function walk(host: Element): Element[] {
	return [host, ...Array.from(host.querySelectorAll('*'))];
}

/** Each element's attribute names, sorted, beside the old template's. */
function attributeReport(kind: Kind, host: Element) {
	return walk(host).map((el) => {
		const key = keyOf(kind, el);
		const old = OLD[kind][key];
		const drawn = el.getAttributeNames().sort();
		// Whether a bound style is present at all is the AC1 tests' to judge; here only an unbound one is an error.
		const expected = old ? old.filter((a) => a !== 'style' || el.hasAttribute('style')) : ['(no such element in the old template)'];
		return { element: key, attributes: drawn, old: expected.slice().sort() };
	});
}

function sameAttributes(kind: Kind, host: Element) {
	const report = attributeReport(kind, host);
	expect(report.map((r) => ({ element: r.element, attributes: r.attributes }))).toEqual(
		report.map((r) => ({ element: r.element, attributes: r.old }))
	);
}

/** The drawn style attribute of each styled element, beside the old renderer's for the recorded values. */
function styleReport(cases: [Element | null | undefined, [string, string | undefined][]][]) {
	return {
		drawn: cases.map(([el]) => el?.getAttribute('style') ?? null),
		old: cases.map(([, pairs]) => oldStyle(pairs))
	};
}

async function draw(kind: Kind, props: Record<string, unknown>) {
	const target = stage();
	await render(chart(COMPONENT[kind]), { target, props });
	const host = target.querySelector(`:scope > ${HOST[kind]}`);
	expect(host, `${HOST[kind]} is drawn`).not.toBeNull();
	return host as Element;
}

const reviewSets = review as unknown as {
	line: Record<string, LineRecord & { inputs: Record<string, unknown> }>;
	bar: Record<string, BarRecord & { inputs: Record<string, unknown> }>;
	barList: Record<string, BarListRecord & { inputs: Record<string, unknown> }>;
};

function sets<R>(kind: 'line' | 'bar' | 'donut' | 'barList'): [string, Record<string, unknown>, R][] {
	const out: [string, Record<string, unknown>, R][] = [];
	for (const [name, r] of Object.entries(golden[kind] as Record<string, R>)) out.push([name, scenarios[kind][name]!, r]);
	const more = (reviewSets as unknown as Record<string, Record<string, R & { inputs: Record<string, unknown> }>>)[kind] ?? {};
	for (const [name, r] of Object.entries(more)) out.push([`review: ${name}`, r.inputs, r]);
	return out;
}

function moveTo(svg: SVGSVGElement, position: number) {
	const rect = svg.getBoundingClientRect();
	flushSync(() => {
		svg.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + position, clientY: rect.top + 50 }));
	});
}

function lineStyles(host: Element, r: LineRecord, tooltipLeft?: string) {
	const svg = host.querySelector('svg.chart__svg');
	const cases: [Element | null | undefined, [string, string | undefined][]][] = [
		[svg, [['height', r.height]]],
		[svg?.querySelector(':scope > path.chart__area'), [['fill', r.color]]],
		[svg?.querySelector(':scope > path.chart__line'), [['stroke', r.color]]]
	];
	if (tooltipLeft !== undefined) {
		cases.push([svg?.querySelector('circle.chart__dot'), [['fill', r.color]]]);
		cases.push([host.querySelector('div.chart__tooltip'), [['left', tooltipLeft]]]);
	}
	return styleReport(cases);
}

describe('LineChart, exactly the old attributes and styles', () => {
	for (const [name, props, r] of sets<LineRecord>('line')) {
		it(`AC3 "${name}": every element has exactly the old template's attributes, at rest and at each recorded hover`, async () => {
			const host = await draw('line', props);
			sameAttributes('line', host);
			const svg = host.querySelector('svg.chart__svg') as SVGSVGElement;
			for (const position of Object.keys(r.hover)) {
				moveTo(svg, Number(position));
				sameAttributes('line', host);
			}
		});

		it(`AC1 "${name}": every style attribute is the old renderer's, at rest and at each recorded hover`, async () => {
			const host = await draw('line', props);
			const atRest = lineStyles(host, r);
			expect(atRest.drawn).toEqual(atRest.old);
			const svg = host.querySelector('svg.chart__svg') as SVGSVGElement;
			for (const [position, h] of Object.entries(r.hover)) {
				moveTo(svg, Number(position));
				const hovered = lineStyles(host, r, h.tooltipLeft);
				expect(hovered.drawn, `hover at ${position}`).toEqual(hovered.old);
			}
		});
	}
});

describe('BarChart, exactly the old attributes and styles', () => {
	for (const [name, props, r] of sets<BarRecord>('bar')) {
		it(`AC3 "${name}": every element has exactly the old template's attributes`, async () => {
			sameAttributes('bar', await draw('bar', props));
		});

		it(`AC1 "${name}": every style attribute is the old renderer's`, async () => {
			const host = await draw('bar', props);
			const legend = kids(host.querySelector('div.chart__legend'), 'span').map((s) => s.querySelector(':scope > i'));
			const bars = Array.from(host.querySelectorAll('rect.chart__bar'));
			const cases: [Element | null | undefined, [string, string | undefined][]][] = [
				...(r.legend ?? []).map((l, k): [Element | null | undefined, [string, string | undefined][]] => [legend[k], [['background', l.color]]]),
				[host.querySelector('svg.chart__svg'), [['height', r.height]]],
				...r.groups
					.flatMap((g) => g.bars)
					.map((b, k): [Element | null | undefined, [string, string | undefined][]] => [bars[k], [['fill', b.fill]]])
			];
			expect(legend).toHaveLength((r.legend ?? []).length);
			expect(bars).toHaveLength(r.groups.flatMap((g) => g.bars).length);
			const s = styleReport(cases);
			expect(s.drawn).toEqual(s.old);
		});
	}
});

describe('DonutChart, exactly the old attributes and styles', () => {
	for (const [name, props, r] of sets<DonutRecord>('donut')) {
		it(`AC3 "${name}": every element has exactly the old template's attributes`, async () => {
			sameAttributes('donut', await draw('donut', props));
		});

		it(`AC1 "${name}": every style attribute is the old renderer's`, async () => {
			const host = await draw('donut', props);
			const items = kids(host.querySelector('ul.donut__legend'), 'li').map((li) => li.querySelector(':scope > i'));
			expect(items).toHaveLength(r.legend.length);
			const s = styleReport([
				[
					host.querySelector('svg.donut__svg'),
					[
						['width', r.size],
						['height', r.size]
					]
				],
				...r.legend.map((l, k): [Element | null | undefined, [string, string | undefined][]] => [items[k], [['background', l.color]]])
			]);
			expect(s.drawn).toEqual(s.old);
		});
	}
});

describe('BarList, exactly the old attributes and styles', () => {
	for (const [name, props, r] of sets<BarListRecord>('barList')) {
		it(`AC3 "${name}": every element has exactly the old template's attributes`, async () => {
			sameAttributes('barList', await draw('barList', props));
		});

		it(`AC1 "${name}": every style attribute is the old renderer's`, async () => {
			const host = await draw('barList', props);
			const fills = Array.from(host.querySelectorAll('div.bar-list__fill'));
			expect(fills).toHaveLength(r.rows.length);
			const s = styleReport(
				r.rows.map((row, k): [Element | null | undefined, [string, string | undefined][]] => [
					fills[k],
					[
						['width', row.width],
						['background', row.background]
					]
				])
			);
			expect(s.drawn).toEqual(s.old);
		});
	}
});
