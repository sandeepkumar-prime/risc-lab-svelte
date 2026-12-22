// RISC-57 AC3, added after review: a run opened while a later load is in flight stays open when that load answers.
// The old page (risc-lab cba2465, screening-history.component.ts) set the open run on a load only for a link to one
// SCR- run, and otherwise left it alone. The check waits until any closing fade is over.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { cells, choose, dialog, isLoading, paged, recordLoads, rows, run, sleep, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { page } from './page-url.svelte';

const FADE_OVER_MS = 600;

let loads: Load[];

beforeEach(() => {
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 a run opened during a load', () => {
	it('AC3 a run opened while a load is in flight stays open when the load answers', async () => {
		page.url = new URL('http://localhost/screening/history');
		const { container: c } = await render(Page);
		await until(() => loads.length === 1, 'the first load');
		loads[0].resolve(paged([run('SCR-09001'), run('SCR-09002')]));
		await until(() => rows(c).length === 2, 'the rows');

		choose(c, 'Decision', 'pending');
		await until(() => loads.length === 2, 'the second load');
		expect(isLoading(c), 'the old rows still show').toBe(true);
		rows(c)[0].click();
		await until(() => !!dialog(c), 'the run');

		loads[1].resolve(paged([run('SCR-09003')]));
		await until(() => rows(c).length === 1, 'the new rows');
		expect(cells(rows(c)[0])[0]).toBe('SCR-09003');
		await sleep(FADE_OVER_MS);
		expect(dialog(c)?.getAttribute('aria-label')).toBe('Screening SCR-09001');
	});
});
