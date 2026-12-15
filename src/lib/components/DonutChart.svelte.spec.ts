// RISC-27 AC1 and AC3: the donut chart draws what the old app-donut-chart drew (risc-lab cba2465,
// charts.components.ts) for each recorded input set, legend labels through the old status label, and keeps
// the old inputs, colour list, markup and fixed attributes.
// Expected values: docs/cards/RISC-27-sbs/golden-ref.json. Styles are compared as the browser serialises them.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { classes, tags } from '../../test-helpers/ui';
import {
	attrs,
	chart,
	exportedColors,
	golden,
	kids,
	removeStages,
	scenarios,
	stage,
	styleAs,
	whole,
	type DonutRecord
} from '../../test-helpers/charts';

afterEach(removeStages);

const RING = { cx: '21', cy: '21', r: '15.915', fill: 'transparent', 'stroke-width': '5' };
const RING_ATTRS = ['cx', 'cy', 'r', 'fill', 'stroke-width'] as const;

async function draw(props: Record<string, unknown>) {
	const target = stage();
	await render(chart('DonutChart'), { target, props });
	const host = target.querySelector(':scope > app-donut-chart');
	const box = host?.querySelector(':scope > div.donut');
	const svg = box?.querySelector(':scope > svg');
	return { target, host, box, svg, list: box?.querySelector(':scope > ul') ?? null };
}

function read({ svg, list }: Awaited<ReturnType<typeof draw>>, r: DonutRecord) {
	return {
		width: styleAs(svg, 'width', r.size),
		height: styleAs(svg, 'height', r.size),
		total: whole(svg?.querySelector(':scope > text.donut__total')),
		caption: whole(svg?.querySelector(':scope > text.donut__caption')),
		segments: kids(svg, 'circle')
			.slice(1)
			.map((c) => ({
				stroke: c.getAttribute('stroke'),
				dasharray: c.getAttribute('stroke-dasharray'),
				dashoffset: c.getAttribute('stroke-dashoffset'),
				title: whole(c.querySelector(':scope > title'))
			})),
		legend: kids(list, 'li').map((li, i) => ({
			color: styleAs(li.querySelector(':scope > i'), 'background', r.legend[i]?.color),
			label: whole(li.querySelector(':scope > span')),
			value: whole(li.querySelector(':scope > strong')),
			text: whole(li)
		}))
	};
}

function expected(r: DonutRecord) {
	return {
		width: r.size,
		height: r.size,
		total: r.total,
		caption: r.caption,
		segments: r.segments,
		legend: r.legend
	};
}

describe('DonutChart', () => {
	it('AC1 the record holds the seven donut input sets, none of which threw', () => {
		expect(Object.keys(golden.donut)).toEqual(Object.keys(scenarios.donut));
		expect(Object.keys(golden.donut)).toHaveLength(7);
		for (const r of Object.values(golden.donut)) expect(typeof r).toBe('object');
	});

	for (const [name, props] of Object.entries(scenarios.donut)) {
		it(`AC1 "${name}": draws the old segments, total, caption and legend`, async () => {
			expect(read(await draw(props), golden.donut[name]!)).toEqual(expected(golden.donut[name]!));
		});
	}

	it('AC3 the library exports the old colour list', () => {
		expect(exportedColors()).toEqual(golden.CHART_COLORS);
	});

	it('AC3 with no inputs: the old defaults (no data, size 150, caption "total", the old colours) and the old empty markup', async () => {
		expect(golden.defaults['donut']).toEqual({ size: 150, caption: 'total', colors: golden.CHART_COLORS });
		const drawn = await draw({});
		const { target, host, box, svg, list } = drawn;
		expect(tags(target)).toEqual(['app-donut-chart']);
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['donut']);
		expect(tags(box)).toEqual(['svg', 'ul']);
		expect(classes(svg)).toEqual(['donut__svg']);
		expect(svg?.getAttribute('viewBox')).toBe('0 0 42 42');
		expect(tags(svg)).toEqual(['circle', 'text', 'text']);
		expect(attrs(svg?.querySelector('circle'), [...RING_ATTRS, 'stroke'] as const)).toEqual({ ...RING, stroke: 'var(--border)' });
		const [total, caption] = kids(svg, 'text');
		expect(classes(total)).toEqual(['donut__total']);
		expect(attrs(total, ['x', 'y'] as const)).toEqual({ x: '21', y: '21' });
		expect(classes(caption)).toEqual(['donut__caption']);
		expect(attrs(caption, ['x', 'y'] as const)).toEqual({ x: '21', y: '26.5' });
		expect(classes(list)).toEqual(['donut__legend']);
		expect(tags(list)).toEqual([]);
		expect(read(drawn, golden.donut['empty']!)).toEqual(expected(golden.donut['empty']!));
	});

	it('AC3 with data ("default colours, ten parts"): the old segment and legend markup and fixed attributes, the old colours by default', async () => {
		const { svg, list } = await draw(scenarios.donut['default colours, ten parts (colours wrap)']!);
		expect(tags(svg)).toEqual(['circle', ...Array(10).fill('circle'), 'text', 'text']);
		const segments = kids(svg, 'circle').slice(1);
		for (const c of segments) {
			expect(attrs(c, RING_ATTRS)).toEqual(RING);
			expect(tags(c)).toEqual(['title']);
		}
		expect(segments.map((c) => c.getAttribute('stroke'))).toEqual([...golden.CHART_COLORS, ...golden.CHART_COLORS.slice(0, 2)]);
		for (const li of kids(list)) {
			expect(tags(li)).toEqual(['i', 'span', 'strong']);
			expect(classes(li.querySelector('span'))).toEqual(['donut__label']);
		}
	});
});
