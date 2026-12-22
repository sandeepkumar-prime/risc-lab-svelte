// RISC-56 AC4: the screening page sends the old component's requests (risc-lab cba2465,
// features/screening/screening-search.component.ts with ScreeningService in core/services/compliance.service.ts),
// watched on RISC-11's `api` (the spies call through to the in-browser mock back end unless a test makes one fail):
// - on open, Recent screenings as GET /api/screening/history?pageSize=6 and the examples as
//   GET /api/watchlist?pageSize=40&sort=id&dir=asc; `?name=&country=` screens at once;
// - Screen posts { name (trimmed), country, type, threshold, sources } to /api/screening/search;
// - a decision PATCHes /api/screening/history/<id> with { decision, comment } after the confirm, nothing when the
//   confirm is cancelled; success toasts "Decision recorded" and reloads Recent screenings;
// - a failed search shows its error and keeps the form; a failed decision only clears the busy state, no toast.
// The page is found by path, so a missing page fails test by test. In Chromium (design: docs/cards/RISC-56.md, Plan).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick, type Component } from 'svelte';
import { api, HttpError, mockDb } from '../../lib/core/http/api';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { page } from './page-url.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-url.svelte'));

const PAGE_PATH = '/src/routes/(app)/screening/+page.svelte';
const pages = import.meta.glob('/src/routes/**/screening/+page.svelte');
const ANALYST = 'priya.sharma@riskguard.demo';
const ALL = ['OFAC SDN', 'UN Consolidated', 'EU Sanctions', 'UK HMT', 'PEP'];

async function screeningPage(): Promise<Component> {
	const importer = pages[PAGE_PATH];
	if (!importer) throw new Error(`${PAGE_PATH} is missing (RISC-56 is not built yet)`);
	const m = (await importer()) as { default: Component };
	// The placeholder page has no search form; the port has.
	return m.default;
}

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

async function open(url = 'http://localhost/screening'): Promise<HTMLElement> {
	page.url = new URL(url);
	const Page = await screeningPage();
	const c = (await render(Page)).container;
	await until(() => !!c.querySelector('input[placeholder="Full name of a person or entity…"]'), 'the search form (RISC-56 is not built yet)');
	return c;
}

const input = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[placeholder="Full name of a person or entity…"]')!;
const button = (c: HTMLElement, label: string) => {
	const b = Array.from(c.querySelectorAll('button')).find((x) => x.textContent?.trim() === label);
	if (!b) throw new Error(`no button "${label}"`);
	return b as HTMLButtonElement;
};
const results = (c: HTMLElement) => c.querySelector('h2')?.textContent?.includes('Results for') ?? false;

async function type(c: HTMLElement, value: string): Promise<void> {
	const el = input(c);
	el.value = value;
	el.dispatchEvent(new Event('input', { bubbles: true }));
	await tick();
}

async function submit(c: HTMLElement): Promise<void> {
	button(c, 'Screen').click();
	await tick();
}

beforeAll(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	auth.logout(false);
	await auth.login(ANALYST, 'demo123');
});

afterEach(() => {
	vi.restoreAllMocks();
	confirm.resolve(false);
});

afterAll(() => auth.logout(false));

describe('RISC-56 AC4 the screening page sends the old requests', () => {
	it('AC4 on open: Recent screenings as history of six and the examples as watchlist of 40 sorted by id', async () => {
		const get = vi.spyOn(api, 'get');
		await open();
		await until(() => get.mock.calls.length >= 2, 'the two loads');
		const urls = get.mock.calls.map((a) => String(a[0]));
		expect(urls).toContain('/api/screening/history?pageSize=6');
		expect(urls).toContain('/api/watchlist?pageSize=40&sort=id&dir=asc');
	});

	it('AC4 Screen posts the trimmed name, country, type, threshold and lists', async () => {
		const post = vi.spyOn(api, 'post');
		const c = await open();
		await type(c, '  Yusuf Silva  ');
		await submit(c);
		await until(() => results(c), 'the results');
		expect(post.mock.calls.map((a) => [a[0], a[1]])).toStrictEqual([['/api/screening/search', { name: 'Yusuf Silva', country: '', type: '', threshold: 85, sources: ALL }]]);
	});

	it('AC4 a deep link with ?name= and ?country= screens at once with them', async () => {
		const post = vi.spyOn(api, 'post');
		const c = await open('http://localhost/screening?name=Leila%20Rahman&country=IR');
		await until(() => results(c), 'the results');
		expect(post.mock.calls.map((a) => [a[0], a[1]])).toStrictEqual([['/api/screening/search', { name: 'Leila Rahman', country: 'IR', type: '', threshold: 85, sources: ALL }]]);
	});

	it('AC4 a name under two characters or no list selected sends nothing', async () => {
		const post = vi.spyOn(api, 'post');
		const c = await open();
		await type(c, ' Y ');
		await submit(c);
		for (const s of ALL) button(c, s).click();
		await type(c, 'Yusuf Silva');
		await submit(c);
		await new Promise((r) => setTimeout(r, 50));
		expect(post).not.toHaveBeenCalled();
	});

	it('AC4 a decision PATCHes the run with its rationale, toasts and reloads Recent screenings; a cancel sends nothing', async () => {
		const c = await open();
		await type(c, 'Yusuf Silva');
		await submit(c);
		await until(() => results(c), 'the results');
		const patch = vi.spyOn(api, 'patch');
		const get = vi.spyOn(api, 'get');
		const success = vi.spyOn(toast, 'success');
		button(c, 'No match').click();
		await until(() => !!confirm.pending, 'the confirm');
		confirm.resolve(false);
		await new Promise((r) => setTimeout(r, 30));
		expect(patch).not.toHaveBeenCalled();
		button(c, 'Confirm true match').click();
		await until(() => !!confirm.pending, 'the confirm');
		expect(confirm.pending?.options.title).toBe('Confirm true match');
		confirm.resolve(true, 'DOB matches.');
		await until(() => success.mock.calls.length > 0, 'the toast');
		const id = /SCR-\d+/.exec(c.textContent ?? '')![0];
		expect(patch.mock.calls.map((a) => [a[0], a[1]])).toStrictEqual([[`/api/screening/history/${id}`, { decision: 'true_match', comment: 'DOB matches.' }]]);
		expect(success.mock.calls[0]).toStrictEqual(['Decision recorded', `${id}: true match`]);
		await until(() => get.mock.calls.some((a) => a[0] === '/api/screening/history?pageSize=6'), 'Recent screenings reloaded');
	});

	it('AC4 a failed search shows its error and keeps the form', async () => {
		vi.spyOn(api, 'post').mockRejectedValueOnce(new HttpError(503, 'Service Unavailable', '/api/screening/search', { message: 'Service temporarily unavailable' }));
		const c = await open();
		await type(c, 'Yusuf Silva');
		await submit(c);
		await until(() => !!c.querySelector('[role="alert"]'), 'the error banner');
		expect(c.querySelector('[role="alert"]')?.textContent?.trim().length).toBeGreaterThan(0);
		expect(input(c).value).toBe('Yusuf Silva');
		expect(button(c, 'Screen').disabled).toBe(false);
		expect(results(c)).toBe(false);
	});

	it('AC4 a failed decision only clears the busy state, with no toast', async () => {
		const c = await open();
		await type(c, 'Yusuf Silva');
		await submit(c);
		await until(() => results(c), 'the results');
		vi.spyOn(api, 'patch').mockRejectedValueOnce(new HttpError(500, 'Internal Server Error', '/api/screening/history/x', { message: 'Internal error' }));
		const success = vi.spyOn(toast, 'success');
		button(c, 'Escalate').click();
		await until(() => !!confirm.pending, 'the confirm');
		confirm.resolve(true, '');
		await until(() => !button(c, 'Escalate').disabled, 'the busy state to clear');
		await new Promise((r) => setTimeout(r, 30));
		expect(success).not.toHaveBeenCalled();
		expect(button(c, 'Confirm true match')).toBeTruthy(); // still pending: the decision bar stays
	});

	// Added in Build for Verify's send-back (docs/cards/RISC-56.md, Verify): the test above reads the buttons before
	// the decision has started; this one holds the PATCH until the buttons are busy, then fails it.
	it('AC4 a failed decision re-enables the decision buttons it disabled while in flight', async () => {
		const c = await open();
		await type(c, 'Yusuf Silva');
		await submit(c);
		await until(() => results(c), 'the results');
		let fail!: (e: unknown) => void;
		vi.spyOn(api, 'patch').mockReturnValueOnce(new Promise((_, reject) => (fail = reject)) as ReturnType<typeof api.patch>);
		const success = vi.spyOn(toast, 'success');
		button(c, 'Escalate').click();
		await until(() => !!confirm.pending, 'the confirm');
		confirm.resolve(true, '');
		await until(() => ['No match', 'Escalate', 'Confirm true match'].every((l) => button(c, l).disabled), 'the busy state');
		fail(new HttpError(500, 'Internal Server Error', '/api/screening/history/x', { message: 'Internal error' }));
		await until(() => ['No match', 'Escalate', 'Confirm true match'].every((l) => !button(c, l).disabled), 'the busy state to clear');
		expect(success).not.toHaveBeenCalled();
	});

	// Added in Build for Verify's send-back: the old banner names the chosen threshold, not the default.
	it('AC4 a search with no hits says it cleared above the chosen threshold', async () => {
		const c = await open();
		const range = c.querySelector<HTMLInputElement>('input[type="range"][name="threshold"]')!;
		range.value = '70';
		range.dispatchEvent(new Event('input', { bubbles: true }));
		await tick();
		await type(c, 'Qqzzx Vvkkjw');
		await submit(c);
		await until(() => results(c), 'the results');
		expect(c.querySelector('.banner--success')?.textContent).toContain('No matches above 70%. Screening has been recorded as cleared.');
	});

	// Added in Build for Verify's send-back: the old Reset form restores every field, not only the name.
	it('AC4 Reset form restores the name, party type, country, threshold and every list', async () => {
		const c = await open();
		await type(c, 'Yusuf Silva');
		const select = (n: string) => c.querySelector<HTMLSelectElement>(`select[name="${n}"]`)!;
		const range = () => c.querySelector<HTMLInputElement>('input[type="range"][name="threshold"]')!;
		await until(() => select('country').options.length > 1, 'the countries');
		select('type').value = 'entity';
		select('type').dispatchEvent(new Event('change', { bubbles: true }));
		select('country').value = 'IR';
		select('country').dispatchEvent(new Event('change', { bubbles: true }));
		range().value = '75';
		range().dispatchEvent(new Event('input', { bubbles: true }));
		button(c, 'OFAC SDN').click();
		button(c, 'PEP').click();
		await tick();
		expect([select('type').value, select('country').value, range().value]).toStrictEqual(['entity', 'IR', '75']);
		button(c, 'Reset form').click();
		await tick();
		expect([input(c).value, select('type').value, select('country').value, range().value]).toStrictEqual(['', '', '', '85']);
		expect(ALL.map((s) => button(c, s).getAttribute('aria-pressed'))).toStrictEqual(ALL.map(() => 'true'));
	});
});
