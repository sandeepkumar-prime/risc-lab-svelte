// RISC-36 AC2 and AC3, the investigation page's rules without a browser: what the old AlertDetailComponent
// (risc-lab cba2465, features/alerts/alert-detail.component.ts) computes - the close reasons, when an alert is
// open, the tabs and their counts, the activity totals, the disposition text, the escalate dialog's defaults and
// the request it sends, and who the two user lists offer. The page itself is proved by the old e2e specs,
// e2e/risc-36-investigation.spec.ts and AC3-failed-writes.svelte.spec.ts.
import { describe, expect, it } from 'vitest';
import type { User } from '../../lib/core/models';
import { ALERT_DETAIL_PATH, load, need, type AlertDetailModule, type EscalateState } from './modules';

async function rules(): Promise<AlertDetailModule> {
	return load<AlertDetailModule>(ALERT_DETAIL_PATH);
}

// The old component's lists, word for word (alert-detail.component.ts:13-20).
const OLD_FP = [
	'Activity consistent with customer profile',
	'Documented business rationale provided',
	'Known counterparty / internal transfer',
	'Duplicate of previously reviewed alert',
	'Data quality issue'
];
const OLD_TP = ['Confirmed suspicious; reported via existing case', 'Customer exited per policy', 'Referred to fraud team'];

const tx = (direction: 'in' | 'out', amount: number, counterpartyCountry: string) => ({ direction, amount, counterpartyCountry });

const user = (id: string, name: string, role: User['role'], team: string, active = true): User => ({
	id,
	name,
	email: `${id}@riskguard.demo`,
	role,
	team,
	active,
	lastLogin: '2026-12-01T00:00:00.000Z'
});

// One of each kind the filters tell apart, in an order that is not the expected one's.
const USERS: User[] = [
	user('U008', 'Arjun Mehta', 'admin', 'Platform Administration'),
	user('U001', 'Priya Sharma', 'analyst', 'L1 Alert Review'),
	user('U004', 'Mei Lin', 'investigator', 'L2 Investigations'),
	user('U006', 'Tom Becker', 'investigator', 'Fraud Investigations', false),
	user('U007', 'Sarah Whitfield', 'compliance_officer', 'BSA / AML Office'),
	user('U009', 'Old Analyst', 'analyst', 'L1 Alert Review', false),
	user('U002', 'Daniel Okafor', 'analyst', 'L1 Alert Review')
];

describe('AC3 the close dialog offers each kind its own reasons', () => {
	it('AC3 the false-positive reasons are the old five, in order', async () => {
		expect([...need((await rules()).FP_REASONS, 'FP_REASONS')]).toEqual(OLD_FP);
	});

	it('AC3 the true-positive reasons are the old three, in order', async () => {
		expect([...need((await rules()).TP_REASONS, 'TP_REASONS')]).toEqual(OLD_TP);
	});

	it('AC3 the disposition is "reason – rationale" with the rationale trimmed, or the reason alone when the rationale is blank', async () => {
		const disposition = need((await rules()).disposition, 'disposition');
		expect(disposition('Data quality issue', 'Duplicate feed record.')).toBe('Data quality issue – Duplicate feed record.');
		expect(disposition('Data quality issue', '  Duplicate feed record.  \n')).toBe('Data quality issue – Duplicate feed record.');
		expect(disposition('Referred to fraud team', '')).toBe('Referred to fraud team');
		expect(disposition('Referred to fraud team', '   \n\t ')).toBe('Referred to fraud team');
	});
});

describe('AC3 only a new or in-review alert can be triaged', () => {
	it('AC3 new and in_review are open; escalated, closed_fp and closed_tp are not; no alert is not', async () => {
		const isOpen = need((await rules()).isOpen, 'isOpen');
		expect(isOpen({ status: 'new' })).toBe(true);
		expect(isOpen({ status: 'in_review' })).toBe(true);
		expect(isOpen({ status: 'escalated' })).toBe(false);
		expect(isOpen({ status: 'closed_fp' })).toBe(false);
		expect(isOpen({ status: 'closed_tp' })).toBe(false);
		expect(isOpen(null)).toBe(false);
		expect(isOpen(undefined)).toBe(false);
	});
});

describe('AC2 the tabs and the activity summary', () => {
	it('AC2 the tabs are Overview, Transactions, Notes and History, with the counts of transactions, notes and history events', async () => {
		const detailTabs = need((await rules()).detailTabs, 'detailTabs');
		const alert = {
			transactions: [{}, {}, {}],
			notes: [{}],
			timeline: [{}, {}, {}, {}, {}]
		} as unknown as Parameters<typeof detailTabs>[0];
		const tabs = detailTabs(alert);
		expect(tabs).toEqual([
			{ id: 'overview', label: 'Overview' },
			{ id: 'transactions', label: 'Transactions', count: 3 },
			{ id: 'notes', label: 'Notes', count: 1 },
			{ id: 'timeline', label: 'History', count: 5 }
		]);
		expect(tabs[0].count).toBeUndefined();
	});

	it('AC2 an alert with no notes shows a Notes count of 0, not none', async () => {
		const detailTabs = need((await rules()).detailTabs, 'detailTabs');
		const tabs = detailTabs({ transactions: [], notes: [], timeline: [] } as unknown as Parameters<typeof detailTabs>[0]);
		expect(tabs.map((t) => t.count)).toEqual([undefined, 0, 0, 0]);
	});

	it('AC2 inflow and outflow are the sums of incoming and outgoing amounts, unrounded', async () => {
		const totals = need((await rules()).activityTotals, 'activityTotals');
		const t = totals([tx('in', 1200.5, 'US'), tx('out', 300.25, 'GB'), tx('in', 99.5, 'US'), tx('out', 0.75, 'MX')]);
		expect(t.inflow).toBe(1300);
		expect(t.outflow).toBe(301);
	});

	it('AC2 counterparty countries are listed once each, in the order first seen', async () => {
		const totals = need((await rules()).activityTotals, 'activityTotals');
		const t = totals([tx('out', 1, 'PA'), tx('in', 1, 'US'), tx('out', 1, 'PA'), tx('in', 1, 'KY'), tx('in', 1, 'US')]);
		expect(t.countries).toEqual(['PA', 'US', 'KY']);
	});

	it('AC2 no transactions give zero inflow and outflow and no countries', async () => {
		const totals = need((await rules()).activityTotals, 'activityTotals');
		expect(totals([])).toEqual({ inflow: 0, outflow: 0, countries: [] });
	});
});

describe('AC3 the escalate dialog', () => {
	const alert = {
		customerName: 'James Rossi',
		ruleName: 'Large cash transaction',
		amount: 1234567.5,
		transactions: [{}, {}]
	} as unknown as Parameters<NonNullable<AlertDetailModule['escalateDefaults']>>[0];

	it('AC3 with no active case of the customer it opens on "Create new case", titled "customer – rule", with the old summary and no investigator', async () => {
		const defaults = need((await rules()).escalateDefaults, 'escalateDefaults');
		expect(defaults(alert, [])).toEqual({
			mode: 'new',
			caseId: '',
			title: 'James Rossi – Large cash transaction',
			summary: 'Large cash transaction triggered on 2 transaction(s) totalling $1,234,568.',
			assigneeId: ''
		});
	});

	it('AC3 with active cases of the customer it opens on "Add to existing case" with the first case chosen', async () => {
		const defaults = need((await rules()).escalateDefaults, 'escalateDefaults');
		const state = defaults(alert, [{ id: 'CS-02047' }, { id: 'CS-02012' }]);
		expect(state.mode).toBe('existing');
		expect(state.caseId).toBe('CS-02047');
		// The new-case fields are filled as well, so switching to "Create new case" shows them (as the old dialog did).
		expect(state.title).toBe('James Rossi – Large cash transaction');
		expect(state.summary).toBe('Large cash transaction triggered on 2 transaction(s) totalling $1,234,568.');
		expect(state.assigneeId).toBe('');
	});

	it('AC3 the summary rounds the amount to whole dollars with en-US grouping', async () => {
		const defaults = need((await rules()).escalateDefaults, 'escalateDefaults');
		const one = { ...alert, amount: 37320.25, transactions: [{}] } as typeof alert;
		expect(defaults(one, []).summary).toBe('Large cash transaction triggered on 1 transaction(s) totalling $37,320.');
		const small = { ...alert, amount: 999.5, transactions: [] } as unknown as typeof alert;
		expect(defaults(small, []).summary).toBe('Large cash transaction triggered on 0 transaction(s) totalling $1,000.');
	});

	it('AC3 escalating to an existing case sends only {caseId}', async () => {
		const payload = need((await rules()).escalatePayload, 'escalatePayload');
		const state: EscalateState = { mode: 'existing', caseId: 'CS-02047', title: 'T', summary: 'S', assigneeId: 'U004' };
		expect(JSON.stringify(payload(state))).toBe('{"caseId":"CS-02047"}');
	});

	it('AC3 escalating to a new case sends {title, summary, assigneeId}, in that order', async () => {
		const payload = need((await rules()).escalatePayload, 'escalatePayload');
		const state: EscalateState = { mode: 'new', caseId: 'CS-02047', title: 'Cash deposits', summary: 'Two deposits', assigneeId: 'U004' };
		expect(JSON.stringify(payload(state))).toBe('{"title":"Cash deposits","summary":"Two deposits","assigneeId":"U004"}');
	});

	it('AC3 "Leave in team queue" sends no investigator (assigneeId undefined, dropped from the body)', async () => {
		const payload = need((await rules()).escalatePayload, 'escalatePayload');
		const state: EscalateState = { mode: 'new', caseId: '', title: 'Cash deposits', summary: '', assigneeId: '' };
		const body = payload(state) as Record<string, unknown>;
		expect('assigneeId' in body ? body['assigneeId'] : undefined).toBeUndefined();
		expect(JSON.stringify(body)).toBe('{"title":"Cash deposits","summary":""}');
	});
});

describe('AC3 who the user lists offer', () => {
	it('AC3 the assignment list offers every active user but admins, by name, in the users\' order', async () => {
		const options = need((await rules()).assigneeOptions, 'assigneeOptions');
		expect(options(USERS)).toEqual([
			{ id: 'U001', label: 'Priya Sharma' },
			{ id: 'U004', label: 'Mei Lin' },
			{ id: 'U007', label: 'Sarah Whitfield' },
			{ id: 'U002', label: 'Daniel Okafor' }
		]);
	});

	it('AC3 the investigator list offers active users who are neither admins nor analysts, as "name · team"', async () => {
		const options = need((await rules()).investigatorOptions, 'investigatorOptions');
		expect(options(USERS)).toEqual([
			{ id: 'U004', label: 'Mei Lin · L2 Investigations' },
			{ id: 'U007', label: 'Sarah Whitfield · BSA / AML Office' }
		]);
	});

	it('AC3 no users give empty lists', async () => {
		const m = await rules();
		expect(need(m.assigneeOptions, 'assigneeOptions')([])).toEqual([]);
		expect(need(m.investigatorOptions, 'investigatorOptions')([])).toEqual([]);
	});
});
