// RISC-57 AC4: a decision on the history page, as the old component's decide() (risc-lab cba2465,
// features/screening/screening-history.component.ts, with ScreeningService.decide in
// core/services/compliance.service.ts): the prompt, then PATCH /api/screening/history/<id> with the decision and the
// rationale, then "Decision recorded", the run closed and the list loaded again with the same filters. A cancelled
// prompt sends nothing; a failed decision leaves the run open with no toast of success. The page's requests go to
// stubs of `api`; "Action failed" is the request layer's own (RISC-11), below the stub.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, dialog, errorState, hasButton, paged, recordLoads, rows, run, settle, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { api, HttpError } from '../../lib/core/http/api';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { goto, page } from './page-url.svelte';

let loads: Load[];

/** The page at `search` with one pending run, its dialog open. */
async function openRun(search = '?decision=pending&page=2&pageSize=10'): Promise<HTMLElement> {
	page.url = new URL(`http://localhost/screening/history${search}`);
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load (RISC-57 is not built yet)');
	loads[0].resolve(paged([run('SCR-09002')], 11));
	await until(() => rows(container).length === 1, 'the row');
	if (!dialog(container)) rows(container)[0].click();
	await until(() => !!dialog(container), 'the run');
	return container;
}

const success = () => vi.spyOn(toast, 'success').mockImplementation(() => {});

beforeEach(() => {
	goto.mockClear();
	loads = recordLoads();
});

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

describe('RISC-57 AC4 a decision on the history page', () => {
	for (const [label, title, decision, comment, said] of [
		['No match', 'Clear as no match', 'cleared', 'Different date of birth.', 'cleared'],
		['Escalate', 'Escalate for review', 'escalated', '', 'escalated'],
		['Confirm true match', 'Confirm true match', 'true_match', 'DOB matches.', 'true match']
	] as const) {
		it(`AC4 ${label} sends the run, the decision and the rationale, toasts, closes the run and reloads with the same filters`, async () => {
			const patch = vi.spyOn(api, 'patch').mockResolvedValue(run('SCR-09002', { decision }));
			const toasted = success();
			const c = await openRun();
			button(dialog(c)!, label).click();
			await until(() => !!confirm.pending, 'the prompt');
			expect(confirm.pending!.options.title).toBe(title);
			expect(confirm.pending!.options.message).toContain('Name SCR-09002');
			expect(confirm.pending!.options.commentRequired).toBe(decision !== 'escalated');
			expect(patch).not.toHaveBeenCalled();

			confirm.resolve(true, comment);
			await until(() => toasted.mock.calls.length > 0, 'the toast');
			expect(patch.mock.calls.map((a) => [a[0], a[1]])).toStrictEqual([['/api/screening/history/SCR-09002', { decision, comment }]]);
			expect(toasted.mock.calls).toStrictEqual([['Decision recorded', `SCR-09002: ${said}`]]);
			await until(() => !dialog(c), 'the run to close');
			await until(() => loads.length === 2, 'the reload');
			expect(loads[1].path).toBe('/api/screening/history');
			expect(loads[1].query).toStrictEqual(loads[0].query);
			expect(loads[1].query).toMatchObject({ decision: 'pending', page: '2', pageSize: '10' });
			expect(goto).not.toHaveBeenCalled();
			loads[1].resolve(paged([]));
			await settle();
			expect(loads.length).toBe(2);
		});
	}

	it('AC4 a cancelled prompt sends nothing and leaves the run open', async () => {
		const patch = vi.spyOn(api, 'patch').mockResolvedValue(run('SCR-09002'));
		const toasted = success();
		const c = await openRun();
		button(dialog(c)!, 'Confirm true match').click();
		await until(() => !!confirm.pending, 'the prompt');
		confirm.resolve(false);
		await settle();
		expect(patch).not.toHaveBeenCalled();
		expect(toasted).not.toHaveBeenCalled();
		expect(loads.length).toBe(1);
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09002');
	});

	it('AC4 a failed decision leaves the run open, still to decide, with no "Decision recorded" and no reload', async () => {
		const patch = vi
			.spyOn(api, 'patch')
			.mockRejectedValue(new HttpError(503, 'Service Unavailable', '/api/screening/history/SCR-09002', { message: 'Outage' }));
		const toasted = success();
		const c = await openRun();
		button(dialog(c)!, 'Escalate').click();
		await until(() => !!confirm.pending, 'the prompt');
		confirm.resolve(true, '');
		await until(() => patch.mock.calls.length === 1, 'the decision');
		await settle();
		expect(toasted).not.toHaveBeenCalled();
		expect(loads.length).toBe(1);
		expect(errorState(c)).toBeNull();
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09002');
		expect(hasButton(dialog(c)!, 'Escalate')).toBe(true);
	});

	it('AC4 on a ?q=SCR-... link the reload after a decision opens the decided run, with no decisions left', async () => {
		vi.spyOn(api, 'patch').mockResolvedValue(run('SCR-09002', { decision: 'cleared' }));
		const toasted = success();
		const c = await openRun('?q=SCR-09002');
		button(dialog(c)!, 'No match').click();
		await until(() => !!confirm.pending, 'the prompt');
		confirm.resolve(true, 'Different date of birth.');
		await until(() => toasted.mock.calls.length > 0, 'the toast');
		await until(() => !dialog(c), 'the run to close');
		await until(() => loads.length === 2, 'the reload');
		loads[1].resolve(paged([run('SCR-09002', { decision: 'cleared' })]));
		await until(() => !!dialog(c), 'the decided run');
		expect(dialog(c)!.getAttribute('aria-label')).toBe('Screening SCR-09002');
		expect(hasButton(dialog(c)!, 'No match')).toBe(false);
	});
});
