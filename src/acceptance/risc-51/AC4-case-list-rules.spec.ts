// RISC-51 AC4: the case list page's rules (src/routes/(app)/cases/case-list.ts) give what the old
// CaseListComponent's give (risc-lab cba2465): overdue (not closed, not SAR filed, due before now), the board's four
// columns and the cases in each, the assignee choices (every user but analysts and admins, an inactive one
// included) and the roles that see the "New case" link. The expected values are in AC3-case-list-golden.json
// ("rules"), recorded by docs/cards/RISC-51-sbs/build-golden.mjs running the old component's own isOverdue (clock
// fixed), boardColumns, column and users$ (over GET /api/users answered with the old seed's users, and over one user
// of each role, active and not), and reading the old html's *appHasRole on the "New case" link. A first check ties
// the golden's seed inputs to this app's own seed (RISC-8's byte copy of the old one).
// Not shown here: the assignee select's three fixed choices before the users ("Anyone", "Assigned to me",
// "Unassigned") are page markup with no rule behind them (docs/cards/RISC-51.md, Test design).
import { describe, expect, it } from 'vitest';
import type { Case, User } from '../../lib/core/models';
import golden from './AC3-case-list-golden.json';
import { CASE_LIST_PATH, SEED_PATH, load, need, type CaseListModule, type SeedModule } from './modules';

const NOW = golden.now;
const R = golden.rules;
const rules = () => load<CaseListModule>(CASE_LIST_PATH);

describe('AC4 the golden file', () => {
	it('AC4 its seed inputs are this app\'s seed: the cases\' status and due date, and the users', async () => {
		const seed = (await load<SeedModule>(SEED_PATH)).buildSeed(NOW);
		expect(R.columns.items).toEqual(seed.cases.map((c) => ({ id: c.id, status: c.status })));
		expect(R.overdue.seed).toEqual(seed.cases.map((c) => expect.objectContaining({ id: c.id, input: { status: c.status, dueAt: c.dueAt } })));
		expect(R.users).toEqual(seed.users.map((u) => ({ id: u.id, role: u.role, active: u.active })));
		expect(R.users.some((u) => !u.active && (u.role === 'investigator' || u.role === 'compliance_officer'))).toBe(true);
	});
});

describe('AC4 overdue: not closed, not SAR filed, due before now', () => {
	it.each(R.overdue.table.map((o) => [o.name, o] as const))('AC4 %s', async (_name, o) => {
		const isOverdue = need((await rules()).isOverdue, 'isOverdue');
		expect(isOverdue(o.input as Pick<Case, 'status' | 'dueAt'>, NOW)).toBe(o.overdue);
	});

	it('AC4 every seeded case is overdue exactly when the old rule says so', async () => {
		const isOverdue = need((await rules()).isOverdue, 'isOverdue');
		const got = R.overdue.seed.map((o) => [o.id, isOverdue(o.input as Pick<Case, 'status' | 'dueAt'>, NOW)]);
		expect(got).toEqual(R.overdue.seed.map((o) => [o.id, o.overdue]));
	});
});

describe('AC4 the board', () => {
	it('AC4 BOARD_COLUMNS are the old four columns, in order', async () => {
		expect(need((await rules()).BOARD_COLUMNS, 'BOARD_COLUMNS')).toEqual(R.boardColumns);
		expect(R.boardColumns).toEqual(['open', 'investigating', 'pending_review', 'escalated']);
	});

	it('AC4 column(items, status) holds the old column\'s cases, in order, for each column and other statuses', async () => {
		const column = need((await rules()).column, 'column');
		const items = R.columns.items as Pick<Case, 'id' | 'status'>[];
		for (const [status, ids] of Object.entries(R.columns.byStatus)) expect(column(items, status).map((c) => c.id), status).toEqual(ids);
		expect(column([], 'open')).toEqual(R.columns.empty);
	});
});

describe('AC4 the assignee choices', () => {
	it('AC4 assigneeOptions gives the old choices for the seeded users: no analysts, no admins, the inactive one kept', async () => {
		const assigneeOptions = need((await rules()).assigneeOptions, 'assigneeOptions');
		const seed = (await load<SeedModule>(SEED_PATH)).buildSeed(NOW);
		const got = assigneeOptions(seed.users);
		expect(got.map((u) => u.id)).toEqual(R.assigneeOptions);
		expect(got).toEqual(seed.users.filter((u) => R.assigneeOptions.includes(u.id)));
	});

	it('AC4 assigneeOptions gives the old choices for one user of each role, active and inactive', async () => {
		const assigneeOptions = need((await rules()).assigneeOptions, 'assigneeOptions');
		expect(assigneeOptions(R.roleTable as User[]).map((u) => u.id)).toEqual(R.roleTableOptions);
	});
});

describe('AC4 the "New case" link', () => {
	it('AC4 NEW_CASE_ROLES are the old link\'s roles: investigators, compliance officers and admins', async () => {
		expect(need((await rules()).NEW_CASE_ROLES, 'NEW_CASE_ROLES')).toEqual(R.newCaseRoles);
		expect(R.newCaseRoles).toEqual(['investigator', 'compliance_officer', 'admin']);
	});
});
