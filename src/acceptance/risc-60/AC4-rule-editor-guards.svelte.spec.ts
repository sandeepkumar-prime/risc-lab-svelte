// RISC-60 AC4, the rule editor's guards and controls, in Chromium (added in Build after the blind review: nothing
// tested the read-only path or the order of loads). The old RuleEditorComponent (risc-lab cba2465,
// features/rules/rule-editor.component.{ts,html}): for anyone but a compliance officer or an admin the form is
// disabled (form.disable()), the read-only banner shows, Publish and Discard are not drawn, and the backtest still
// runs, with the saved thresholds as both current and proposed; a change of id loads again and the newest id wins
// (switchMap), the older answer or error being dropped, the previous rule staying on screen until then; a failed
// load shows "Could not load rule"; Publish and Discard are disabled while a publish is in flight, and a failed
// publish keeps the edit; Run backtest reads "Running…" and is disabled while it runs; Enter in the form publishes
// nothing; the slider is an edit; the leave question goes on or stays. The page reads RISC-11's real api over the
// in-browser mock back end (harness.svelte.ts); spies on api hold, order or fail its answers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { api, errorMessage, HttpError, mockDb } from '../../lib/core/http/api';
import type { Rule, RuleParam } from '../../lib/core/models';
import { auth } from '../../lib/core/services/auth.svelte';
import { confirm } from '../../lib/core/services/confirm.svelte';
import { toast } from '../../lib/core/services/toast.svelte';
import { button, fresh, navigateAway, norm, settle, until } from './harness.svelte';
import { nav, page } from './stand-ins.svelte';

vi.mock('$app/navigation', async () => (await import('./stand-ins.svelte')).navigation);
vi.mock('$app/state', async () => ({ page: (await import('./stand-ins.svelte')).page }));

import Page from '../../routes/(app)/rules/[id]/+page.svelte';

const backendRules = () => (mockDb.state as unknown as { rules: Rule[] }).rules;
const saved = (id: string): Rule => structuredClone(backendRules().find((r) => r.id === id)!);

const BANNER = 'Read-only. Only compliance officers and administrators can change detection logic.';
const CASH: RuleParam = { key: 'threshold', label: 'Cash threshold', value: 10000, unit: 'USD', min: 1000, max: 100000 };

const USERS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	compliance_officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};

async function signInAs(email: string): Promise<void> {
	auth.logout(false);
	await auth.login(email, 'demo123');
}

function deferred<T>() {
	let resolve!: (v: T) => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

/** Holds each GET /api/rules/<id> until the test answers it, in the order the test chooses. */
function holdLoads() {
	const held = new Map<string, ReturnType<typeof deferred<Rule>>>();
	const get = api.get.bind(api);
	vi.spyOn(api, 'get').mockImplementation(((url: string) => {
		const m = /^\/api\/rules\/([^/]+)$/.exec(url);
		if (!m) return get(url);
		const d = deferred<Rule>();
		held.set(m[1]!, d);
		return d.promise;
	}) as typeof api.get);
	return held;
}

afterEach(() => {
	confirm.resolve(false);
	vi.restoreAllMocks();
});

const title = (c: HTMLElement) => norm(c.querySelector('h1')?.textContent);
const text = (c: HTMLElement) => norm(c.textContent);
const number = (c: HTMLElement, key = 'threshold') => c.querySelector<HTMLInputElement>(`input[type="number"]#p-${key}`)!;
const range = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[type="range"]')!;
const publish = (c: HTMLElement) => button(c, /^Publish v\d+$/);
const discard = (c: HTMLElement) => button(c, 'Discard');
const runBacktest = (c: HTMLElement) => button(c, /^(Run backtest|Running…)$/)!;
const lookback = (c: HTMLElement) => c.querySelector<HTMLSelectElement>('select[aria-label="Lookback period"]')!;
const description = (c: HTMLElement) => c.querySelector<HTMLTextAreaElement>('textarea')!;
const formControls = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('form input, form textarea')];

async function open(id = 'R001', email = USERS.compliance_officer): Promise<HTMLElement> {
	await fresh(id);
	if (email !== USERS.compliance_officer) await signInAs(email);
	const c = (await render(Page)).container;
	await until(() => c.querySelector('input[type="number"]') && runBacktest(c), 'the rule editor');
	return c;
}

async function fill(el: HTMLInputElement | HTMLTextAreaElement, value: string): Promise<void> {
	await userEvent.fill(el, value);
	await settle();
}

describe('AC4 a read-only user sees the rule and may backtest it, nothing more', () => {
	for (const role of ['analyst', 'investigator'] as const) {
		it(`AC4 ${role}: the banner, no Publish or Discard, every threshold, severity and the description disabled`, async () => {
			const c = await open('R002', USERS[role]);
			expect(norm(c.querySelector('.banner')?.textContent)).toBe(BANNER);
			expect(publish(c)).toBeUndefined();
			expect(discard(c)).toBeUndefined();
			expect(c.querySelector('a[href^="/alerts"]')).not.toBeNull();
			const controls = formControls(c);
			// R002: four sliders, four number inputs, four severity options and the description.
			expect(controls).toHaveLength(13);
			for (const el of controls) expect(el.disabled, `${el.tagName} ${el.getAttribute('type') ?? ''} ${el.getAttribute('aria-label') ?? el.id}`).toBe(true);
			expect(c.querySelector('.field__error')).toBeNull();
			expect(c.querySelector('.chip')).toBeNull();
			expect(lookback(c).disabled).toBe(false);
			expect(runBacktest(c).disabled).toBe(false);
			expect(navigateAway().cancelled).toBe(false);
		});

		it(`AC4 ${role}: Run backtest is enabled and sends the saved thresholds as both current and proposed`, async () => {
			const post = vi.spyOn(api, 'post');
			const c = await open('R001', USERS[role]);
			runBacktest(c).click();
			await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
			const calls = (post.mock.calls as unknown[][]).filter((a) => String(a[0]).endsWith('/backtest')).map((a) => [a[0], a[1]]);
			expect(calls).toEqual([
				['/api/rules/R001/backtest', { params: [CASH], days: 90 }],
				['/api/rules/R001/backtest', { params: [CASH], days: 90 }]
			]);
		});
	}

	for (const role of ['compliance_officer', 'admin'] as const) {
		it(`AC4 an editor (${role}): no banner, Publish and Discard drawn, every control enabled`, async () => {
			const c = await open('R002', USERS[role]);
			expect(c.querySelector('.banner')).toBeNull();
			expect(text(c)).not.toContain('Read-only.');
			expect(publish(c)).toBeDefined();
			expect(discard(c)).toBeDefined();
			for (const el of formControls(c)) expect(el.disabled).toBe(false);
		});
	}
});

describe('AC4 a change of id loads again and the newest id wins', () => {
	it('AC4 an older load that answers last is dropped', async () => {
		await fresh('R001');
		const held = holdLoads();
		const c = (await render(Page)).container;
		await until(() => held.get('R001'), 'the R001 load');
		page.params = { id: 'R002' };
		await until(() => held.get('R002'), 'the R002 load');
		held.get('R002')!.resolve(saved('R002'));
		await until(() => title(c).startsWith('TM-STR-01'), 'R002 on screen');
		held.get('R001')!.resolve(saved('R001'));
		await settle();
		expect(title(c)).toMatch(/^TM-STR-01 · Cash structuring below threshold\b/);
		expect(c.querySelectorAll('input[type="number"]')).toHaveLength(4);
		expect(number(c).value).toBe('10000');
		expect(number(c, 'bandPct').value).toBe('20');
	});

	it('AC4 an older load that fails last shows no error', async () => {
		await fresh('R001');
		const held = holdLoads();
		const c = (await render(Page)).container;
		await until(() => held.get('R001'), 'the R001 load');
		page.params = { id: 'R002' };
		await until(() => held.get('R002'), 'the R002 load');
		held.get('R002')!.resolve(saved('R002'));
		await until(() => title(c).startsWith('TM-STR-01'), 'R002 on screen');
		held.get('R001')!.reject(new HttpError(404, 'Not Found', '/api/rules/R001', { message: 'Rule not found' }));
		await settle();
		expect(c.querySelector('[role="alert"]')).toBeNull();
		expect(title(c).startsWith('TM-STR-01')).toBe(true);
	});

	it('AC4 the previous rule stays on screen until the new one answers, which loads with nothing to discard', async () => {
		const c = await open('R001');
		await fill(number(c), '20000');
		const held = holdLoads();
		page.params = { id: 'R002' };
		await until(() => held.get('R002'), 'the R002 load');
		await settle();
		expect(title(c).startsWith('TM-CASH-01')).toBe(true);
		expect(number(c).value).toBe('20000');
		held.get('R002')!.resolve(saved('R002'));
		await until(() => title(c).startsWith('TM-STR-01'), 'R002 on screen');
		expect(publish(c)!.disabled).toBe(true);
		expect(discard(c)!.disabled).toBe(true);
		expect(navigateAway().cancelled).toBe(false);
	});
});

describe('AC4 loading: the skeleton and a failed load', () => {
	it('AC4 while the rule loads: the skeleton, no header, no form', async () => {
		await fresh('R001');
		const held = holdLoads();
		const c = (await render(Page)).container;
		await until(() => held.get('R001'), 'the R001 load');
		await settle();
		expect(c.querySelector('app-skeleton')).not.toBeNull();
		expect(c.querySelector('form')).toBeNull();
		expect(c.querySelector('h1')).toBeNull();
		held.get('R001')!.resolve(saved('R001'));
		await until(() => c.querySelector('form'), 'the form');
		expect(c.querySelector('app-skeleton')).toBeNull();
	});

	it('AC4 a failed load: "Could not load rule" with the error\'s message, no skeleton, no form', async () => {
		await fresh('R404');
		const c = (await render(Page)).container;
		await until(() => c.querySelector('[role="alert"]'), 'the error state');
		const alert = c.querySelector('[role="alert"]')!;
		expect(norm(alert.querySelector('h3')?.textContent)).toBe('Could not load rule');
		const failure = await api.get('/api/rules/R404').catch((e: unknown) => e);
		expect(norm(alert.querySelector('p')?.textContent)).toBe(errorMessage(failure));
		expect(norm(alert.querySelector('p')?.textContent)).not.toBe('');
		expect(c.querySelector('app-skeleton')).toBeNull();
		expect(c.querySelector('form')).toBeNull();
	});
});

describe('AC4 Publish while in flight, and a failed publish', () => {
	it('AC4 Publish and Discard are disabled while the publish is in flight', async () => {
		const held = deferred<Rule>();
		vi.spyOn(api, 'put').mockImplementation((() => held.promise) as typeof api.put);
		const c = await open();
		await fill(number(c), '12000');
		publish(c)!.click();
		await settle();
		expect(publish(c)!.disabled).toBe(true);
		expect(discard(c)!.disabled).toBe(true);
		held.resolve({ ...saved('R001'), version: 2, params: [{ ...CASH, value: 12000 }] });
		await until(() => /^Publish v3$/.test(norm(publish(c)!.textContent)), 'Publish v3');
	});

	it('AC4 a failed publish: no toast, the edit kept, Publish and Discard enabled again, leaving still held', async () => {
		const held = deferred<Rule>();
		vi.spyOn(api, 'put').mockImplementation((() => held.promise) as typeof api.put);
		const success = vi.spyOn(toast, 'success');
		const c = await open();
		await fill(number(c), '12000');
		publish(c)!.click();
		await settle();
		held.reject(new HttpError(500, 'Server Error', '/api/rules/R001', { message: 'boom' }));
		await until(() => !publish(c)!.disabled, 'Publish enabled again');
		expect(success).not.toHaveBeenCalled();
		expect(norm(publish(c)!.textContent)).toBe('Publish v2');
		expect(discard(c)!.disabled).toBe(false);
		expect(number(c).value).toBe('12000');
		expect(navigateAway().cancelled).toBe(true);
	});

	it('AC4 Enter in a threshold publishes nothing and keeps the page', async () => {
		const put = vi.spyOn(api, 'put');
		const c = await open();
		await fill(number(c), '12000');
		number(c).focus();
		await userEvent.keyboard('{Enter}');
		await settle();
		expect(put).not.toHaveBeenCalled();
		expect(c.isConnected).toBe(true);
		expect(number(c).value).toBe('12000');
		expect(publish(c)!.disabled).toBe(false);
	});
});

describe('AC4 Run backtest while it runs', () => {
	it('AC4 "Running…", disabled, a skeleton in place of "No backtest yet"; then the result and "Run backtest" again', async () => {
		const held = deferred<unknown>();
		const post = api.post.bind(api);
		vi.spyOn(api, 'post').mockImplementation(((url: string, body?: unknown) =>
			url.endsWith('/backtest') ? held.promise.then(() => post(url, body)) : post(url, body)) as typeof api.post);
		const c = await open();
		expect(text(c)).toContain('No backtest yet');
		runBacktest(c).click();
		await settle();
		expect(norm(runBacktest(c).textContent)).toBe('Running…');
		expect(runBacktest(c).disabled).toBe(true);
		expect(c.querySelector('aside app-skeleton')).not.toBeNull();
		expect(text(c)).not.toContain('No backtest yet');
		held.resolve(undefined);
		await until(() => text(c).includes('transactions evaluated.'), 'the backtest result');
		expect(norm(runBacktest(c).textContent)).toBe('Run backtest');
		expect(runBacktest(c).disabled).toBe(false);
		expect(c.querySelector('aside app-skeleton')).toBeNull();
	});

	it('AC4 a failed backtest enables Run backtest again and shows "No backtest yet"', async () => {
		const c = await open();
		vi.spyOn(api, 'post').mockRejectedValue(new HttpError(503, 'Service Unavailable', '/api/rules/R001/backtest', { message: 'down' }));
		const failed = vi.spyOn(toast, 'error');
		runBacktest(c).click();
		await until(() => failed.mock.calls.length > 0, 'the failure toast');
		await settle();
		expect(norm(runBacktest(c).textContent)).toBe('Run backtest');
		expect(runBacktest(c).disabled).toBe(false);
		expect(c.querySelector('aside app-skeleton')).toBeNull();
		expect(text(c)).toContain('No backtest yet');
	});
});

describe('AC4 the other controls: the slider, the description, the links, the status badge', () => {
	it('AC4 moving the slider sets the threshold, shows the chip and is an edit', async () => {
		const c = await open();
		const slider = range(c);
		slider.value = '20000';
		slider.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		expect(number(c).value).toBe('20000');
		expect(norm(c.querySelector('.chip')?.textContent)).toBe('Current 10,000 → proposed 20,000');
		expect(publish(c)!.disabled).toBe(false);
		expect(navigateAway().cancelled).toBe(true);
	});

	it('AC4 typing a threshold moves the slider', async () => {
		const c = await open();
		await fill(number(c), '30000');
		expect(range(c).value).toBe('30000');
	});

	it('AC4 an emptied description not yet left: no message, Publish disabled', async () => {
		const c = await open();
		await fill(description(c), '');
		expect(c.querySelector('.field__error')).toBeNull();
		expect(publish(c)!.disabled).toBe(true);
	});

	it('AC4 "View alerts" links to the rule\'s alerts and the breadcrumb back to the library', async () => {
		const c = await open();
		const alerts = [...c.querySelectorAll('a')].find((a) => norm(a.textContent) === 'View alerts');
		expect(alerts?.getAttribute('href')).toBe('/alerts?q=TM-CASH-01');
		const crumb = c.querySelector('nav.breadcrumbs a');
		expect(norm(crumb?.textContent)).toBe('Detection rules');
		expect(crumb?.getAttribute('href')).toBe('/rules');
	});

	it('AC4 the status badge reads Enabled for an enabled rule and Disabled for a disabled one', async () => {
		let c = await open('R001');
		expect(norm(c.querySelector('.page-header .badge')?.textContent)).toBe('Enabled');
		document.body.innerHTML = '';
		c = await open('R008');
		expect(norm(c.querySelector('.page-header .badge')?.textContent)).toBe('Disabled');
	});
});

describe('AC4 the leave question: Discard goes on, Cancel stays', () => {
	it('AC4 confirming the question goes on to the destination', async () => {
		const c = await open();
		await fill(number(c), '20000');
		expect(navigateAway('/rules').cancelled).toBe(true);
		await until(() => confirm.pending, 'the question');
		confirm.resolve(true);
		await until(() => nav.goto.mock.calls.length > 0, 'the navigation');
		expect(String(nav.goto.mock.calls[0]![0])).toBe(new URL('/rules', location.origin).href);
	});

	it('AC4 cancelling the question stays, with the edit kept and leaving still held', async () => {
		const c = await open();
		await fill(number(c), '20000');
		expect(navigateAway('/rules').cancelled).toBe(true);
		await until(() => confirm.pending, 'the question');
		confirm.resolve(false);
		await settle();
		expect(nav.goto).not.toHaveBeenCalled();
		expect(number(c).value).toBe('20000');
		expect(navigateAway('/rules').cancelled).toBe(true);
	});
});
