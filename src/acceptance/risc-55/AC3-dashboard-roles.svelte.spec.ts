// RISC-55 AC3, the role rules of the old template (risc-lab cba2465, dashboard.component.html, *appHasRole): in Top
// rules, each rule code is a link to /rules/<id> for compliance officers and admins and plain text for analysts and
// investigators; the "Audit trail" link to /admin/audit is there only for compliance officers and admins. In
// Chromium, over the mock back end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { API_PATH, AUTH_PATH, DEMO_PASSWORD, PAGE_PATH, SESSION_KEY, USERS, load, norm, panel, parts, type ApiModule, type AuthModule, type PageModule, type Summary } from './modules';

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

async function open(role: keyof typeof USERS): Promise<Summary> {
	await m.auth.login(USERS[role], DEMO_PASSWORD);
	const summary = await a.api.get<Summary>('/api/dashboard/summary');
	render((await load<PageModule>(PAGE_PATH)).default, {});
	await expect.element(page.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
	expect(summary.topRules.length).toBeGreaterThan(0);
	return summary;
}

describe('AC3 rule codes and the audit trail follow the role', () => {
	it.each(['compliance_officer', 'admin'] as const)('AC3 a %s sees each rule code as a link to its rule, and the Audit trail link', async (role) => {
		const summary = await open(role);
		const rows = [...panel('Top rules (30 days)').querySelectorAll('tbody tr')];
		expect(rows).toHaveLength(summary.topRules.length);
		rows.forEach((row, i) => {
			const link = row.querySelector('td a');
			expect(norm(link?.textContent), `row ${i}`).toBe(summary.topRules[i].code);
			expect(parts(link?.getAttribute('href')).path).toBe(`/rules/${summary.topRules[i].id}`);
		});
		const audit = [...panel('Recent activity').querySelectorAll('header a')].filter((x) => norm(x.textContent) === 'Audit trail');
		expect(audit).toHaveLength(1);
		expect(parts(audit[0].getAttribute('href'))).toEqual({ path: '/admin/audit', query: [] });
	});

	it.each(['analyst', 'investigator'] as const)('AC3 an %s sees rule codes as plain text and no Audit trail link', async (role) => {
		const summary = await open(role);
		const rows = [...panel('Top rules (30 days)').querySelectorAll('tbody tr')];
		expect(rows).toHaveLength(summary.topRules.length);
		rows.forEach((row, i) => {
			expect(row.querySelector('a'), `row ${i}`).toBeNull();
			expect(norm(row.querySelector('td')?.textContent)).toContain(summary.topRules[i].code);
		});
		expect(document.querySelectorAll('a[href="/admin/audit"]')).toHaveLength(0);
		expect([...document.querySelectorAll('a')].filter((x) => norm(x.textContent) === 'Audit trail')).toHaveLength(0);
	});
});
