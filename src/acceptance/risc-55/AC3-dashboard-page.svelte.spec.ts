// RISC-55 AC3: the rendered page shows what the old template showed (risc-lab cba2465,
// features/dashboard/dashboard.component.html) for each state of the summary load: while loading, four card and two
// panel skeletons; on a failure, the error message and a "Try again" that loads again; on success, each stat card's
// value, hint, tone and link, each panel's data, the SLA empty state when there is none, "Overdue"/"Due" with the
// danger mark for a past due time, the FP rate marked over 70. Refresh and "Try again" cancel a load still in flight
// (its request's signal aborts, as the old switchMap unsubscribed) and only the latest answer shows. The real
// summary comes from the mock back end; where a state needs it, the summary request is answered by a stand-in on
// RISC-11's `api`. Role rules are in AC3-dashboard-roles. In Chromium.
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
	isSummary,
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

const RISK_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

let a: ApiModule;
let m: AuthModule;
let f: FormatModule;
let Page: PageModule['default'];
let real: Summary;

interface Call { signal?: AbortSignal; resolve(s: Summary): void; reject(e: unknown): void }

/** Answers every summary request with a promise the test settles; other requests go to the mock back end. */
function standIn(): Call[] {
	const calls: Call[] = [];
	const original = a.api.get.bind(a.api);
	vi.spyOn(a.api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		if (!isSummary(url)) return original(url, options);
		return new Promise<Summary>((resolve, reject) => calls.push({ signal: options?.signal, resolve, reject }));
	}) as ApiModule['api']['get']);
	return calls;
}

/** Answers every summary request with `change` applied to a copy of the real summary. */
function changed(change: (s: Summary) => void) {
	const original = a.api.get.bind(a.api);
	vi.spyOn(a.api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		if (!isSummary(url)) return original(url, options);
		const s = structuredClone(real);
		change(s);
		return Promise.resolve(s);
	}) as ApiModule['api']['get']);
}

const statCards = () => [...document.querySelectorAll<HTMLAnchorElement>('a.stat-card')];
const skeletons = (kind: 'card' | 'panel') => document.querySelectorAll(`.skeleton.skeleton--${kind}`).length;

async function shown() {
	await expect.element(page.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
}

beforeEach(async () => {
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
	f = await load<FormatModule>(FORMAT_PATH);
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	localStorage.removeItem(SESSION_KEY);
	await m.auth.login(USERS.analyst, DEMO_PASSWORD);
	real = structuredClone(await a.api.get<Summary>('/api/dashboard/summary'));
	Page = (await load<PageModule>(PAGE_PATH)).default;
});

afterEach(() => {
	vi.restoreAllMocks();
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

describe('AC3 the loading and error states', () => {
	it('AC3 while the summary loads: four card skeletons in the stats grid and two panel skeletons below', async () => {
		const calls = standIn();
		render(Page, {});
		await expect.poll(() => calls.length).toBe(1);
		await expect.poll(() => skeletons('card')).toBe(4);
		expect(document.querySelectorAll('.grid.grid--stats > .skeleton.skeleton--card')).toHaveLength(4);
		expect(document.querySelectorAll('.grid.grid--2-1.mt > .skeleton.skeleton--panel')).toHaveLength(2);
		expect(statCards()).toHaveLength(0);
	});

	it('AC3 a failed load shows the old error message; "Try again" loads again and shows the data', async () => {
		const calls = standIn();
		render(Page, {});
		await expect.poll(() => calls.length).toBe(1);
		const failure = new Error('Service unavailable');
		calls[0].reject(failure);
		const alert = page.getByRole('alert');
		await expect.element(alert).toBeInTheDocument();
		expect(norm(alert.element().querySelector('p')?.textContent)).toBe(a.errorMessage(failure));
		expect(skeletons('card')).toBe(0);
		await page.getByRole('button', { name: 'Try again' }).click();
		await expect.poll(() => calls.length).toBe(2);
		calls[1].resolve(structuredClone(real));
		await shown();
		expect(norm(statCards()[0].querySelector('.stat-card__value')?.textContent)).toBe(String(real.openAlerts));
		expect(document.querySelector('[role="alert"]')).toBeNull();
	});
});

describe('AC3 the data', () => {
	it('AC3 the four stat cards: label, value, hint, tone and link as the old template', async () => {
		render(Page, {});
		await shown();
		const d = real;
		const expected = [
			{ label: 'Open alerts', value: d.openAlerts, hint: `${d.newAlertsToday} generated in last 24h`, tone: 'blue', path: '/alerts', query: [['status', 'open']] },
			{ label: 'Active cases', value: d.openCases, hint: `${d.overdueCases} past due date`, tone: d.overdueCases ? 'red' : 'violet', path: '/cases', query: [['status', 'active']] },
			{ label: 'High-risk customers', value: d.highRiskCustomers, hint: 'High + critical rating', tone: 'amber', path: '/customers', query: [['riskLevel', 'high,critical']] },
			{ label: 'SARs filed (12 mo)', value: d.sarsFiledYtd, hint: `False-positive rate ${d.falsePositiveRate}%`, tone: 'green', path: '/sar', query: [] }
		];
		const cards = statCards();
		expect(cards).toHaveLength(4);
		cards.forEach((card, i) => {
			const e = expected[i];
			expect(norm(card.querySelector('.stat-card__label')?.textContent), `card ${i}`).toBe(e.label);
			expect(norm(card.querySelector('.stat-card__value')?.textContent), e.label).toBe(String(e.value));
			expect(norm(card.querySelector('.stat-card__hint')?.textContent), e.label).toBe(e.hint);
			expect(card.classList.contains(`stat-card--${e.tone}`), `${e.label} tone ${e.tone}`).toBe(true);
			expect(parts(card.getAttribute('href')), e.label).toEqual({ path: e.path, query: e.query });
		});
	});

	// prettier-ignore
	it.each([[0, 'violet'], [3, 'red']] as const)('AC3 with %i overdue cases, Active cases is %s', async (overdue, tone) => {
		changed((s) => (s.overdueCases = overdue));
		render(Page, {});
		await shown();
		const card = statCards()[1];
		expect(card.className).toContain(`stat-card--${tone}`);
		expect(card.className).not.toContain(`stat-card--${tone === 'red' ? 'violet' : 'red'}`);
		expect(norm(card.querySelector('.stat-card__hint')?.textContent)).toBe(`${overdue} past due date`);
	});

	it('AC3 Alert volume: the average handling chip and the line chart', async () => {
		render(Page, {});
		await shown();
		const p = panel('Alert volume');
		expect(norm(p.querySelector('.chip')?.textContent)).toBe(`Avg. handling ${real.avgHandlingHours}h`);
		expect(norm(p.querySelector('p.muted')?.textContent)).toBe('Alerts generated per day, last 30 days');
		expect(p.querySelector('app-line-chart svg')).not.toBeNull();
	});

	it('AC3 Customer risk: each rating and count in the legend, the total, and the old risk colours in order', async () => {
		render(Page, {});
		await shown();
		const p = panel('Customer risk');
		const legend = [...p.querySelectorAll('.donut__legend li')].map((li) => norm(li.textContent));
		expect(legend).toEqual(real.riskDistribution.map((x) => `${f.statusLabel(x.label)}${x.value}`));
		expect(norm(p.querySelector('.donut__total')?.textContent)).toBe(String(real.riskDistribution.reduce((s, x) => s + x.value, 0)));
		expect(norm(p.querySelector('.donut__caption')?.textContent)).toBe('customers');
		const strokes = [...p.querySelectorAll('circle')].map((c) => c.getAttribute('stroke')).filter((s) => s !== 'var(--border)');
		expect(strokes).toEqual(real.riskDistribution.map((_, i) => RISK_COLORS[i % RISK_COLORS.length]));
	});

	it('AC3 Alerts by scenario and Case pipeline: each label and value', async () => {
		render(Page, {});
		await shown();
		for (const [title, data] of [['Alerts by scenario', real.alertsByScenario], ['Case pipeline', real.casesByStatus]] as const) {
			const rows = [...panel(title).querySelectorAll('.bar-list__row')].map((r) => norm(r.textContent));
			expect(rows, title).toEqual(data.map((x) => `${f.statusLabel(x.label)}${x.value}`));
		}
	});

	it('AC3 Top rules: code, name, alerts and FP rate per rule, the rate marked only over 70', async () => {
		changed((s) => {
			s.topRules = s.topRules.slice(0, 3);
			s.topRules[0].fpRate = 70;
			s.topRules[1].fpRate = 71;
			s.topRules[2].fpRate = 12;
		});
		render(Page, {});
		await shown();
		const rows = [...panel('Top rules (30 days)').querySelectorAll('tbody tr')];
		expect(rows).toHaveLength(3);
		const rules = real.topRules.slice(0, 3);
		rows.forEach((row, i) => {
			const cells = row.querySelectorAll('td');
			expect(norm(norm(cells[0].textContent).replace(rules[i].name, ''))).toBe(rules[i].code);
			expect(norm(cells[0].querySelector('.muted.small')?.textContent)).toBe(rules[i].name);
			expect(norm(cells[1].textContent)).toBe(String(rules[i].alerts));
			const rate = cells[2].querySelector('span');
			expect(norm(rate?.textContent)).toBe(`${[70, 71, 12][i]}%`);
			expect(rate?.classList.contains('text-danger'), `fpRate ${[70, 71, 12][i]}`).toBe(i === 1);
		});
	});

	it('AC3 SLA at risk: each alert links to its page with badge, customer, id and rule, and "Overdue" marked or "Due" plain', async () => {
		const past = new Date(Date.now() - 3 * 3600_000).toISOString();
		const future = new Date(Date.now() + 5 * 3600_000).toISOString();
		changed((s) => {
			s.slaBreaches = real.slaBreaches.slice(0, 2).map((x, i) => ({ ...x, dueAt: i === 0 ? past : future }));
		});
		expect(real.slaBreaches.length).toBeGreaterThanOrEqual(2);
		render(Page, {});
		await shown();
		const p = panel('SLA at risk');
		expect(parts(p.querySelector('header a')?.getAttribute('href'))).toEqual({ path: '/alerts', query: [['status', 'open'], ['sort', 'dueAt'], ['dir', 'asc']] });
		expect(norm(p.querySelector('header a')?.textContent)).toBe('View all');
		expect(p.querySelector('app-empty-state')).toBeNull();
		const items = [...p.querySelectorAll<HTMLAnchorElement>('ul.list > li > a.list__item')];
		expect(items).toHaveLength(2);
		items.forEach((item, i) => {
			const x = real.slaBreaches[i];
			const due = i === 0 ? past : future;
			expect(parts(item.getAttribute('href')).path).toBe(`/alerts/${x.id}`);
			expect(item.querySelector('app-badge')).not.toBeNull();
			expect(norm(item.querySelector('.list__main strong')?.textContent)).toBe(x.customerName);
			expect(norm(item.querySelector('.list__main .muted')?.textContent)).toBe(`${x.id} · ${x.ruleName}`);
			const meta = item.querySelector('.list__meta');
			expect(norm(meta?.textContent)).toBe(`${i === 0 ? 'Overdue' : 'Due'} ${f.relativeTime(due)}`);
			expect(meta?.classList.contains('text-danger'), `item ${i}`).toBe(i === 0);
		});
	});

	it('AC3 SLA at risk with none: the "No SLA risks" empty state', async () => {
		changed((s) => (s.slaBreaches = []));
		render(Page, {});
		await shown();
		const p = panel('SLA at risk');
		const empty = p.querySelector('app-empty-state');
		expect(empty).not.toBeNull();
		expect(norm(empty?.querySelector('h3')?.textContent)).toBe('No SLA risks');
		expect(norm(empty?.querySelector('p')?.textContent)).toBe('Every open alert is within its service level.');
		expect(p.querySelectorAll('a.list__item')).toHaveLength(0);
	});

	it('AC3 Recent activity: avatar, actor, details, and action · entity · relative time per event', async () => {
		render(Page, {});
		await shown();
		const items = [...panel('Recent activity').querySelectorAll('ul.activity > li')];
		expect(items).toHaveLength(real.recentActivity.length);
		expect(items.length).toBeGreaterThan(0);
		items.forEach((li, i) => {
			const e = real.recentActivity[i];
			expect(li.querySelector('app-avatar')).not.toBeNull();
			expect(norm(li.querySelector('p')?.textContent)).toBe(`${e.actor} ${e.details}`);
			expect(norm(li.querySelector('p strong')?.textContent)).toBe(e.actor);
			expect(norm(li.querySelector('.muted.small')?.textContent)).toBe(`${e.action} · ${e.entityId} · ${f.relativeTime(e.at)}`);
		});
	});
});

describe('AC3 Refresh and "Try again" keep only the latest load', () => {
	it('AC3 Refresh shows the skeletons again, cancels the load in flight, and only the latest answer shows', async () => {
		const calls = standIn();
		render(Page, {});
		await expect.poll(() => calls.length).toBe(1);
		calls[0].resolve({ ...structuredClone(real), openAlerts: 101 });
		await shown();

		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect.poll(() => calls.length).toBe(2);
		await expect.poll(() => skeletons('card')).toBe(4);
		expect(statCards()).toHaveLength(0);

		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect.poll(() => calls.length).toBe(3);
		expect(calls[1].signal?.aborted, 'the superseded request is cancelled').toBe(true);
		expect(calls[2].signal?.aborted).toBe(false);

		calls[2].resolve({ ...structuredClone(real), openAlerts: 303 });
		calls[1].resolve({ ...structuredClone(real), openAlerts: 202 });
		await shown();
		await new Promise((r) => setTimeout(r, 50));
		expect(norm(statCards()[0].querySelector('.stat-card__value')?.textContent)).toBe('303');
	});

	it('AC3 a load started by "Try again" is cancelled by a later Refresh, and only the latest answer shows', async () => {
		const calls = standIn();
		render(Page, {});
		await expect.poll(() => calls.length).toBe(1);
		calls[0].reject(new Error('Service unavailable'));
		await page.getByRole('button', { name: 'Try again' }).click();
		await expect.poll(() => calls.length).toBe(2);
		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect.poll(() => calls.length).toBe(3);
		expect(calls[1].signal?.aborted, 'the retry is cancelled').toBe(true);
		calls[2].resolve({ ...structuredClone(real), openAlerts: 303 });
		calls[1].reject(new Error('late failure'));
		await shown();
		await new Promise((r) => setTimeout(r, 50));
		expect(norm(statCards()[0].querySelector('.stat-card__value')?.textContent)).toBe('303');
		expect(document.querySelector('[role="alert"]')).toBeNull();
	});
});
