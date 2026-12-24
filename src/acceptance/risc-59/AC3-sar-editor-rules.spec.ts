// RISC-59 AC3: the SAR editor's rules (src/routes/(app)/sar/[id]/sar-editor.ts) give the same results as the old
// SarEditorComponent (risc-lab cba2465, features/sar/sar-editor.component.ts and .html) for the same inputs: who may
// edit (`editable`), who reviews (`isReviewer`), who prepared it (`isPreparer`), the workflow step (`flowIndex` and the
// stepper's classes), the filing checklist, each field's validation as Angular 15's validators run it, the typology
// toggle, the form a load gives (`load`) and the record a save sends (`persist`). Expected values are read from the
// cited lines of the old code and Angular 15.2.10's Validators (required, min, minLength, maxLength skip an empty
// value but required; a disabled control is not valid and a disabled group has no errors); docs/cards/RISC-59.md,
// Test design, records the cross-check against the real @angular/forms. The old jurisdiction and role `required`
// are not ported: both are selects that always hold a value (Plan, fresh read 4).
import { beforeAll, describe, expect, it } from 'vitest';
import type { Role, SarStatus } from '../../lib/core/models';
import { as, editor, form, need, sar } from './modules';

// The first import transforms the module and the reference data behind it, which on a slow disk can take longer
// than one test's 5 s: done once here, with room, so no test times out on it. A missing module still fails each test.
beforeAll(async () => {
	await editor().catch(() => undefined);
}, 60_000);

const ALL_ROLES: (Role | null)[] = ['analyst', 'investigator', 'compliance_officer', 'admin', null];
const STATUSES: SarStatus[] = ['draft', 'in_review', 'approved', 'filed', 'rejected'];

describe('AC3 the old constants', () => {
	it('AC3 narrative bounds, prompts, workflow, subject roles, jurisdictions and typologies', async () => {
		const m = await editor();
		expect(need(m.MIN_NARRATIVE, 'MIN_NARRATIVE')).toBe(200);
		expect(need(m.MAX_NARRATIVE, 'MAX_NARRATIVE')).toBe(8000);
		expect(need(m.NARRATIVE_PROMPTS, 'NARRATIVE_PROMPTS')).toEqual([
			'Who is conducting the suspicious activity?',
			'What instruments or mechanisms were used?',
			'When did the activity take place?',
			'Where did it occur (accounts, branches, countries)?',
			'Why is the activity suspicious compared to the expected profile?',
			'How was the activity conducted (pattern, sequence)?'
		]);
		expect(need(m.FLOW, 'FLOW')).toEqual(['draft', 'in_review', 'approved', 'filed']);
		expect(need(m.SUBJECT_ROLES, 'SUBJECT_ROLES')).toEqual(['Primary subject', 'Associated party', 'Beneficial owner', 'Counterparty', 'Signatory']);
		expect(need(m.JURISDICTIONS, 'JURISDICTIONS')).toEqual(['FinCEN (US)', 'NCA (UK)', 'FIU-IND (India)', 'AUSTRAC (AU)']);
		expect(need(m.TYPOLOGIES, 'TYPOLOGIES')).toEqual([
			'Structuring / smurfing',
			'Trade-based money laundering',
			'Funnel account activity',
			'Rapid movement of funds',
			'Shell company layering',
			'Sanctions evasion',
			'Terrorist financing',
			'Elder financial exploitation',
			'Account takeover fraud',
			'Unexplained wealth'
		]);
	});
});

describe('AC3 who may edit, review and approve', () => {
	it('AC3 editable: a draft or returned SAR, for an investigator, compliance officer or admin (old lines 98-100)', async () => {
		const isEditable = need((await editor()).isEditable, 'isEditable');
		for (const role of ALL_ROLES) {
			for (const status of STATUSES) {
				const want = (status === 'draft' || status === 'rejected') && role !== null && role !== 'analyst';
				expect(isEditable(sar({ status }), as(role)), `${role} on ${status}`).toBe(want);
			}
			expect(isEditable(null, as(role)), `${role}, no SAR`).toBe(false);
		}
	});

	it('AC3 reviewer: a compliance officer or admin (old lines 102-104)', async () => {
		const isReviewer = need((await editor()).isReviewer, 'isReviewer');
		expect(ALL_ROLES.map((r) => isReviewer(as(r)))).toEqual([false, false, true, true, false]);
	});

	it("AC3 preparer: the SAR's preparedBy is the signed-in user's name, by strict equality (old lines 106-108)", async () => {
		const isPreparer = need((await editor()).isPreparer, 'isPreparer');
		expect(isPreparer(sar({ preparedBy: 'Olivia Officer' }), 'Olivia Officer')).toBe(true);
		expect(isPreparer(sar({ preparedBy: 'Olivia Officer' }), 'Oscar Officer')).toBe(false);
		expect(isPreparer(sar({ preparedBy: 'Olivia Officer' }), 'olivia officer')).toBe(false);
		expect(isPreparer(sar({ preparedBy: 'Olivia Officer' }), undefined)).toBe(false);
		// `this.sar?.preparedBy === this.auth.user?.name`: no SAR and no user are undefined === undefined.
		expect(isPreparer(null, undefined)).toBe(true);
		expect(isPreparer(null, 'Olivia Officer')).toBe(false);
	});
});

describe('AC3 the workflow step', () => {
	it('AC3 flowIndex: rejected and no SAR are step 0, else the place in the flow (old lines 114-117)', async () => {
		const flowIndex = need((await editor()).flowIndex, 'flowIndex');
		expect(STATUSES.map((status) => flowIndex(sar({ status })))).toEqual([0, 1, 2, 3, 0]);
		expect(flowIndex(null)).toBe(0);
	});

	it('AC3 stepper classes: done before the current step and all when filed, current only when not filed (template lines 19-21)', async () => {
		const m = await editor();
		const flowIndex = need(m.flowIndex, 'flowIndex');
		const stepClass = need(m.stepClass, 'stepClass');
		const row = (status: SarStatus) => [0, 1, 2, 3].map((i) => stepClass(i, flowIndex(sar({ status })), status));
		expect(row('draft')).toEqual(['is-current', '', '', '']);
		expect(row('rejected')).toEqual(['is-current', '', '', '']);
		expect(row('in_review')).toEqual(['is-done', 'is-current', '', '']);
		expect(row('approved')).toEqual(['is-done', 'is-done', 'is-current', '']);
		expect(row('filed')).toEqual(['is-done', 'is-done', 'is-done', 'is-done']);
	});
});

describe('AC3 the form a load gives and the record a save sends', () => {
	it('AC3 formFromSar: dates cut to the day, typologies copied, subjects with their defaults (old load and subjectGroup)', async () => {
		const formFromSar = need((await editor()).formFromSar, 'formFromSar');
		const source = sar({
			activityStart: '2026-09-01T23:30:00.000Z',
			activityEnd: '2026-10-15T00:00:00.000Z',
			subjects: [{ name: 'James Rossi', role: 'Signatory', idNumber: 'P-1' }, { name: 'Acme Ltd', role: 'Counterparty' }]
		});
		const f = formFromSar(source);
		expect(f).toEqual({
			jurisdiction: 'NCA (UK)',
			amount: 125000.5,
			activityStart: '2026-09-01',
			activityEnd: '2026-10-15',
			typologies: ['Structuring / smurfing'],
			subjects: [
				{ name: 'James Rossi', role: 'Signatory', idNumber: 'P-1' },
				{ name: 'Acme Ltd', role: 'Counterparty', idNumber: '' }
			],
			narrative: 'N'.repeat(240)
		});
		expect(f.typologies).not.toBe(source.typologies);
		f.subjects[0]!.name = 'changed';
		expect(source.subjects[0]!.name).toBe('James Rossi');
		expect(formFromSar(sar({ subjects: [] })).subjects).toEqual([]);
		const partial = sar({ subjects: [{} as never] });
		expect(formFromSar(partial).subjects).toEqual([{ name: '', role: 'Primary subject', idNumber: '' }]);
	});

	it('AC3 newSubject: an empty Associated party (old addSubject)', async () => {
		const newSubject = need((await editor()).newSubject, 'newSubject');
		expect(newSubject()).toEqual({ name: '', role: 'Associated party', idNumber: '' });
		expect(newSubject()).not.toBe(newSubject());
	});

	it('AC3 sarFromForm: the SAR with the form over it, amount a number, dates as ISO (old persist)', async () => {
		const sarFromForm = need((await editor()).sarFromForm, 'sarFromForm');
		const source = sar({ reviewer: 'Olivia Officer', reviewComment: 'Add the dates' });
		const f = form({ amount: 99.5, activityStart: '2026-01-05', activityEnd: '2026-02-28', subjects: [{ name: 'Al', role: 'Signatory', idNumber: '' }] });
		expect(sarFromForm(source, f)).toEqual({
			...source,
			jurisdiction: 'FinCEN (US)',
			amount: 99.5,
			activityStart: '2026-01-05T00:00:00.000Z',
			activityEnd: '2026-02-28T00:00:00.000Z',
			typologies: ['Structuring / smurfing'],
			subjects: [{ name: 'Al', role: 'Signatory', idNumber: '' }],
			narrative: 'N'.repeat(200)
		});
		expect(sarFromForm(source, form({ amount: null })).amount).toBe(0);
		expect(source.amount).toBe(125000.5);
	});

	it('AC3 sarFromForm: an empty or bad date throws RangeError, as new Date(...).toISOString() did', async () => {
		const sarFromForm = need((await editor()).sarFromForm, 'sarFromForm');
		expect(() => sarFromForm(sar(), form({ activityStart: '' }))).toThrow(RangeError);
		expect(() => sarFromForm(sar(), form({ activityEnd: 'not a date' }))).toThrow(RangeError);
	});
});

describe("AC3 each field's validation, as Angular 15's validators", () => {
	it('AC3 a complete form has no errors and is not invalid', async () => {
		const m = await editor();
		expect(need(m.errors, 'errors')(form())).toEqual({});
		expect(need(m.invalid, 'invalid')(form())).toBe(false);
	});

	it('AC3 amount: required when empty, min 0.01 otherwise', async () => {
		const errors = need((await editor()).errors, 'errors');
		const cases: [number | null, string | undefined][] = [
			[null, 'required'],
			[0, 'min'],
			[-5, 'min'],
			[0.009, 'min'],
			[0.01, undefined],
			[1, undefined],
			[Number.NaN, undefined]
		];
		for (const [amount, code] of cases) expect(errors(form({ amount }))['amount'], String(amount)).toBe(code);
	});

	it('AC3 activity dates: each required; the group\'s dateRange when both are set and end is before start (string order)', async () => {
		const errors = need((await editor()).errors, 'errors');
		expect(errors(form({ activityStart: '' }))).toEqual({ activityStart: 'required' });
		expect(errors(form({ activityEnd: '' }))).toEqual({ activityEnd: 'required' });
		expect(errors(form({ activityStart: '', activityEnd: '' }))).toEqual({ activityStart: 'required', activityEnd: 'required' });
		expect(errors(form({ activityStart: '2026-10-02', activityEnd: '2026-10-01' }))).toEqual({ dateRange: 'dateRange' });
		expect(errors(form({ activityStart: '2026-10-01', activityEnd: '2026-10-01' }))).toEqual({});
		expect(errors(form({ activityStart: '2025-12-31', activityEnd: '2026-01-01' }))).toEqual({});
	});

	it('AC3 typologies: required when the list is empty', async () => {
		const errors = need((await editor()).errors, 'errors');
		expect(errors(form({ typologies: [] }))).toEqual({ typologies: 'required' });
		expect(errors(form({ typologies: ['Sanctions evasion', 'Terrorist financing'] }))).toEqual({});
	});

	it("AC3 each subject's name: required when empty, minlength 2 on the raw value (spaces count); no subjects is valid", async () => {
		const errors = need((await editor()).errors, 'errors');
		const subjects = (...names: string[]) => names.map((name) => ({ name, role: 'Primary subject', idNumber: '' }));
		expect(errors(form({ subjects: subjects('', 'A', 'Al', '  ', ' ') }))).toEqual({
			'subjects.0.name': 'required',
			'subjects.1.name': 'minlength',
			'subjects.4.name': 'minlength'
		});
		expect(errors(form({ subjects: [] }))).toEqual({});
	});

	it('AC3 narrative: required when empty, then minlength 200 and maxlength 8000 on the raw length', async () => {
		const errors = need((await editor()).errors, 'errors');
		const cases: [string, string | undefined][] = [
			['', 'required'],
			[' ', 'minlength'],
			['x'.repeat(199), 'minlength'],
			['x'.repeat(200), undefined],
			[' '.repeat(200), undefined],
			['x'.repeat(8000), undefined],
			['x'.repeat(8001), 'maxlength']
		];
		for (const [narrative, code] of cases) expect(errors(form({ narrative }))['narrative'], `${narrative.length} characters`).toBe(code);
	});

	it('AC3 invalid: any error, a field or the date range', async () => {
		const invalid = need((await editor()).invalid, 'invalid');
		expect(invalid(form({ amount: null }))).toBe(true);
		expect(invalid(form({ activityStart: '2026-10-02', activityEnd: '2026-10-01' }))).toBe(true);
		expect(invalid(form({ subjects: [{ name: 'A', role: 'Primary subject', idNumber: '' }] }))).toBe(true);
		expect(invalid(form({ narrative: 'x'.repeat(8001) }))).toBe(true);
		expect(invalid(form({ subjects: [] }))).toBe(false);
	});
});

describe('AC3 the narrative counter and the filing checklist', () => {
	it('AC3 narrativeLength is the trimmed length (old line 111)', async () => {
		const narrativeLength = need((await editor()).narrativeLength, 'narrativeLength');
		expect(narrativeLength(form({ narrative: '' }))).toBe(0);
		expect(narrativeLength(form({ narrative: '  ab c \n' }))).toBe(4);
		expect(narrativeLength(form({ narrative: 'x'.repeat(250) }))).toBe(250);
	});

	it('AC3 checklist labels and a complete enabled form all ticked (old lines 118-126)', async () => {
		const checklist = need((await editor()).checklist, 'checklist');
		expect(checklist(form(), false)).toEqual([
			{ label: 'Activity period and amount', ok: true },
			{ label: 'At least one typology', ok: true },
			{ label: 'Subject details', ok: true },
			{ label: 'Narrative ≥ 200 characters', ok: true }
		]);
	});

	it('AC3 checklist items fail on their own inputs', async () => {
		const checklist = need((await editor()).checklist, 'checklist');
		const oks = (patch: Parameters<typeof form>[0]) => checklist(form(patch), false).map((c) => c.ok);
		expect(oks({ amount: null })).toEqual([false, true, true, true]);
		expect(oks({ amount: 0 })).toEqual([false, true, true, true]);
		expect(oks({ activityStart: '' })).toEqual([false, true, true, true]);
		expect(oks({ activityEnd: '' })).toEqual([false, true, true, true]);
		expect(oks({ activityStart: '2026-10-02', activityEnd: '2026-10-01' })).toEqual([false, true, true, true]);
		expect(oks({ typologies: [] })).toEqual([true, false, true, true]);
		expect(oks({ subjects: [] })).toEqual([true, true, false, true]);
		expect(oks({ subjects: [{ name: 'Al', role: 'Signatory', idNumber: '' }, { name: 'B', role: 'Signatory', idNumber: '' }] })).toEqual([true, true, false, true]);
		// The narrative item counts the trimmed text; validation counts the raw text.
		expect(oks({ narrative: ' '.repeat(10) + 'x'.repeat(199) })).toEqual([true, true, true, false]);
		expect(oks({ narrative: 'x'.repeat(8001) })).toEqual([true, true, true, true]);
	});

	it('AC3 a disabled form (a read-only SAR): amount and subjects are not valid, so those two items are never ticked', async () => {
		const checklist = need((await editor()).checklist, 'checklist');
		expect(checklist(form(), true).map((c) => c.ok)).toEqual([false, true, false, true]);
		expect(checklist(form({ typologies: [], narrative: '' }), true).map((c) => c.ok)).toEqual([false, false, false, false]);
	});
});

describe('AC3 the typology toggle', () => {
	it('AC3 removes a selected typology, adds another at the end, and drops duplicates as the old Set did (old lines 133-140)', async () => {
		const toggleTypology = need((await editor()).toggleTypology, 'toggleTypology');
		expect(toggleTypology(['A', 'B', 'C'], 'B')).toEqual(['A', 'C']);
		expect(toggleTypology(['A', 'C'], 'B')).toEqual(['A', 'C', 'B']);
		expect(toggleTypology([], 'A')).toEqual(['A']);
		expect(toggleTypology(['A', 'B', 'A'], 'C')).toEqual(['A', 'B', 'C']);
		expect(toggleTypology(['A', 'B', 'A'], 'A')).toEqual(['B']);
		const list = ['A'];
		toggleTypology(list, 'B');
		expect(list).toEqual(['A']);
	});
});
