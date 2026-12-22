// RISC-54 AC3, the page: the More filters panel and the details modal read as the old template wrote them
// (risc-lab cba2465, transaction-explorer.component.html lines 31-33, 45-57, 89 and 110-135):
//   the "More filters" toggle with aria-expanded; the panel's five fields, their labels, types and placeholders;
//   rows that open on click and on Enter, a customer link that does not; the modal titled "Transaction <id>" with the
//   hero ("+" or "−" amount, "Received from" or "Sent to" the counterparty, "Flagged by monitoring" when flagged),
//   the details list (labels in order; date as 'EEEE, MMM d, y, HH:mm'; channel upper case; "<customer> (<id>)";
//   country "<flag> <name>" plus " (FATF high-risk / sanctioned)" in the danger colour for a high-risk country), and
//   the footer links (Related alerts only when flagged); every link closes the modal.
// The page gets a fixed answer from a stub of the customer service, in Chromium, as RISC-53's page tests do.
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import type { Transaction } from '../../lib/core/models';
import { countryName, flag, formatDate, money } from '../../lib/format';

const state = vi.hoisted(() => ({ page: { url: new URL('http://localhost/transactions') } }));

const tx = (id: string, over: Partial<Transaction>): Transaction => ({
	id,
	customerId: 'C0001',
	customerName: 'Test Customer',
	accountId: 'AC-0001',
	date: '2026-12-01T10:00:00.000Z',
	amount: 1000,
	currency: 'USD',
	direction: 'out',
	channel: 'wire',
	counterparty: `Counterparty ${id}`,
	counterpartyCountry: 'DE',
	description: `Description ${id}`,
	flagged: false,
	...over
});

// T1: outgoing, not flagged, ordinary country. T2: incoming, flagged, high-risk country.
const ROWS = [tx('T1', {}), tx('T2', { direction: 'in', flagged: true, counterpartyCountry: 'IR', amount: 5000, channel: 'crypto', customerId: 'C0002', customerName: 'Other Customer' })];

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.mock('$app/state', () => state);
vi.mock('../../lib/core/services/customer', () => ({
	customers: {
		transactions: () =>
			Promise.resolve({ items: structuredClone(ROWS), total: ROWS.length, page: 1, pageSize: 25, totals: { inflow: 5000, outflow: 1000, flagged: 1 } })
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

const collapse = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

async function open(query = ''): Promise<HTMLElement> {
	state.page.url = new URL(`http://localhost/transactions${query}`);
	const { container } = await render(Page);
	await until(() => container.querySelectorAll('tbody tr').length === 2, 'the two rows');
	return container;
}

function moreFilters(root: HTMLElement): HTMLButtonElement {
	const b = Array.from(root.querySelectorAll('button')).find((x) => collapse(x.textContent) === 'More filters');
	if (!b) throw new Error('no "More filters" button');
	return b as HTMLButtonElement;
}

const panel = (root: HTMLElement) => root.querySelector('.filter-panel.filter-panel--grid');
const row = (root: HTMLElement, id: string) => Array.from(root.querySelectorAll('tbody tr')).find((r) => r.textContent?.includes(id)) as HTMLElement;
const dialog = () => document.querySelector('[role="dialog"]') as HTMLElement | null;

/** The details list as [label, value] pairs, in order. */
function details(d: HTMLElement): [string, string][] {
	const dl = d.querySelector('dl.dl.dl--wide');
	if (!dl) throw new Error('no details list');
	return Array.from(dl.querySelectorAll('dt')).map((dt) => [collapse(dt.textContent), collapse(dt.nextElementSibling?.textContent)]);
}

describe('RISC-54 AC3 the More filters panel', () => {
	it('AC3 the panel is closed on a plain URL and the toggle opens and closes it, with aria-expanded', async () => {
		const root = await open();
		const b = moreFilters(root);
		expect(panel(root)).toBeNull();
		expect(b.getAttribute('aria-expanded')).toBe('false');
		b.click();
		await until(() => !!panel(root), 'the panel');
		expect(b.getAttribute('aria-expanded')).toBe('true');
		b.click();
		await until(() => !panel(root), 'the panel to close');
		expect(b.getAttribute('aria-expanded')).toBe('false');
	});

	it('AC3 an advanced filter in the URL opens the panel by itself', async () => {
		const root = await open('?minAmount=5000');
		await until(() => !!panel(root), 'the panel');
		expect(moreFilters(root).getAttribute('aria-expanded')).toBe('true');
	});

	it('AC3 the panel holds the old five fields, with their labels, types and placeholders', async () => {
		const root = await open('?from=2026-01-01');
		await until(() => !!panel(root), 'the panel');
		const fields = Array.from(panel(root)!.querySelectorAll('label.field')).map((l) => {
			const input = l.querySelector('input, select') as HTMLInputElement | HTMLSelectElement;
			return {
				label: collapse(l.querySelector('.field__label')?.textContent),
				tag: input.tagName.toLowerCase(),
				type: input.getAttribute('type'),
				min: input.getAttribute('min'),
				step: input.getAttribute('step'),
				placeholder: input.getAttribute('placeholder')
			};
		});
		expect(fields).toEqual([
			{ label: 'From', tag: 'input', type: 'date', min: null, step: null, placeholder: null },
			{ label: 'To', tag: 'input', type: 'date', min: null, step: null, placeholder: null },
			{ label: 'Min amount (USD)', tag: 'input', type: 'number', min: '0', step: '100', placeholder: '0' },
			{ label: 'Max amount (USD)', tag: 'input', type: 'number', min: '0', step: '100', placeholder: 'No limit' },
			{ label: 'Counterparty country', tag: 'select', type: null, min: null, step: null, placeholder: null }
		]);
		expect((panel(root)!.querySelector('input[type="date"]') as HTMLInputElement).value).toBe('2026-01-01');
		const first = panel(root)!.querySelector('select option') as HTMLOptionElement;
		expect([first.value, collapse(first.textContent)]).toEqual(['', 'Any country']);
	});
});

describe('RISC-54 AC3 the transaction details modal', () => {
	it('AC3 rows are focusable; a click opens "Transaction <id>", the customer link does not', async () => {
		const root = await open();
		expect(row(root, 'T1').getAttribute('tabindex')).toBe('0');
		(row(root, 'T1').querySelector('a[href="/customers/C0001"]') as HTMLAnchorElement).addEventListener('click', (e) => e.preventDefault());
		(row(root, 'T1').querySelector('a[href="/customers/C0001"]') as HTMLAnchorElement).click();
		await tick();
		expect(dialog()).toBeNull();
		row(root, 'T1').click();
		await until(() => !!dialog(), 'the dialog');
		expect(dialog()!.getAttribute('aria-label')).toBe('Transaction T1');
	});

	it('AC3 Enter on a row opens its details', async () => {
		const root = await open();
		row(root, 'T2').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await until(() => !!dialog(), 'the dialog');
		expect(dialog()!.getAttribute('aria-label')).toBe('Transaction T2');
	});

	it('AC3 an outgoing, unflagged transaction reads as the old modal, with two footer links', async () => {
		const root = await open();
		row(root, 'T1').click();
		await until(() => !!dialog(), 'the dialog');
		const d = dialog()!;
		const hero = d.querySelector('.tx-hero') as HTMLElement;
		expect(hero.classList.contains('tx-hero--in')).toBe(false);
		expect(collapse(hero.querySelector('strong')?.textContent)).toBe(`−${money(1000)}`);
		expect(collapse(hero.querySelector('span.muted')?.textContent)).toBe('Sent to Counterparty T1');
		expect(hero.textContent).not.toContain('Flagged by monitoring');
		expect(details(d)).toEqual([
			['Date & time', formatDate(ROWS[0]!.date, 'EEEE, MMM d, y, HH:mm')],
			['Channel', 'WIRE'],
			['Description', 'Description T1'],
			['Customer', 'Test Customer (C0001)'],
			['Account', 'AC-0001'],
			['Counterparty', 'Counterparty T1'],
			['Counterparty country', `${flag('DE')} ${countryName('DE')}`]
		]);
		const links = Array.from(d.querySelectorAll('.modal__footer a')).map((a) => [collapse(a.textContent), a.getAttribute('href')]);
		expect(links).toEqual([
			['Screen counterparty', '/screening?name=Counterparty%20T1&country=DE'],
			['All activity for customer', '/transactions?customerId=C0001']
		]);
	});

	it('AC3 an incoming, flagged, high-risk transaction reads as the old modal, with Related alerts', async () => {
		const root = await open();
		row(root, 'T2').click();
		await until(() => !!dialog(), 'the dialog');
		const d = dialog()!;
		const hero = d.querySelector('.tx-hero') as HTMLElement;
		expect(hero.classList.contains('tx-hero--in')).toBe(true);
		expect(collapse(hero.querySelector('strong')?.textContent)).toBe(`+${money(5000)}`);
		expect(collapse(hero.querySelector('span.muted')?.textContent)).toBe('Received from Counterparty T2');
		expect(hero.textContent).toContain('Flagged by monitoring');
		const pairs = details(d);
		expect(pairs[1]).toEqual(['Channel', 'CRYPTO']);
		expect(pairs[3]).toEqual(['Customer', 'Other Customer (C0002)']);
		expect(pairs[6]).toEqual(['Counterparty country', `${flag('IR')} ${countryName('IR')} (FATF high-risk / sanctioned)`]);
		const country = Array.from(d.querySelectorAll('dt')).find((dt) => collapse(dt.textContent) === 'Counterparty country')!.nextElementSibling!;
		expect(country.classList.contains('text-danger')).toBe(true);
		const links = Array.from(d.querySelectorAll('.modal__footer a')).map((a) => [collapse(a.textContent), a.getAttribute('href')]);
		expect(links).toEqual([
			['Screen counterparty', '/screening?name=Counterparty%20T2&country=IR'],
			['All activity for customer', '/transactions?customerId=C0002'],
			['Related alerts', '/alerts?q=Other%20Customer&status=all']
		]);
	});

	it('AC3 each footer link and the customer link close the modal', async () => {
		const root = await open();
		for (const pick of ['Screen counterparty', 'All activity for customer', 'Related alerts', 'Other Customer']) {
			row(root, 'T2').click();
			await until(() => !!dialog(), 'the dialog');
			const a = Array.from(dialog()!.querySelectorAll('a')).find((x) => collapse(x.textContent).startsWith(pick)) as HTMLAnchorElement;
			expect(a, pick).toBeTruthy();
			a.addEventListener('click', (e) => e.preventDefault());
			a.click();
			await until(() => !dialog(), `the dialog to close after ${pick}`);
		}
	});
});
