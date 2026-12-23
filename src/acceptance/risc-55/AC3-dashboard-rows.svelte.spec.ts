// RISC-55 AC3, added after the third blind review: the lists on the page show every row of the summary, in its order,
// so a list cut short fails here (AC3-dashboard-page checks SLA at risk and Top rules on two and three rows only, and
// is unchanged). The summary is the mock back end's own, not a stand-in. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import {
	API_PATH,
	AUTH_PATH,
	DEMO_PASSWORD,
	FORMAT_PATH,
	PAGE_PATH,
	SESSION_KEY,
	USERS,
	load,
	norm,
	panel,
	parts,
	type ApiModule,
	type AuthModule,
	type FormatModule,
	type PageModule,
	type Summary
} from './modules';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()), beforeNavigate: vi.fn(), afterNavigate: vi.fn() }));

let m: AuthModule;
let f: FormatModule;
let Page: PageModule['default'];
let real: Summary;

beforeEach(async () => {
	const a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	f = await load<FormatModule>(FORMAT_PATH);
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
	await m.auth.login(USERS.analyst, DEMO_PASSWORD);
	real = structuredClone(await a.api.get<Summary>('/api/dashboard/summary'));
	Page = (await load<PageModule>(PAGE_PATH)).default;
	await render(Page, {});
	await expect.element(page.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
});

afterEach(() => {
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

describe('AC3 every row of the summary is shown', () => {
	it('AC3 SLA at risk: one row per alert, all six, in order, each with its badge, link, texts and due time', () => {
		expect(real.slaBreaches, 'the seed fills the list to its limit').toHaveLength(6);
		const rows = [...panel('SLA at risk').querySelectorAll('ul.list > li')].map((li) => ({
			path: parts(li.querySelector('a.list__item')?.getAttribute('href')).path,
			badge: norm(li.querySelector('app-badge')?.textContent),
			customer: norm(li.querySelector('.list__main strong')?.textContent),
			alert: norm(li.querySelector('.list__main .muted')?.textContent),
			due: norm(li.querySelector('.list__meta')?.textContent),
			marked: li.querySelector('.list__meta')?.classList.contains('text-danger')
		}));
		expect(rows).toEqual(
			real.slaBreaches.map((x) => ({
				path: `/alerts/${x.id}`,
				badge: f.statusLabel(x.priority),
				customer: x.customerName,
				alert: `${x.id} · ${x.ruleName}`,
				due: `${f.isPast(x.dueAt) ? 'Overdue' : 'Due'} ${f.relativeTime(x.dueAt)}`,
				marked: f.isPast(x.dueAt)
			}))
		);
	});

	it('AC3 Top rules: one row per rule, all five, in order', () => {
		expect(real.topRules).toHaveLength(5);
		const rows = [...panel('Top rules (30 days)').querySelectorAll('tbody tr')].map((tr) => ({
			name: norm(tr.querySelector('td .muted.small')?.textContent),
			cells: [...tr.querySelectorAll('td.num')].map((td) => norm(td.textContent))
		}));
		expect(rows).toEqual(real.topRules.map((r) => ({ name: r.name, cells: [String(r.alerts), `${r.fpRate}%`] })));
	});
});
