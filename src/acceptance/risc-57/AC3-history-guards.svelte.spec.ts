// RISC-57 AC3, added after the third review: guards of the history page that no test saw. Three are behaviour of
// the old page (risc-lab cba2465, screening-history.component.ts): (keydown.enter) fires only with no modifier held, a
// filter can be chosen again after Back, and the router ignored a navigation to the address already shown. The fourth,
// a change made during a navigation, is this card's design (docs/cards/RISC-57.md) and was not compared with the old app.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { button, choose, dialog, field, paged, recordLoads, rows, run, settle, until, type Load } from './harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/screening/history/+page.svelte';
import { goto, page } from './page-url.svelte';

let loads: Load[];

const go = (search: string) => {
	page.url = new URL(`http://localhost/screening/history${search}`);
};

async function open(search = ''): Promise<HTMLElement> {
	go(search);
	const { container } = await render(Page);
	await until(() => loads.length === 1, 'the first load');
	loads[0].resolve(paged([run('SCR-09002'), run('SCR-09001')], 95));
	await until(() => rows(container).length === 2, 'the rows');
	return container;
}

beforeEach(() => {
	goto.mockClear();
	loads = recordLoads();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('RISC-57 AC3 guards of the history page', () => {
	for (const modifier of ['shiftKey', 'altKey', 'metaKey', 'ctrlKey'] as const) {
		it(`AC3 Enter on a row with ${modifier} held opens nothing`, async () => {
			const c = await open();
			const enter = (init: KeyboardEventInit) =>
				rows(c)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }));
			enter({ [modifier]: true });
			await settle();
			expect(dialog(c)).toBeNull();
			// The same event without the modifier does open the run, so the check above can fail.
			enter({});
			await until(() => !!dialog(c), 'the run by a plain Enter');
		});
	}

	it('AC3 a decision chosen, undone by Back and chosen again filters again', async () => {
		const c = await open();
		choose(c, 'Decision', 'pending');
		await until(() => loads.length === 2, 'the load for the decision');
		await settle();
		go(''); // Back
		await until(() => loads.length === 3, 'the load after Back');
		await settle();
		expect(field<HTMLSelectElement>(c, 'Decision').value).toBe('');
		choose(c, 'Decision', 'pending');
		await until(() => loads.length === 4, 'the load for the decision chosen again');
		expect(loads[3].query['decision']).toBe('pending');
		expect(page.url.search).toBe('?decision=pending');
	});

	it('AC3 a change made while a later navigation is still in flight keeps that navigation\'s change', async () => {
		const c = await open();
		// Two navigations the test ends by hand, so that the first ends while the second is in flight.
		const ends: (() => void)[] = [];
		const held = async (href: string | URL): Promise<void> => {
			const next = new URL(href, page.url);
			await new Promise<void>((r) => ends.push(r));
			page.url = next;
		};
		goto.mockImplementationOnce(held).mockImplementationOnce(held);
		choose(c, 'Decision', 'pending');
		choose(c, 'Rows per page', '50');
		expect(ends.length).toBe(2);
		ends[0]();
		await settle();
		expect(page.url.search).toBe('?decision=pending');
		button(c, 'Top score').click();
		expect(String(goto.mock.calls[2][0])).toBe('/screening/history?decision=pending&sort=topScore&pageSize=50');
		ends[1]();
		await settle();
	});

	it('AC3 a navigation to the address already shown does not load again', async () => {
		await open('?decision=pending');
		go('?decision=pending');
		await settle();
		expect(loads.length).toBe(1);
	});
});
