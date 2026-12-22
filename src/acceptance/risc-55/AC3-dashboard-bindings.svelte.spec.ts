// RISC-55 AC3, added after the blind review: what each part of the page is fed, so that a part given the wrong
// field, unit, text or icon fails here (AC3-dashboard-page checks the rest and is unchanged). Expected values are the
// old template's (risc-lab cba2465, features/dashboard/dashboard.component.html). Leaving the page cancels the load
// in flight, as the old async pipe unsubscribed when the component was destroyed. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import Icon from '../../lib/components/Icon.svelte';
import LineChart from '../../lib/components/LineChart.svelte';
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

let a: ApiModule;
let m: AuthModule;
let f: FormatModule;
let Page: PageModule['default'];
let real: Summary;

/** Answers every summary request with `answer`; other requests go to the mock back end. Returns the signals sent. */
function summaryAnswers(answer: () => Promise<Summary>): (AbortSignal | undefined)[] {
	const signals: (AbortSignal | undefined)[] = [];
	const original = a.api.get.bind(a.api);
	vi.spyOn(a.api, 'get').mockImplementation(((url: string, options?: { signal?: AbortSignal }) => {
		if (!isSummary(url)) return original(url, options);
		signals.push(options?.signal);
		return answer();
	}) as ApiModule['api']['get']);
	return signals;
}

async function shown() {
	await expect.element(page.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
}

/** An icon as "<shape>@<width>"; `drawn` is the same for an Icon drawn on its own with that name and size. */
const iconIn = (el: Element | null | undefined) => {
	const svg = el?.querySelector('app-icon svg');
	return `${svg?.querySelector('path')?.getAttribute('d')}@${svg?.getAttribute('width')}`;
};
async function drawn(name: string, size: number): Promise<string> {
	const { container } = await render(Icon, { name, size });
	return iconIn(container);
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

describe('AC3 leaving the page', () => {
	it('AC3 leaving while the first load is in flight cancels its request', async () => {
		const signals = summaryAnswers(() => new Promise<Summary>(() => {}));
		const screen = await render(Page, {});
		await expect.poll(() => signals.length).toBe(1);
		expect(signals[0]?.aborted).toBe(false);
		await screen.unmount();
		await expect.poll(() => signals[0]?.aborted).toBe(true);
	});

	it('AC3 leaving while a Refresh is in flight cancels that request', async () => {
		let first = true;
		const signals = summaryAnswers(() => {
			if (!first) return new Promise<Summary>(() => {});
			first = false;
			return Promise.resolve(structuredClone(real));
		});
		const screen = await render(Page, {});
		await shown();
		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect.poll(() => signals.length).toBe(2);
		expect(signals[1]?.aborted).toBe(false);
		await screen.unmount();
		await expect.poll(() => signals[1]?.aborted).toBe(true);
	});
});

describe('AC3 what each part is fed', () => {
	it('AC3 the page header: subtitle, Refresh and My queue with their icons, and the document title', async () => {
		await render(Page, {});
		await shown();
		const header = document.querySelector('app-page-header');
		expect(norm(header?.querySelector('.page-header__text p')?.textContent)).toBe('Here is the current state of your financial crime programme.');
		const refresh = header?.querySelector('button.btn.btn--secondary');
		const queue = header?.querySelector('a.btn.btn--primary');
		expect(norm(refresh?.textContent)).toBe('Refresh');
		expect(norm(queue?.textContent)).toBe('My queue');
		expect(parts(queue?.getAttribute('href'))).toEqual({ path: '/alerts', query: [['status', 'open'], ['assignee', 'me']] });
		expect(document.title).toBe('Dashboard · RiskGuard');
		expect(iconIn(refresh)).toBe(await drawn('refresh', 16));
		expect(iconIn(queue)).toBe(await drawn('bell', 16));
	});

	it('AC3 Alert volume: the chart draws the daily alert trend, and its tooltip counts "alerts"', async () => {
		await render(Page, {});
		await shown();
		const chart = panel('Alert volume').querySelector('app-line-chart') as HTMLElement;
		const trend = real.alertTrend;
		expect(trend.length).toBeGreaterThan(1);
		const own = (await render(LineChart, { data: trend })).container.querySelector('app-line-chart') as HTMLElement;
		for (const shape of ['path.chart__line', 'path.chart__area']) {
			expect(chart.querySelector(shape)?.getAttribute('d'), shape).toBe(own.querySelector(shape)?.getAttribute('d'));
		}
		const labels = (el: HTMLElement) => [...el.querySelectorAll('.chart__label')].map((t) => norm(t.textContent));
		expect(labels(chart)[0]).toBe(trend[0].label);
		expect(labels(chart)).toEqual(labels(own));

		const svg = chart.querySelector('svg') as SVGSVGElement;
		const box = svg.getBoundingClientRect();
		for (const [clientX, point] of [[box.left, trend[0]], [box.right, trend[trend.length - 1]]] as const) {
			svg.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX, clientY: box.top + 5 }));
			await expect.poll(() => norm(chart.querySelector('.chart__tooltip')?.textContent)).toBe(`${point.value} alerts${point.label}`);
		}
	});

	it('AC3 SLA at risk: the badge shows the priority of the alert, in its tone', async () => {
		const tones = { critical: 'danger', low: 'success' } as const;
		const priorities = ['critical', 'low'] as const;
		expect(real.slaBreaches.length).toBeGreaterThanOrEqual(2);
		summaryAnswers(() => Promise.resolve({ ...structuredClone(real), slaBreaches: priorities.map((priority, i) => ({ ...structuredClone(real.slaBreaches[i]), priority })) }));
		await render(Page, {});
		await shown();
		const badges = [...panel('SLA at risk').querySelectorAll('a.list__item app-badge .badge')];
		expect(badges.map((b) => norm(b.textContent))).toEqual(priorities.map((p) => f.statusLabel(p)));
		badges.forEach((b, i) => expect(b.classList.contains(`badge--${tones[priorities[i]]}`), priorities[i]).toBe(true));
	});

	it('AC3 Recent activity: each avatar is named for the actor, 28 pixels wide', async () => {
		await render(Page, {});
		await shown();
		const avatars = [...panel('Recent activity').querySelectorAll<HTMLElement>('ul.activity > li app-avatar .avatar')];
		expect(avatars.length).toBeGreaterThan(0);
		expect(avatars.map((v) => v.title)).toEqual(real.recentActivity.map((e) => e.actor));
		for (const v of avatars) expect(v.style.width).toBe('28px');
	});

	it('AC3 the panels: rows, headings, subtitles and table columns as the old template', async () => {
		await render(Page, {});
		await shown();
		const rows = [...document.querySelectorAll('div.grid.mt')].map((g) => ({
			grid: [...g.classList].find((c) => c.startsWith('grid--')),
			panels: [...g.querySelectorAll(':scope > section.card')].map((s) => [norm(s.querySelector('h2')?.textContent), norm(s.querySelector('h2 + p.muted')?.textContent)])
		}));
		expect(rows).toEqual([
			{ grid: 'grid--2-1', panels: [['Alert volume', 'Alerts generated per day, last 30 days'], ['Customer risk', 'Distribution by risk rating']] },
			{ grid: 'grid--3', panels: [['Alerts by scenario', 'All-time volume per typology'], ['Case pipeline', 'Cases by workflow stage'], ['Top rules (30 days)', 'Alert volume and false-positive rate']] },
			{ grid: 'grid--2', panels: [['SLA at risk', 'Open alerts due within 24 hours or overdue'], ['Recent activity', 'Latest events across the platform']] }
		]);
		expect([...panel('Top rules (30 days)').querySelectorAll('thead th')].map((t) => norm(t.textContent))).toEqual(['Rule', 'Alerts', 'FP rate']);
	});

	it('AC3 the icons of the stat cards, the handling chip and the SLA empty state', async () => {
		summaryAnswers(() => Promise.resolve({ ...structuredClone(real), slaBreaches: [] }));
		await render(Page, {});
		await shown();
		const cards = [...document.querySelectorAll('a.stat-card')].map(iconIn);
		const chip = iconIn(panel('Alert volume').querySelector('.chip'));
		const empty = iconIn(panel('SLA at risk').querySelector('app-empty-state'));
		expect(cards).toEqual([await drawn('bell', 20), await drawn('folder', 20), await drawn('users', 20), await drawn('file', 20)]);
		expect(chip).toBe(await drawn('clock', 14));
		expect(empty).toBe(await drawn('check', 28));
	});
});
