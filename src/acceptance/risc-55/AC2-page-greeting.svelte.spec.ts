// RISC-55 AC2, on the page: the level-1 heading is the old greeting for the browser's local hour and the signed-in
// user's name, as the old page header's title was. In Chromium, over the mock back end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { API_PATH, AUTH_PATH, DEMO_PASSWORD, PAGE_PATH, SESSION_KEY, USERS, load, oldGreeting, type ApiModule, type AuthModule, type PageModule } from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

let a: ApiModule;
let m: AuthModule;

beforeEach(async () => {
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
});

afterEach(() => {
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

describe('AC2 the page shows the old greeting', () => {
	// prettier-ignore
	it.each([['analyst', 'Priya Sharma'], ['admin', 'Arjun Mehta']] as const)('AC2 signed in as the %s, the heading is the old greeting for this hour', async (role, name) => {
		await m.auth.login(USERS[role], DEMO_PASSWORD);
		expect(m.auth.user?.name).toBe(name);
		const Page = (await load<PageModule>(PAGE_PATH)).default;
		const hour = new Date().getHours();
		render(Page, {});
		const heading = page.getByRole('heading', { level: 1 });
		await expect.element(heading).toBeInTheDocument();
		const expected = [oldGreeting(hour, name), oldGreeting(new Date().getHours(), name)];
		expect(expected).toContain(heading.element().textContent?.trim());
	});
});
