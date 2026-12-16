// RISC-27 AC1, added after the blind review: the bar list draws what the old app-bar-list drew (risc-lab cba2465,
// charts.components.ts) when the largest value lies between 0 and 1. No set of the first record did, so a bar
// list scaled by Math.max(1, ...) instead of the old Math.max(0, ...) still passed. Expected values:
// docs/cards/RISC-27-review/golden-review.json, written by characterise-review.mjs from the old component.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import review from '../../../docs/cards/RISC-27-review/golden-review.json';
import { chart, kids, removeStages, stage, styleAs, whole, type BarListRecord } from '../../test-helpers/charts';

afterEach(removeStages);

const sets = review.barList as Record<string, BarListRecord & { inputs: Record<string, unknown> }>;

async function rows(props: Record<string, unknown>, r: BarListRecord) {
	const target = stage();
	await render(chart('BarList'), { target, props });
	const list = target.querySelector(':scope > app-bar-list > ul');
	return kids(list, 'li').map((li, i) => {
		const row = li.querySelector(':scope > .bar-list__row');
		const fill = li.querySelector(':scope > .bar-list__track > .bar-list__fill');
		return {
			label: whole(row?.querySelector(':scope > span')),
			value: whole(row?.querySelector(':scope > strong')),
			rowText: whole(row),
			width: styleAs(fill, 'width', r.rows[i]?.width),
			background: styleAs(fill, 'background', r.rows[i]?.background)
		};
	});
}

describe('BarList, largest value under one', () => {
	it('AC1 the review record holds three bar list sets whose largest value is between 0 and 1', () => {
		expect(Object.keys(sets)).toHaveLength(3);
		for (const r of Object.values(sets)) {
			const max = Math.max(...(r.inputs['data'] as { value: number }[]).map((d) => d.value));
			expect(max > 0 && max < 1).toBe(true);
		}
	});

	for (const [name, r] of Object.entries(sets)) {
		it(`AC1 "${name}": draws the old rows, their whole text, and the bars' widths and colours`, async () => {
			expect(await rows(r.inputs, r)).toEqual(r.rows);
		});
	}
});
