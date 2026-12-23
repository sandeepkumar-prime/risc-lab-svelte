// RISC-62 AC4: the system page behaves as the old one (risc-lab cba2465, features/admin/system-settings.component.ts),
// rendered in Chromium over the in-browser mock back end: presets, the latency check, what Apply stores and its two
// messages, the Reset question, the nine counts, the public data sources, and storage used and theme refreshed when the
// old page refreshed them (on user events, and once the 300 ms delayed save has run; probe in docs/cards/RISC-62.md,
// Plan). The Build line is as answered (RISC-Q136, item 2). Confirming Reset reloads the page, which a component test
// cannot survive: the e2e spec "reset discards all changes and reseeds" (AC1) shows it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { mockDb } from '../../lib/core/http/api';
import { referenceData, type FxRates, type MockSettings } from '../../lib/core/reference';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { button, settle, sleep, text, until } from '../risc-57/harness';

vi.mock('$app/state', async () => await import('./page-url.svelte'));
vi.mock('$app/navigation', async () => ({ goto: (await import('./page-url.svelte')).goto }));

import Page from '../../routes/(app)/admin/system/+page.svelte';

const BASE: MockSettings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: true };
const FX: FxRates = { base: 'USD', rates: { USD: 1 }, updatedAt: '2026-12-01T10:05:00.000Z', source: 'live' };

const input = (c: HTMLElement, label: string) => {
	const l = Array.from(c.querySelectorAll('label.field')).find((x) => text(x.querySelector('.field__label')).startsWith(label));
	if (!l) throw new Error(`no field "${label}" (RISC-62 is not built yet)`);
	return l.querySelector('input')!;
};
const persist = (c: HTMLElement) => c.querySelector<HTMLInputElement>('label.toggle-row input[type="checkbox"]')!;
const dd = (c: HTMLElement, term: string) => {
	const dt = Array.from(c.querySelectorAll('dl.dl dt')).find((x) => text(x) === term);
	return text(dt?.nextElementSibling);
};
const fill = (el: HTMLInputElement, value: string) => {
	el.value = value;
	el.dispatchEvent(new Event('input', { bubbles: true }));
};
const kb = () => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format((localStorage.getItem('riskguard.mockdb')?.length ?? 0) / 1024)} KB`;

let countries: { resolve: (v: unknown) => void };
let fx: { resolve: (v: FxRates) => void };

async function open(): Promise<HTMLElement> {
	const { container } = await render(Page);
	await settle();
	if (!container.querySelector('.kv-grid')) throw new Error('no counts (RISC-62 is not built yet)');
	return container;
}

beforeEach(() => {
	mockDb.settings = { ...BASE };
	mockDb.reset();
	mockDb.flush();
	toast.toasts = [];
	delete document.documentElement.dataset['theme'];
	vi.spyOn(referenceData, 'countries').mockImplementation(() => new Promise((resolve) => (countries = { resolve: resolve as (v: unknown) => void })));
	vi.spyOn(referenceData, 'fx').mockImplementation(() => new Promise((resolve) => (fx = { resolve })));
});

afterEach(() => {
	vi.restoreAllMocks();
	confirm.resolve(false);
	mockDb.settings = { ...BASE, persist: false };
	delete document.documentElement.dataset['theme'];
});

describe('RISC-62 AC4 the system page, texts and counts', () => {
	it('AC4 the four cards have the old titles and texts, and the Build line is as answered', async () => {
		const c = await open();
		expect(Array.from(c.querySelectorAll('h2.card__title')).map((h) => text(h))).toStrictEqual(['Mock API behaviour', 'Demo data', 'Public data sources', 'Session']);
		expect(text(c.querySelector('section.card p.muted'))).toBe('Every /api/* call is served in the browser by an HTTP interceptor. Tune it to exercise loading and error states.');
		expect(text(c.querySelector('.field__hint'))).toBe('Fails that share of requests with HTTP 503 so you can see error and retry states.');
		expect(text(c.querySelector('label.toggle-row'))).toBe('Persist demo data in this browser Saves changes to localStorage so they survive a reload.');
		expect(Array.from(c.querySelectorAll('.form-actions button')).map((b) => text(b))).toStrictEqual(['Instant', 'Slow network', 'Flaky', 'Apply settings']);
		expect(text(c.querySelector('.callout--danger strong'))).toBe('Reset demo data');
		expect(text(c.querySelector('.callout--danger p'))).toBe('Discards every alert decision, case, SAR, onboarding and setting change, then reseeds.');
		expect(Array.from(c.querySelectorAll('dl.dl dt')).map((d) => text(d))).toStrictEqual(['Build', 'Storage used', 'Theme']);
		expect(dd(c, 'Build')).toBe('SvelteKit 3 · Svelte 5');
		expect(dd(c, 'Theme')).toBe('Light');
	});

	it('AC4 the nine counts and the seed line come from the demo data', async () => {
		const c = await open();
		const s = mockDb.state as unknown as { audit: unknown[]; version: number };
		expect(Array.from(c.querySelectorAll('.kv-grid > div')).map((d) => [text(d.querySelector('span')), text(d.querySelector('strong'))])).toStrictEqual([
			['Customers', '140'],
			['Transactions', '2,656'],
			['Alerts', '249'],
			['Cases', '55'],
			['SARs', '29'],
			['Watchlist entries', '180'],
			['Screenings', '25'],
			['Audit entries', s.audit.length.toLocaleString('en-US')],
			['Users', '8']
		]);
		expect(text(c.querySelector('.card:nth-child(2) p.muted'))).toMatch(new RegExp(`^Generated deterministically on \\w{3} \\d{1,2}, \\d{4}, \\d{1,2}:\\d{2} (AM|PM)\\. Seed version ${s.version}\\.$`));
	});

	it('AC4 the sources read "0 countries" and show no FX row while loading, then the count and the FX row', async () => {
		const c = await open();
		const items = () => Array.from(c.querySelectorAll('.source-list li'));
		expect(items()).toHaveLength(1);
		expect(text(items()[0])).toContain('Country reference data');
		expect(text(items()[0])).toContain('jsDelivr · world-countries dataset, with a bundled fallback list');
		expect(text(items()[0].querySelector('.badge'))).toBe('0 countries');
		countries.resolve(Array.from({ length: 47 }));
		fx.resolve(FX);
		await settle();
		expect(text(items()[0].querySelector('.badge'))).toBe('47 countries');
		expect(items()).toHaveLength(2);
		expect(text(items()[1])).toContain('FX rates');
		expect(text(items()[1])).toContain('open.er-api.com · base USD ·');
		expect(text(items()[1].querySelector('.badge'))).toBe('Live');
	});
});

describe('RISC-62 AC4 the system page, the form', () => {
	it('AC4 the presets fill the fields and the failure label', async () => {
		const c = await open();
		button(c, 'Slow network').click();
		await settle();
		expect([input(c, 'Min latency (ms)').value, input(c, 'Max latency (ms)').value]).toStrictEqual(['1200', '2500']);
		button(c, 'Flaky').click();
		await settle();
		expect([input(c, 'Min latency (ms)').value, input(c, 'Max latency (ms)').value]).toStrictEqual(['150', '550']);
		expect(text(c.querySelector('label.field:has(input[type="range"]) .field__label'))).toBe('Random failure rate: 25%');
		button(c, 'Instant').click();
		await settle();
		expect(text(c.querySelector('label.field:has(input[type="range"]) .field__label'))).toBe('Random failure rate: 0%');
	});

	it('AC4 max below min shows the old error and disables Apply', async () => {
		const c = await open();
		fill(input(c, 'Min latency (ms)'), '900');
		fill(input(c, 'Max latency (ms)'), '100');
		await settle();
		expect(text(c.querySelector('.field__error'))).toBe('Max latency must be greater than or equal to min latency.');
		expect(button(c, 'Apply settings').disabled).toBe(true);
		fill(input(c, 'Max latency (ms)'), '900');
		await settle();
		expect(c.querySelector('.field__error')).toBeNull();
		expect(button(c, 'Apply settings').disabled).toBe(false);
	});

	it('AC4 Apply stores numbers, emptied boxes as 0, and toasts the old messages', async () => {
		const c = await open();
		const update = vi.spyOn(mockDb, 'updateSettings');
		fill(input(c, 'Min latency (ms)'), '');
		fill(input(c, 'Max latency (ms)'), '');
		await settle();
		button(c, 'Apply settings').click();
		await settle();
		expect(update.mock.calls).toStrictEqual([[{ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }]]);
		expect(toast.toasts.map((t) => [t.kind, t.title, t.message])).toStrictEqual([['success', 'Mock API updated', 'Settings applied.']]);
		button(c, 'Flaky').click();
		await settle();
		button(c, 'Apply settings').click();
		await settle();
		expect(update.mock.calls[1]).toStrictEqual([{ minLatency: 150, maxLatency: 550, failureRate: 0.25, persist: true }]);
		expect(toast.toasts.at(-1)?.message).toBe('25% of requests will fail.');
	});

	it('AC4 storage used reads 0 KB at once when persistence is turned off and applied, and comes back after the delayed save', async () => {
		const c = await open();
		// The set-up's mockDb.reset() deleted the stored demo data and nothing is stored until the next write, so the old
		// page reads 0 KB here too (RISC-Q137: expect what the old app shows).
		expect(dd(c, 'Storage used')).toBe(kb());
		expect(dd(c, 'Storage used')).toBe('0 KB');
		persist(c).click();
		await settle();
		button(c, 'Apply settings').click();
		await settle();
		expect(dd(c, 'Storage used')).toBe('0 KB');
		persist(c).click();
		await settle();
		button(c, 'Apply settings').click();
		await sleep(700);
		await settle();
		expect(dd(c, 'Storage used')).toBe(kb());
		expect(dd(c, 'Storage used')).not.toBe('0 KB');
	});

	it('AC4 the theme is read again at the next user event, not on its own', async () => {
		const c = await open();
		document.documentElement.dataset['theme'] = 'dark';
		await sleep(50);
		await settle();
		expect(dd(c, 'Theme')).toBe('Light');
		document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await settle();
		expect(dd(c, 'Theme')).toBe('Dark');
	});

	it('AC4 Reset asks the old question; Cancel changes nothing', async () => {
		const c = await open();
		const ask = vi.spyOn(confirm, 'ask');
		const reset = vi.spyOn(mockDb, 'reset');
		button(c, 'Reset').click();
		await until(() => ask.mock.calls.length === 1, 'the Reset question');
		expect(ask.mock.calls[0][0]).toMatchObject({
			title: 'Reset all demo data?',
			message: 'This cannot be undone. The app will reload with freshly generated data.',
			confirmLabel: 'Reset and reload',
			danger: true
		});
		confirm.resolve(false);
		await settle();
		expect(reset).not.toHaveBeenCalled();
	});
});
