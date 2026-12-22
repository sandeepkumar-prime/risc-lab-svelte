// RISC-57 AC3 and AC5, added after the fourth review: which columns of the two lists a person sees at three window
// widths, with the real stylesheet. The old templates (risc-lab cba2465) hide some with hide-md (1024 px and less) and
// more with hide-sm (640 px and less). Runs in the main config's desktop project.
import { expect, test } from './support/fixtures';

const PAGES = [
	{
		ac: 'AC3',
		name: 'history',
		path: '/screening/history',
		wide: ['Run', 'Screened name', 'Matches', 'Top score', 'Decision', 'Analyst', 'When'],
		medium: ['Run', 'Screened name', 'Matches', 'Top score', 'Decision', 'When'],
		narrow: ['Screened name', 'Matches', 'Top score', 'Decision']
	},
	{
		ac: 'AC5',
		name: 'watchlists',
		path: '/screening/watchlists',
		// The last column, with the Test link, has no label.
		wide: ['Listed party', 'List', 'Programme', 'Country', 'Aliases', 'Listed', ''],
		medium: ['Listed party', 'List', 'Programme', 'Country', ''],
		narrow: ['Listed party', 'List', '']
	}
];

test.describe('RISC-57 columns', () => {
	for (const p of PAGES) {
		test(`${p.ac} the ${p.name} list shows the old columns on a desktop, a tablet and a phone`, async ({ page, app }) => {
			await app.open('analyst', p.path);
			await expect(app.rows()).toHaveCount(20);
			for (const [width, columns] of [
				[1440, p.wide],
				[900, p.medium],
				[412, p.narrow]
			] as const) {
				await page.setViewportSize({ width, height: 900 });
				const headers = page.locator('thead th').filter({ visible: true });
				await expect(headers, `headers at ${width} px`).toHaveText(columns.map((c) => new RegExp(`^\\s*${c}\\s*$`)));
				// Every row shows as many cells as there are headers.
				await expect(page.locator('tbody td').filter({ visible: true }), `cells at ${width} px`).toHaveCount(20 * columns.length);
			}
		});
	}
});
