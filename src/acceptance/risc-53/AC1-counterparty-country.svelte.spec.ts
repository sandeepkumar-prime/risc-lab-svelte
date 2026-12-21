// RISC-53 AC1, added in Build after Verify's send-back of 2026-12-21 (finding F1): the counterparty's country line
// as the old template wrote it (risc-lab cba2465, transaction-explorer.component.html line 97):
//   {{ t.counterpartyCountry | flag }} {{ t.counterpartyCountry | countryName }}<span *ngIf="isHighRisk(...)"> · high-risk</span>
// so a high-risk country reads "<flag> Iran · high-risk" (a space before the middle dot, inside the span) in the
// danger colour, and any other country "<flag> Germany" muted, with no span. The nine e2e specs never read this line.
// The page gets a fixed answer from a stub of the customer service, in Chromium.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import type { Transaction } from '../../lib/core/models';
import { countryName, flag } from '../../lib/format';

const state = vi.hoisted(() => ({ page: { url: new URL('http://localhost/transactions') } }));

const tx = (id: string, counterpartyCountry: string): Transaction => ({
	id,
	customerId: 'C0001',
	customerName: 'Test Customer',
	accountId: 'A0001',
	date: '2026-12-01T10:00:00.000Z',
	amount: 1000,
	currency: 'USD',
	direction: 'out',
	channel: 'wire',
	counterparty: `Counterparty ${id}`,
	counterpartyCountry,
	description: 'test',
	flagged: false
});

const ROWS = [tx('T1', 'IR'), tx('T2', 'DE')];

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', () => state);
vi.mock('../../lib/core/services/customer', () => ({
	customers: {
		transactions: () =>
			Promise.resolve({ items: structuredClone(ROWS), total: ROWS.length, page: 1, pageSize: 25, totals: { inflow: 0, outflow: 2000, flagged: 0 } })
	}
}));

import Page from '../../routes/(app)/transactions/+page.svelte';

async function until(ok: () => boolean, what: string): Promise<void> {
	for (let i = 0; i < 400; i++) {
		if (ok()) return;
		await new Promise((r) => setTimeout(r, 5));
		await tick();
	}
	throw new Error(`timed out waiting for ${what}`);
}

/** The country line under the counterparty in the row whose cells include the id. */
function countryLine(root: HTMLElement, id: string): HTMLElement {
	const row = Array.from(root.querySelectorAll('tbody tr')).find((r) => r.textContent?.includes(id));
	const line = row?.querySelector('td.hide-md > div.small');
	if (!line) throw new Error(`no country line in row ${id}`);
	return line as HTMLElement;
}

const collapse = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

describe('RISC-53 AC1 counterparty country line', () => {
	it('AC1 a high-risk country reads "<flag> <name> · high-risk", with the space before the dot, in the danger colour', async () => {
		const { container } = await render(Page);
		await until(() => container.querySelectorAll('tbody tr').length === 2, 'the two rows');
		const line = countryLine(container, 'T1');
		expect(collapse(line.textContent)).toBe(`${flag('IR')} ${countryName('IR')} · high-risk`);
		const span = line.querySelector('span');
		expect(span?.textContent).toBe(' · high-risk');
		expect(line.classList.contains('text-danger')).toBe(true);
		expect(line.classList.contains('muted')).toBe(false);
	});

	it('AC1 any other country reads "<flag> <name>", muted, with no high-risk mark', async () => {
		const { container } = await render(Page);
		await until(() => container.querySelectorAll('tbody tr').length === 2, 'the two rows');
		const line = countryLine(container, 'T2');
		expect(collapse(line.textContent)).toBe(`${flag('DE')} ${countryName('DE')}`);
		expect(line.querySelector('span')).toBeNull();
		expect(line.classList.contains('muted')).toBe(true);
		expect(line.classList.contains('text-danger')).toBe(false);
	});
});
