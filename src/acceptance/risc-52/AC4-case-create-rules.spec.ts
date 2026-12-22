// RISC-52 AC4, the rules part: the new pure rules give what the old CaseCreateComponent's gave (risc-lab cba2465,
// case-create.component.ts). Expected values are worked from the old code:
// - selectCustomer (lines 75-81): patch customerId, priority = riskLevel, type = sanctionsHit ? 'sanctions' : 'aml',
//   alertIds []; title set to `${name} – ` (space, en dash, space) only when the title is empty ('' is falsy).
// - clearCustomer (lines 83-87): customerId '' and alertIds []; type, priority, title, summary, assignee kept.
// - toggleAlert (lines 89-93): removes the id when present, else appends it.
// - linkedAmount (lines 95-98): sum of the open alerts' amounts whose id is linked.
// - investigators$ (line 33): active users whose role is investigator or compliance_officer, in order.
// - search (lines 52-55): `q.trim().length < 2 || q === this.customer?.name ? of([]) : list({ q, pageSize: 6 })`.
import { describe, expect, it } from 'vitest';
import { CASE_CREATE_PATH, alert, customer, load, need, user, type CaseCreateModule, type CaseForm } from './modules';

const rules = () => load<CaseCreateModule>(CASE_CREATE_PATH);
const EMPTY: CaseForm = { customerId: '', title: '', type: 'aml', priority: 'medium', assigneeId: '', summary: '', alertIds: [] };

describe('AC4 choosing a customer', () => {
	it('AC4 priority is the risk level, type AML without a sanctions hit, alerts emptied, title prefilled', async () => {
		const from = need((await rules()).fromCustomer, 'fromCustomer');
		const form = { ...EMPTY, type: 'fraud' as const, alertIds: ['AL-1'], summary: 'kept summary', assigneeId: 'U004' };
		expect(from(form, customer({ riskLevel: 'critical', sanctionsHit: false }))).toEqual({
			customerId: 'C10063',
			title: 'James Rossi – ',
			type: 'aml',
			priority: 'critical',
			assigneeId: 'U004',
			summary: 'kept summary',
			alertIds: []
		});
	});

	it('AC4 a sanctions hit makes the type Sanctions', async () => {
		const from = need((await rules()).fromCustomer, 'fromCustomer');
		expect(from(EMPTY, customer({ sanctionsHit: true, riskLevel: 'low' }))).toMatchObject({ type: 'sanctions', priority: 'low' });
	});

	it('AC4 a title already typed is kept', async () => {
		const from = need((await rules()).fromCustomer, 'fromCustomer');
		expect(from({ ...EMPTY, title: 'My own title' }, customer()).title).toBe('My own title');
		expect(from({ ...EMPTY, title: ' ' }, customer()).title).toBe(' ');
	});

	it('AC4 the prefill uses an en dash between spaces', async () => {
		const from = need((await rules()).fromCustomer, 'fromCustomer');
		expect(from(EMPTY, customer({ name: 'Arash Fernandez' })).title).toBe('Arash Fernandez – ');
	});

	it('AC4 the form given is not changed', async () => {
		const from = need((await rules()).fromCustomer, 'fromCustomer');
		const form = { ...EMPTY, alertIds: ['AL-1'] };
		from(form, customer());
		expect(form).toEqual({ ...EMPTY, alertIds: ['AL-1'] });
	});
});

describe('AC4 "Change"', () => {
	it('AC4 clears the customer and its alerts and keeps the rest', async () => {
		const cleared = need((await rules()).cleared, 'cleared');
		const form: CaseForm = { customerId: 'C10063', title: 'James Rossi – x', type: 'sanctions', priority: 'high', assigneeId: 'U004', summary: 's', alertIds: ['AL-1', 'AL-2'] };
		expect(cleared(form)).toEqual({ ...form, customerId: '', alertIds: [] });
	});
});

describe('AC4 linking alerts', () => {
	it('AC4 toggle appends a new id and removes a linked one', async () => {
		const toggle = need((await rules()).toggle, 'toggle');
		expect(toggle([], 'AL-1')).toEqual(['AL-1']);
		expect(toggle(['AL-1'], 'AL-2')).toEqual(['AL-1', 'AL-2']);
		expect(toggle(['AL-1', 'AL-2'], 'AL-1')).toEqual(['AL-2']);
	});

	it('AC4 the linked amount sums the linked open alerts only', async () => {
		const amount = need((await rules()).linkedAmount, 'linkedAmount');
		const open = [alert('AL-1', 1000), alert('AL-2', 250.5), alert('AL-3', 99)];
		expect(amount(open, [])).toBe(0);
		expect(amount(open, ['AL-1', 'AL-2'])).toBe(1250.5);
		expect(amount(open, ['AL-3', 'AL-9'])).toBe(99);
	});
});

describe('AC4 the investigator choices', () => {
	it('AC4 active investigators and compliance officers, in the order given', async () => {
		const investigators = need((await rules()).investigators, 'investigators');
		const users = [
			user('U001', 'analyst'),
			user('U002', 'investigator'),
			user('U003', 'compliance_officer'),
			user('U004', 'investigator', false),
			user('U005', 'admin'),
			user('U006', 'investigator')
		];
		expect(investigators(users).map((u) => u.id)).toEqual(['U002', 'U003', 'U006']);
	});
});

describe('AC4 the customer search', () => {
	const cases: [string, string, string | undefined, { q: string; pageSize: number } | null][] = [
		['empty', '', undefined, null],
		['one character', 'J', undefined, null],
		['two spaces around one character', ' J ', undefined, null],
		['two characters', 'Ja', undefined, { q: 'Ja', pageSize: 6 }],
		['an id, kept as typed', 'C10063', undefined, { q: 'C10063', pageSize: 6 }],
		['spaces kept in the query', ' Ja ', undefined, { q: ' Ja ', pageSize: 6 }],
		['the chosen customer\'s name', 'James Rossi', 'James Rossi', null],
		['another text with a customer chosen', 'James', 'James Rossi', { q: 'James', pageSize: 6 }]
	];
	it.each(cases)('AC4 %s', async (_name, q, chosen, expected) => {
		expect(need((await rules()).searchFor, 'searchFor')(q, chosen)).toEqual(expected);
	});
});
