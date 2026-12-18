// RISC-47 AC4: for every case in the seed, the page's rules (src/routes/(app)/cases/[id]/case-detail.ts) give what
// the old component's getters give: the stepper step, the tabs with their counts, the counterparties and their
// order, active or not, and for each of the four roles (and no user) the transitions and which are allowed; and the
// Investigator list is the old one for the seeded users. The expected values are AC4-case-detail-golden.json,
// recorded by docs/cards/RISC-47-sbs/build-golden.mjs running the old getters' own code (risc-lab cba2465) over
// what the old mock back end returns for each case. Each case's input is in the golden file beside its results;
// a first check ties those inputs to this app's own seed, so "every case in the seed" is this app's seed too.
import { describe, expect, it } from 'vitest';
import type { CaseDetail, CaseStatus, Role, User } from '../../lib/core/models';
import golden from './AC4-case-detail-golden.json';
import { RULES_PATH, SEED_PATH, load, need, type CaseDetailRulesModule, type SeedModule } from './modules';

type GoldenCase = (typeof golden.cases)[number];
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0); // the clock the golden file was recorded with
const ROLES = golden.roles as Role[];
const rules = () => load<CaseDetailRulesModule>(RULES_PATH);
const asDetail = (c: GoldenCase) => c.input as unknown as CaseDetail;

describe('AC4 the golden file', () => {
	it('AC4 covers every case of this app\'s seed, with the fields the rules read as the seed has them', async () => {
		const seed = (await load<SeedModule>(SEED_PATH)).buildSeed(NOW);
		expect(golden.cases.map((c) => c.id)).toEqual(seed.cases.map((c) => c.id));
		expect(golden.cases.length).toBe(55);
		for (const g of golden.cases) {
			const c = seed.cases.find((x) => x.id === g.id)!;
			const txns = seed.transactions.filter((t) => c.transactionIds.includes(t.id));
			expect(g.input, g.id).toEqual({
				id: c.id,
				status: c.status,
				timeline: c.timeline.map((e) => ({ message: e.message })),
				transactions: txns.map((t) => ({ id: t.id, counterparty: t.counterparty, counterpartyCountry: t.counterpartyCountry, amount: t.amount })),
				notes: c.notes.map((n) => ({ id: n.id })),
				documents: c.documents.map((d) => ({ id: d.id }))
			});
		}
		expect(golden.users.map((u) => u.id)).toEqual(seed.users.map((u) => u.id));
		expect(ROLES).toEqual(['analyst', 'investigator', 'compliance_officer', 'admin']);
	});
});

describe('AC4 the page\'s rules give the old getters\' results for every seeded case', () => {
	it.each(golden.cases.map((c) => [c.id, c] as const))('AC4 %s: reached step and stepper index', async (_id, c) => {
		const m = await rules();
		const reached = need(m.reached, 'reached')(c.input.timeline);
		expect(reached).toBe(c.reached);
		expect(need(m.stepIndex, 'stepIndex')(c.input.status as CaseStatus, reached)).toBe(c.stepIndex);
	});

	it.each(golden.cases.map((c) => [c.id, c] as const))('AC4 %s: tabs and counts, counterparties and order, active', async (_id, c) => {
		const m = await rules();
		expect(need(m.detailTabs, 'detailTabs')(asDetail(c))).toEqual(c.tabs);
		expect(need(m.counterparties, 'counterparties')(c.input.transactions)).toEqual(c.counterparties);
		expect(need(m.isActive, 'isActive')(asDetail(c))).toBe(c.isActive);
	});

	it.each(golden.cases.map((c) => [c.id, c] as const))('AC4 %s: transitions and which are allowed, per role and with no user', async (_id, c) => {
		const transitionsFor = need((await rules()).transitionsFor, 'transitionsFor');
		for (const role of ROLES) expect(transitionsFor(c.input.status as CaseStatus, role), role).toEqual(c.transitions[role as keyof typeof c.transitions]);
		expect(transitionsFor(c.input.status as CaseStatus, null), 'no user').toEqual(c.transitions.none);
	});

	it('AC4 a missing case is not active, as the old getter gave for no data', async () => {
		expect(need((await rules()).isActive, 'isActive')(null)).toBe(false);
	});
});

describe('AC4 the Investigator list', () => {
	it('AC4 offers the old list for the seeded users, in the order received', async () => {
		const users = (await load<SeedModule>(SEED_PATH)).buildSeed(NOW).users as User[];
		const options = need((await rules()).investigatorOptions, 'investigatorOptions')(users);
		expect(options.map((u) => u.id)).toEqual(golden.investigators);
	});
});
