// RISC-27 AC1 and AC3: the bar list draws what the old app-bar-list drew (risc-lab cba2465,
// charts.components.ts) for each recorded input set, labels through the old status label and money through the
// old compact money pipe, and keeps the old inputs, colour list and markup.
// Expected values: docs/cards/RISC-27-sbs/golden-ref.json. Styles are compared as the browser serialises them.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { classes, tags } from '../../test-helpers/ui';
import { chart, exportedColors, golden, kids, removeStages, scenarios, stage, styleAs, whole, type BarListRecord } from '../../test-helpers/charts';

afterEach(removeStages);

async function draw(props: Record<string, unknown>) {
	const target = stage();
	await render(chart('BarList'), { target, props });
	const host = target.querySelector(':scope > app-bar-list');
	return { target, host, list: host?.querySelector(':scope > ul') ?? null };
}

function read({ list }: Awaited<ReturnType<typeof draw>>, r: BarListRecord) {
	return {
		rows: kids(list, 'li').map((li, i) => {
			const row = li.querySelector(':scope > .bar-list__row');
			const fill = li.querySelector(':scope > .bar-list__track > .bar-list__fill');
			return {
				label: whole(row?.querySelector(':scope > span')),
				value: whole(row?.querySelector(':scope > strong')),
				rowText: whole(row),
				width: styleAs(fill, 'width', r.rows[i]?.width),
				background: styleAs(fill, 'background', r.rows[i]?.background)
			};
		})
	};
}

function expected(r: BarListRecord) {
	return {
		rows: r.rows
	};
}

describe('BarList', () => {
	it('AC1 the record holds the eight bar list input sets, none of which threw', () => {
		expect(Object.keys(golden.barList)).toEqual(Object.keys(scenarios.barList));
		expect(Object.keys(golden.barList)).toHaveLength(8);
		for (const r of Object.values(golden.barList)) expect(typeof r).toBe('object');
	});

	for (const [name, props] of Object.entries(scenarios.barList)) {
		it(`AC1 "${name}": draws the old rows, their whole text, and the bars' widths and colours`, async () => {
			expect(read(await draw(props), golden.barList[name]!)).toEqual(expected(golden.barList[name]!));
		});
	}

	it('AC3 the library exports the old colour list', () => {
		expect(exportedColors()).toEqual(golden.CHART_COLORS);
	});

	it('AC3 with no inputs: the old defaults (no data, not money, the old colours) and the old empty markup', async () => {
		expect(golden.defaults['barList']).toEqual({ money: false, colors: golden.CHART_COLORS });
		const drawn = await draw({});
		expect(tags(drawn.target)).toEqual(['app-bar-list']);
		expect(tags(drawn.host)).toEqual(['ul']);
		expect(classes(drawn.list)).toEqual(['bar-list']);
		expect(tags(drawn.list)).toEqual([]);
		expect(read(drawn, golden.barList['empty']!)).toEqual(expected(golden.barList['empty']!));
	});

	it('AC3 with data ("nine rows (colours wrap)"): the old row, track and fill markup; not money and the old colours by default', async () => {
		const drawn = await draw(scenarios.barList['nine rows (colours wrap)']!);
		const items = kids(drawn.list);
		expect(items.map((li) => tags(li))).toEqual(Array.from({ length: 9 }, () => ['div', 'div']));
		for (const li of items) {
			const [row, track] = kids(li);
			expect(classes(row)).toEqual(['bar-list__row']);
			expect(tags(row)).toEqual(['span', 'strong']);
			expect(classes(track)).toEqual(['bar-list__track']);
			expect(tags(track)).toEqual(['div']);
			expect(classes(track?.firstElementChild)).toEqual(['bar-list__fill']);
		}
		// Not money: the value as written; the colours wrap after the eighth.
		const record = golden.barList['nine rows (colours wrap)']!;
		expect(read(drawn, record).rows.map((r) => [r.rowText, r.background])).toEqual(
			Array.from({ length: 9 }, (_, i) => [`Row ${i}${9 - i}`, golden.CHART_COLORS[i % 8]!])
		);
	});
});
