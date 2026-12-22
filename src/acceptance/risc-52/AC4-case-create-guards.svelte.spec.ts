// RISC-52 AC4, the page's guards one at a time, in Chromium. Known difference 1 (agreed intended in RISC-Q105): the
// open alerts listed are always the chosen customer's, whatever order two customers' loads answer in (the blind
// review's second finding). Each guard has a test that fails without it:
// - the run guard on an answer and on a failure (+page.svelte loadAlerts), and the run bump on "Change", with a stub
//   that ignores the signal, so a stale load can answer late;
// - the aborts ("Change", a newer choice, leaving the page), with a stub that honours the signal (harness.ts honourAbort).
// Then the search's remaining guards (abort, a late failure, a text cut short, the chosen name), closing the
// suggestions on a click outside, the preset read only with ?customerId=, and leaving the page mid-request.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { alert, customer } from './modules';
import { paged, reset, searchBox, settle, stub, suggestionButtons, type } from './harness';

vi.mock('$app/navigation', async () => (await import('./harness')).services.navigation);
vi.mock('$app/state', async () => (await import('./harness')).services.state);
vi.mock('../../lib/core/services/customer', async () => ({ customers: (await import('./harness')).services.customers }));
vi.mock('../../lib/core/services/alerts', async () => ({ alerts: (await import('./harness')).services.alerts }));
vi.mock('../../lib/core/services/cases', async () => ({ cases: (await import('./harness')).services.cases }));
vi.mock('../../lib/core/reference', async (importOriginal) => ({
	...(await importOriginal<object>()),
	referenceData: (await import('./harness')).services.referenceData
}));

import Page from '../../routes/(app)/cases/new/+page.svelte';

const JAMES = customer();
const MARIA = customer({ id: 'C10064', name: 'Maria Lopez' });
const JAMES_ALERTS = [alert('AL-00051', 1200), alert('AL-00052', 300)];
const MARIA_ALERTS = [alert('AL-00077', 950, { customerId: 'C10064' })];
const NO_ALERTS = 'This customer has no open alerts.';

beforeEach(() => reset());
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

/** Searches for the customer and picks the suggestion; returns that customer's open-alert load, still unanswered. */
async function pick(c: typeof JAMES) {
	const searches = stub.searches.length;
	await page.getByPlaceholder('Search by name or customer ID…').fill(c.id);
	await expect.poll(() => stub.searches.length).toBeGreaterThan(searches);
	stub.searches[stub.searches.length - 1]!.resolve(paged([c]));
	const loads = stub.alertLoads.length;
	await page.getByRole('button', { name: new RegExp(c.name) }).click();
	await expect.poll(() => stub.alertLoads.length).toBe(loads + 1);
	const load = stub.alertLoads[loads]!;
	expect(load.query).toMatchObject({ customerId: c.id });
	return load;
}

const change = () => page.getByRole('button', { name: 'Change' }).click();
const listed = () => [...document.querySelectorAll<HTMLInputElement>('input[name="alertIds"]')].map((b) => b.closest('label')!.querySelector('.mono')!.textContent);

describe('AC4 Known difference 1: only the chosen customer\'s open alerts are listed (a stub that ignores the signal)', () => {
	it('AC4 the first customer\'s load answering after the second\'s is not listed', async () => {
		await render(Page);
		const james = await pick(JAMES);
		await change();
		const maria = await pick(MARIA);
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		james.resolve(paged(JAMES_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
		await expect.element(page.getByText('Maria Lopez')).toBeInTheDocument();
	});

	it('AC4 the first customer\'s load failing after the second\'s answered leaves the second\'s alerts', async () => {
		await render(Page);
		const james = await pick(JAMES);
		await change();
		const maria = await pick(MARIA);
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		james.reject(new Error('down'));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
		await expect.element(page.getByText(NO_ALERTS)).not.toBeInTheDocument();
	});

	it('AC4 a load answering after "Change" is not listed under the next customer while that one\'s loads', async () => {
		await render(Page);
		const james = await pick(JAMES);
		await change();
		james.resolve(paged(JAMES_ALERTS));
		await settle();
		const maria = await pick(MARIA);
		await settle();
		expect(listed()).toEqual([]);
		await expect.element(page.getByText(NO_ALERTS)).toBeInTheDocument();
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
	});

	it('AC4 the alerts listed for one customer are gone after "Change", while the next customer\'s load runs', async () => {
		await render(Page);
		(await pick(JAMES)).resolve(paged(JAMES_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00051', 'AL-00052']);
		await change();
		const maria = await pick(MARIA);
		await settle();
		expect(listed()).toEqual([]);
		await expect.element(page.getByText(NO_ALERTS)).toBeInTheDocument();
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
	});

	it('AC4 the alerts ticked for one customer are not sent for the next', async () => {
		await render(Page);
		(await pick(JAMES)).resolve(paged(JAMES_ALERTS));
		await page.getByRole('checkbox', { name: /AL-00051/ }).click();
		await change();
		(await pick(MARIA)).resolve(paged(MARIA_ALERTS));
		await expect.element(page.getByText(/Link open alerts \(0 selected/)).toBeInTheDocument();
		await page.getByLabelText('Title *', { exact: false }).fill('Repeated large cash deposits');
		await page.getByLabelText('Summary of concern *', { exact: false }).fill('Customer deposited cash above reporting thresholds.');
		await page.getByRole('button', { name: 'Create case' }).click();
		await expect.poll(() => stub.creates.length).toBe(1);
		expect(stub.creates[0]!.query).toMatchObject({ customerId: 'C10064', alertIds: [] });
	});
});

describe('AC4 Known difference 1: a stale load is cancelled (a stub that honours the signal)', () => {
	beforeEach(() => {
		stub.honourAbort = true;
	});

	it('AC4 "Change" cancels the open-alert load still running, and the next customer\'s alerts are listed', async () => {
		await render(Page);
		const james = await pick(JAMES);
		expect(james.signal?.aborted).toBe(false);
		await change();
		expect(james.signal?.aborted).toBe(true);
		const maria = await pick(MARIA);
		expect(maria.signal?.aborted).toBe(false);
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
	});

	it('AC4 a newer choice (the ?customerId= preset answering late) cancels the load of the customer picked before it', async () => {
		stub.url = new URL('http://localhost/cases/new?customerId=C10064');
		await render(Page);
		await expect.poll(() => stub.profiles.length).toBe(1);
		const james = await pick(JAMES);
		stub.profiles[0]!.resolve({ customer: MARIA });
		await expect.poll(() => stub.alertLoads.length).toBe(2);
		expect(james.signal?.aborted).toBe(true);
		const maria = stub.alertLoads[1]!;
		expect(maria.query).toMatchObject({ customerId: 'C10064' });
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
		await expect.element(page.getByText('Maria Lopez')).toBeInTheDocument();
	});

	it('AC4 a cancelled load does not empty the next customer\'s alerts', async () => {
		await render(Page);
		const james = await pick(JAMES);
		await change();
		const maria = await pick(MARIA);
		maria.resolve(paged(MARIA_ALERTS));
		await settle();
		james.resolve(paged(JAMES_ALERTS));
		await settle();
		expect(listed()).toEqual(['AL-00077']);
	});
});

describe('AC4 the search\'s guards', () => {
	async function start() {
		await render(Page);
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		return searchBox()!;
	}

	async function ask(box: HTMLInputElement, text: string) {
		type(box, text);
		vi.advanceTimersByTime(250);
		await settle();
	}

	it('AC4 a newer search cancels the older one still running (a stub that honours the signal)', async () => {
		stub.honourAbort = true;
		const box = await start();
		await ask(box, 'Jam');
		await ask(box, 'Mar');
		expect(stub.searches).toHaveLength(2);
		expect(stub.searches[0]!.signal?.aborted).toBe(true);
		expect(stub.searches[1]!.signal?.aborted).toBe(false);
		stub.searches[1]!.resolve(paged([MARIA]));
		await settle();
		expect(suggestionButtons().map((b) => b.textContent)).toEqual([expect.stringContaining('Maria Lopez')]);
	});

	it('AC4 an older search failing after the newer one answered leaves the newer suggestions', async () => {
		const box = await start();
		await ask(box, 'Jam');
		await ask(box, 'Mar');
		stub.searches[1]!.resolve(paged([MARIA]));
		await settle();
		stub.searches[0]!.reject(new Error('down'));
		await settle();
		expect(suggestionButtons().map((b) => b.textContent)).toEqual([expect.stringContaining('Maria Lopez')]);
	});

	it('AC4 cutting the text under two characters clears the suggestions and asks nothing', async () => {
		const box = await start();
		await ask(box, 'Jam');
		stub.searches[0]!.resolve(paged([JAMES]));
		await settle();
		expect(suggestionButtons()).toHaveLength(1);
		await ask(box, 'J');
		expect(stub.searches).toHaveLength(1);
		expect(suggestionButtons()).toHaveLength(0);
	});

	it('AC4 an answer for a text since cut short is not shown', async () => {
		const box = await start();
		await ask(box, 'Jam');
		await ask(box, 'J');
		stub.searches[0]!.resolve(paged([JAMES]));
		await settle();
		expect(suggestionButtons()).toHaveLength(0);
	});

	it('AC4 choosing a customer does not search for the name it puts in the search', async () => {
		const box = await start();
		await ask(box, 'C10063');
		stub.searches[0]!.resolve(paged([JAMES]));
		await settle();
		suggestionButtons()[0]!.click();
		vi.advanceTimersByTime(500);
		await settle();
		expect(stub.searches).toHaveLength(1);
		expect(stub.alertLoads).toHaveLength(1);
	});

	/** Picks James Rossi from the search for his id and lets the chosen name settle in the search (the old patchValue). */
	async function pickJames(box: HTMLInputElement) {
		await ask(box, 'C10063');
		stub.searches[0]!.resolve(paged([JAMES]));
		await settle();
		suggestionButtons()[0]!.click();
		vi.advanceTimersByTime(500);
		await settle();
		document.querySelector<HTMLButtonElement>('.selected-entity button')!.click();
		await settle();
		return searchBox()!;
	}

	it('AC4 after "Change", the name of the customer just cleared is searched again', async () => {
		const box = await pickJames(await start());
		vi.advanceTimersByTime(500);
		await settle();
		await ask(box, 'James Rossi');
		expect(stub.searches.map((s) => s.query)).toEqual([
			{ q: 'C10063', pageSize: 6 },
			{ q: 'James Rossi', pageSize: 6 }
		]);
	});

	it('AC4 after "Change", the text that found the customer is searched again, even typed at once', async () => {
		const box = await pickJames(await start());
		await ask(box, 'C10063');
		expect(stub.searches.map((s) => s.query)).toEqual([
			{ q: 'C10063', pageSize: 6 },
			{ q: 'C10063', pageSize: 6 }
		]);
	});

	it('AC4 a click outside the search closes the suggestions; a click in the search box keeps them', async () => {
		const box = await start();
		await ask(box, 'Jam');
		stub.searches[0]!.resolve(paged([JAMES]));
		await settle();
		box.click();
		await settle();
		expect(suggestionButtons()).toHaveLength(1);
		document.querySelector<HTMLElement>('h2.card__title')!.click();
		await settle();
		expect(suggestionButtons()).toHaveLength(0);
	});
});

describe('AC4 the preset and leaving the page', () => {
	it('AC4 without ?customerId= nothing is read for a preset', async () => {
		await render(Page);
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		await settle();
		expect(stub.profiles).toHaveLength(0);
		expect(stub.alertLoads).toHaveLength(0);
	});

	it('AC4 leaving the page before the search\'s 250 ms asks nothing afterwards', async () => {
		const screen = await render(Page);
		await expect.element(page.getByPlaceholder('Search by name or customer ID…')).toBeInTheDocument();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		type(searchBox()!, 'Jam');
		screen.unmount();
		vi.advanceTimersByTime(500);
		await settle();
		expect(stub.searches).toHaveLength(0);
	});

	it('AC4 leaving the page cancels a search still running', async () => {
		const screen = await render(Page);
		await page.getByPlaceholder('Search by name or customer ID…').fill('Mar');
		await expect.poll(() => stub.searches.length).toBe(1);
		const search = stub.searches[0]!;
		expect(search.signal?.aborted).toBe(false);
		screen.unmount();
		expect(search.signal?.aborted).toBe(true);
	});

	it('AC4 leaving the page cancels the open-alert load of the chosen customer', async () => {
		const screen = await render(Page);
		const james = await pick(JAMES);
		screen.unmount();
		expect(james.signal?.aborted).toBe(true);
	});
});
