// RISC-55 AC2, added after Verify: the greeting is made once, when the page opens, as the old constructor did. The
// clock passing noon, a Refresh or a changed user name leaves it as it was; opening the page again makes a new one.
// Only Date is faked, so timers a page might use to follow the clock still run. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { API_PATH, AUTH_PATH, DEMO_PASSWORD, PAGE_PATH, SESSION_KEY, USERS, isSummary, load, norm, type ApiModule, type AuthModule, type PageModule, type Summary } from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

type Auth = AuthModule['auth'] & { refreshProfile(): void };

let a: ApiModule;
let auth: Auth;
let Page: PageModule['default'];

const at = (hour: number, minute: number) => vi.setSystemTime(new Date(2026, 5, 15, hour, minute));
const heading = () => norm(document.querySelector('h1')?.textContent);
/** Real time for a page that follows the clock or the user to redraw. */
const settle = () => new Promise((done) => setTimeout(done, 150));

/**
 * Each summary answer carries its own number of open alerts (1001, 1002, ...), so a finished Refresh can be seen.
 * The profile request answers with the signed-in user under another name.
 */
async function answers() {
	const real = structuredClone(await a.api.get<Summary>('/api/dashboard/summary'));
	const original = a.api.get.bind(a.api);
	let n = 1000;
	vi.spyOn(a.api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		if (isSummary(url)) return Promise.resolve({ ...structuredClone(real), openAlerts: ++n });
		if (url === '/api/auth/me') return Promise.resolve({ ...auth.user, name: 'Zoe Changed' });
		return original(url, options);
	}) as ApiModule['api']['get']);
}
const openAlerts = () => (document.querySelector('a.stat-card')?.textContent ?? '').replace(/[^\d]/g, '');

async function refresh(answer: string) {
	await page.getByRole('button', { name: 'Refresh' }).click();
	await expect.poll(openAlerts).toContain(answer);
	await settle();
}

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ['Date'] });
	at(11, 59);
	a = await load<ApiModule>(API_PATH);
	auth = (await load<AuthModule>(AUTH_PATH)).auth as Auth;
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
	await auth.login(USERS.analyst, DEMO_PASSWORD);
	Page = (await load<PageModule>(PAGE_PATH)).default;
	await answers();
});

afterEach(() => {
	vi.restoreAllMocks();
	auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
	vi.useRealTimers();
});

describe('AC2 the greeting is fixed when the page opens', () => {
	it('AC2 opened before noon, the greeting is unchanged past noon and after Refresh, and new when the page is opened again', async () => {
		const screen = await render(Page, {});
		await expect.poll(openAlerts).toContain('1001');
		expect(heading()).toBe('Good morning, Priya');

		at(12, 30);
		await settle();
		expect(heading()).toBe('Good morning, Priya');
		await refresh('1002');
		expect(heading()).toBe('Good morning, Priya');

		await screen.unmount();
		await render(Page, {});
		await expect.poll(openAlerts).toContain('1003');
		expect(heading()).toBe('Good afternoon, Priya');
	});

	it('AC2 a user name changed while the page is open does not change the greeting, before or after Refresh', async () => {
		await render(Page, {});
		await expect.poll(openAlerts).toContain('1001');
		expect(heading()).toBe('Good morning, Priya');

		auth.refreshProfile();
		await expect.poll(() => auth.user?.name).toBe('Zoe Changed');
		await settle();
		expect(heading()).toBe('Good morning, Priya');
		await refresh('1002');
		expect(heading()).toBe('Good morning, Priya');
	});
});
