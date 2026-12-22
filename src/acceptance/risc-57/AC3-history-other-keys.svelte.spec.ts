// RISC-57 AC3, added after the fifth review: the old row (risc-lab cba2465, screening-history.component.ts:61) opened on
// (keydown.enter) only, so any other key pressed on a focused row, Tab included, opens nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { dialog, paged, recordLoads, rows, run, settle, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { page } from './page-url.svelte';

let loads: Load[];

beforeEach(() => {
	page.url = new URL('http://localhost/screening/history');
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 keys on a row of the history page', () => {
	for (const key of ['Tab', ' ', 'a', 'ArrowDown', 'Escape']) {
		it(`AC3 the key "${key}" on a row opens nothing`, async () => {
			const { container: c } = await render(Page);
			await until(() => loads.length === 1, 'the first load');
			loads[0].resolve(paged([run('SCR-09002'), run('SCR-09001')], 95));
			await until(() => rows(c).length === 2, 'the rows');
			const press = (k: string) => rows(c)[0].dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
			press(key);
			await settle();
			expect(dialog(c)).toBeNull();
			// The same event with Enter does open the run, so the check above can fail.
			press('Enter');
			await until(() => !!dialog(c), 'the run by Enter');
		});
	}
});
