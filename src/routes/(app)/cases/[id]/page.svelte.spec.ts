// RISC-47, after blind review: what the case detail page draws from its rules, as the old template drew it
// (risc-lab cba2465, features/cases/case-detail.component.html), in Chromium:
// - Top counterparties: for every seeded case, the rows are the old getter's first six (AC4-case-detail-golden.json,
//   recorded from the old code), in its order, with the old cells; no table when there are none; a case with more
//   than six counterparties shows the six largest only.
// - Transactions: an incoming amount reads "+" in the success colour, an outgoing one "−" in the danger colour.
// - Due: in the danger colour only for an active case whose due date has passed.
// Each case is the mock back end's own answer for it (optionally changed by the test), handed to the page by a
// stub of the case service, so the page's input is chosen here.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import golden from '../../../../acceptance/risc-47/AC4-case-detail-golden.json';
import { api, mockDb } from '../../../../lib/core/http/api';
import type { CaseDetail, CaseStatus, Transaction } from '../../../../lib/core/models';
import { auth } from '../../../../lib/core/services/auth.svelte';
import { countryName, flag, money } from '../../../../lib/format';
import { classes, text } from '../../../../test-helpers/ui';
import { page } from './page-state.svelte';

const answers = vi.hoisted(() => new Map<string, unknown>());

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', async () => await import('./page-state.svelte'));
vi.mock('../../../../lib/core/services/cases', () => ({
	cases: {
		get: (id: string) => (answers.has(id) ? Promise.resolve(structuredClone(answers.get(id))) : Promise.reject(new Error(`no case ${id}`)))
	}
}));
vi.mock('../../../../lib/core/services/sars', () => ({ sars: { get: () => Promise.reject(new Error('not needed')) } }));

import Page from './+page.svelte';

const PAST = '2020-01-01T00:00:00.000Z';
const FUTURE = '2099-01-01T00:00:00.000Z';

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 200; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

/** The mock back end's answer for a case, read once for every test. */
const real = new Map<string, CaseDetail>();

beforeAll(async () => {
	mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	mockDb.reset();
	await auth.login('priya.sharma@riskguard.demo', 'demo123');
	for (const c of golden.cases) real.set(c.id, await api.get<CaseDetail>(`/api/cases/${c.id}`));
});

afterAll(() => auth.logout(false));

/** Renders the page on a case the stub answers with, and waits for its overview. */
async function show(detail: CaseDetail): Promise<HTMLElement> {
	answers.set(detail.id, detail);
	page.params = { id: detail.id };
	const { container } = await render(Page);
	await until(() => !!container.querySelector('.kv-grid'), `the overview of ${detail.id}`);
	return container;
}

async function openTab(container: HTMLElement, label: string): Promise<void> {
	const button = Array.from(container.querySelectorAll<HTMLButtonElement>('app-tabs button')).find((b) => text(b).startsWith(label));
	if (!button) throw new Error(`no ${label} tab`);
	button.click();
	await until(() => !container.querySelector('.kv-grid'), `the ${label} tab`);
}

function counterpartyRows(container: HTMLElement): string[][] | null {
	const heading = Array.from(container.querySelectorAll('h3.section-title')).find((h) => text(h) === 'Top counterparties');
	if (!heading) return null;
	const table = heading.nextElementSibling;
	expect(classes(table)).toEqual(['table', 'table--compact']);
	return Array.from(table!.querySelectorAll('tbody tr'), (tr) => Array.from(tr.querySelectorAll('td'), text));
}

function txn(id: string, counterparty: string, country: string, amount: number, direction: 'in' | 'out'): Transaction {
	return {
		id,
		customerId: 'C',
		customerName: 'C',
		accountId: 'A',
		date: '2026-12-01T10:00:00.000Z',
		amount,
		currency: 'USD',
		direction,
		channel: 'wire',
		counterparty,
		counterpartyCountry: country,
		description: '',
		flagged: false
	} as Transaction;
}

describe('Top counterparties as the old page drew them', () => {
	it.each(golden.cases.map((c) => [c.id, c] as const))('%s: the old getter\'s first six, in order, with the old cells', async (id, g) => {
		const container = await show(real.get(id)!);
		const rows = counterpartyRows(container);
		if (!g.counterparties.length) {
			expect(rows).toBeNull();
			return;
		}
		expect(rows).toEqual(
			g.counterparties.slice(0, 6).map((c) => [c.name, text({ textContent: `${flag(c.country)} ${countryName(c.country)}` } as Element), String(c.count), money(c.amount)])
		);
	});

	it('a case with eight counterparties shows the six largest, largest first', async () => {
		const base = real.get('CS-02001')!;
		const amounts = [500, 800, 100, 700, 300, 600, 200, 400];
		const transactions = amounts.map((a, i) => txn(`TX-T${i}`, `Party ${i}`, 'GB', a, 'out'));
		const container = await show({ ...base, id: 'CS-T0008', transactions });
		const rows = counterpartyRows(container)!;
		expect(rows.map((r) => r[0])).toEqual(['Party 1', 'Party 3', 'Party 5', 'Party 0', 'Party 7', 'Party 4']);
		expect(rows.map((r) => r[3])).toEqual([800, 700, 600, 500, 400, 300].map((a) => money(a)));
	});
});

describe('Transaction amounts as the old page drew them', () => {
	it('an incoming amount is "+" in the success colour, an outgoing one "−" in the danger colour', async () => {
		const base = real.get('CS-02001')!;
		const container = await show({ ...base, id: 'CS-T0002', transactions: [txn('TX-IN', 'A', 'GB', 1250, 'in'), txn('TX-OUT', 'B', 'FR', 980, 'out')] });
		await openTab(container, 'Transactions');
		const cells = Array.from(container.querySelectorAll('table.table tbody tr'), (tr) => tr.querySelectorAll('td')[4]!);
		expect(cells.map(text)).toEqual([`+${money(1250)}`, `−${money(980)}`]);
		expect(cells.map(classes)).toEqual([
			['num', 'text-success'],
			['num', 'text-danger']
		]);
	});

	it.each(golden.cases.filter((c) => c.input.transactions.length).map((c) => [c.id] as const))('%s: every row\'s sign and colour follow its direction', async (id) => {
		const detail = real.get(id)!;
		const container = await show(detail);
		await openTab(container, 'Transactions');
		const cells = Array.from(container.querySelectorAll('table.table tbody tr'), (tr) => tr.querySelectorAll('td')[4]!);
		expect(cells.map(text)).toEqual(detail.transactions.map((t) => `${t.direction === 'in' ? '+' : '−'}${money(t.amount)}`));
		expect(cells.map(classes)).toEqual(detail.transactions.map((t) => ['num', t.direction === 'in' ? 'text-success' : 'text-danger']));
	});
});

describe('The Due date as the old page drew it', () => {
	const cases: [string, CaseStatus, string, boolean][] = [
		['an active case past its due date', 'investigating', PAST, true],
		['an active case before its due date', 'investigating', FUTURE, false],
		['a closed case past its due date', 'closed', PAST, false],
		['a closed case before its due date', 'closed', FUTURE, false]
	];
	it.each(cases)('%s: danger colour %s', async (_name, status, dueAt, danger) => {
		const base = real.get('CS-02001')!;
		const container = await show({ ...base, id: `CS-T-${status}-${dueAt.slice(0, 4)}`, status, dueAt });
		const due = Array.from(container.querySelectorAll('.kv-grid > div')).find((d) => text(d.querySelector('span')) === 'Due');
		expect(classes(due?.querySelector('strong'))).toEqual(danger ? ['text-danger'] : []);
	});
});
