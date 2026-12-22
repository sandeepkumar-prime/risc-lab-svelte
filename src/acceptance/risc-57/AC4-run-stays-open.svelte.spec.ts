// RISC-57 AC4, added in Build: the sensitivity check showed that AC4-history-decision looks for the open run while a
// closing dialog is still fading out, so it could not see a page that closes the run after a failed or cancelled
// decision. Here the check waits until any fade is over.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, dialog, hasButton, paged, recordLoads, rows, run, sleep, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { api, HttpError } from '../../lib/core/http/api';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { page } from './page-url.svelte';

const FADE_OVER_MS = 600;

let loads: Load[];

async function askToEscalate(): Promise<HTMLElement> {
	page.url = new URL('http://localhost/screening/history');
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load');
	loads[0].resolve(paged([run('SCR-09002')]));
	await until(() => rows(container).length === 1, 'the row');
	rows(container)[0].click();
	await until(() => !!dialog(container), 'the run');
	button(dialog(container)!, 'Escalate').click();
	await until(() => !!confirm.pending, 'the prompt');
	return container;
}

function expectStillOpen(c: HTMLElement): void {
	expect(dialog(c)?.getAttribute('aria-label')).toBe('Screening SCR-09002');
	expect(hasButton(dialog(c)!, 'Escalate')).toBe(true);
}

beforeEach(() => {
	loads = recordLoads();
});

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

describe('RISC-57 AC4 the run stays open', () => {
	it('AC4 a failed decision still shows the run once any closing fade is over', async () => {
		const patch = vi
			.spyOn(api, 'patch')
			.mockRejectedValue(new HttpError(503, 'Service Unavailable', '/api/screening/history/SCR-09002', { message: 'Outage' }));
		const c = await askToEscalate();
		confirm.resolve(true, '');
		await until(() => patch.mock.calls.length === 1, 'the decision');
		await sleep(FADE_OVER_MS);
		expectStillOpen(c);
	});

	it('AC4 a cancelled prompt still shows the run once any closing fade is over', async () => {
		const patch = vi.spyOn(api, 'patch').mockResolvedValue(run('SCR-09002'));
		const c = await askToEscalate();
		confirm.resolve(false);
		await sleep(FADE_OVER_MS);
		expect(patch).not.toHaveBeenCalled();
		expectStillOpen(c);
	});
});
