// RISC-55 AC2, added after the fourth blind review: the page greets by the browser's local hour, not by UTC's. Runs in
// the three zones of vite.config.ts, at times when local and UTC hours fall in different parts of the day, so a page
// that reads the UTC hour fails in each. Only Date is faked. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { API_PATH, AUTH_PATH, DEMO_PASSWORD, PAGE_PATH, SESSION_KEY, USERS, load, oldGreeting, type ApiModule, type AuthModule, type PageModule } from '../modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

/** Each zone's offset from UTC on the test's day, 15 June 2026. */
const OFFSETS: Record<string, string> = { 'Pacific/Kiritimati': '+14:00', 'America/New_York': '-04:00', 'Australia/Adelaide': '+09:30' };
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

let a: ApiModule;
let m: AuthModule;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ['Date'] });
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	localStorage.removeItem(SESSION_KEY);
});

afterEach(() => {
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
	vi.useRealTimers();
});

describe('AC2 the page greets by the local hour', () => {
	// prettier-ignore
	it.each([['09:00', 'Good morning, Priya'], ['14:00', 'Good afternoon, Priya'], ['20:00', 'Good evening, Priya']] as const)('AC2 opened at %s local time, where UTC is in another part of the day, the heading is "%s"', async (time, expected) => {
		expect(Object.keys(OFFSETS), 'the browser runs in one of the three zones').toContain(zone);
		vi.setSystemTime(new Date(`2026-06-15T${time}:00${OFFSETS[zone]}`));
		expect(oldGreeting(new Date().getUTCHours(), 'Priya Sharma'), 'by UTC the greeting would differ').not.toBe(expected);

		a.mockDb.reset();
		await m.auth.login(USERS.analyst, DEMO_PASSWORD);
		const Page = (await load<PageModule>(PAGE_PATH)).default;
		render(Page, {});
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(expected);
	});
});
