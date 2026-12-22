// RISC-57 AC3, added after the fifth review, for two breaks no test saw: a score above 95 is red like 95 itself (the
// old [class.text-danger]="r.topScore >= 95", risc-lab cba2465, screening-history.component.ts:65), and a character the
// old router leaves unencoded in the address stays so each time it occurs, not only the first.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { paged, recordLoads, rows, run, text, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { DEFAULTS, rescreenHref, updateSearch } from '../../routes/(app)/screening/history/history';
import { page } from './page-url.svelte';

let loads: Load[];

beforeEach(() => {
	page.url = new URL('http://localhost/screening/history');
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 edges of the history page', () => {
	it('AC3 a top score of 95 or more is red, a lower one is not', async () => {
		const { container: c } = await render(Page);
		await until(() => loads.length === 1, 'the first load');
		const scores = [94, 95, 96, 100];
		loads[0].resolve(paged(scores.map((topScore) => run(`SCR-090${topScore}`, { topScore }))));
		await until(() => rows(c).length === scores.length, 'the rows');
		expect(rows(c).map((r) => Array.from(r.querySelectorAll('.text-danger')).map((el) => text(el)))).toEqual([[], ['95'], ['96'], ['100']]);
	});

	for (const char of ['@', ':', '$', ',', ';']) {
		it(`AC3 "${char}" stays as it is in the address each time it occurs`, () => {
			const name = `a${char}b${char}c`;
			expect(updateSearch(DEFAULTS, { q: name })).toBe(`?q=${name}`);
			expect(rescreenHref({ query: name, country: undefined })).toBe(`/screening?name=${name}`);
		});
	}
});
