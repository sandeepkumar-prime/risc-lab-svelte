// RISC-52 AC3, the rules part: for the same choices the new rules build the same create request as the old
// CaseCreateComponent (risc-lab cba2465, case-create.component.ts) and its CaseService.create, and refuse it while
// any validator fails. Expected values are worked from the old code, line by line:
// - form (lines 20-28): customerSearch '', customerId '' required, title '' required + minLength(8) + maxLength(120),
//   type 'aml', priority 'medium', assigneeId '', summary '' required + minLength(20), alertIds [].
//   Angular's required fails only on '' (or null / empty array); minLength / maxLength count the raw string and
//   pass an empty one (required reports it).
// - submit (lines 104-119): `const { customerSearch, assigneeId, ...value } = getRawValue();`
//   `create({ ...value, assigneeId: assigneeId || undefined })`, so the body's keys are customerId, title, type,
//   priority, summary, alertIds, then assigneeId, and JSON drops assigneeId when it is undefined.
// - case.service.ts line 29: `http.post<Case>('/api/cases', req)`.
import { describe, expect, it, vi } from 'vitest';
import { CASES_PATH, CASE_CREATE_PATH, load, need, type CaseCreateModule, type CaseForm, type CasesModule } from './modules';

const post = vi.hoisted(() => vi.fn((_url: string, body?: unknown) => Promise.resolve({ id: 'CS-1', body })));
vi.mock('../../lib/core/http/api', () => ({ api: { post, get: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

const rules = () => load<CaseCreateModule>(CASE_CREATE_PATH);

const VALID: CaseForm = {
	customerId: 'C10063',
	title: 'Repeated large cash deposits',
	type: 'aml',
	priority: 'high',
	assigneeId: 'U004',
	summary: 'Customer deposited cash above reporting thresholds on several occasions.',
	alertIds: ['AL-00051']
};

describe('AC3 the old defaults', () => {
	it('AC3 DEFAULTS are the old form\'s initial value, without the search text', async () => {
		expect(need((await rules()).DEFAULTS, 'DEFAULTS')).toEqual({ customerId: '', title: '', type: 'aml', priority: 'medium', assigneeId: '', summary: '', alertIds: [] });
	});
});

describe('AC3 the old submit body', () => {
	it('AC3 an investigator chosen: every field, in the old order, assigneeId last', async () => {
		const body = need((await rules()).toRequest, 'toRequest')(VALID);
		expect(JSON.stringify(body)).toBe(
			'{"customerId":"C10063","title":"Repeated large cash deposits","type":"aml","priority":"high","summary":"Customer deposited cash above reporting thresholds on several occasions.","alertIds":["AL-00051"],"assigneeId":"U004"}'
		);
	});

	it('AC3 "Team queue" (assigneeId \'\'): assigneeId is left out of the body', async () => {
		const body = need((await rules()).toRequest, 'toRequest')({ ...VALID, assigneeId: '', alertIds: [] });
		expect(body.assigneeId).toBeUndefined();
		expect(JSON.stringify(body)).toBe(
			'{"customerId":"C10063","title":"Repeated large cash deposits","type":"aml","priority":"high","summary":"Customer deposited cash above reporting thresholds on several occasions.","alertIds":[]}'
		);
	});

	it('AC3 the body never holds the search text', async () => {
		const withSearch = { ...VALID, customerSearch: 'James Rossi' } as CaseForm;
		expect(Object.keys(need((await rules()).toRequest, 'toRequest')(withSearch))).not.toContain('customerSearch');
	});

	it('AC3 cases.create posts the body to /api/cases, as the old CaseService.create did', async () => {
		const m = await load<CasesModule>(CASES_PATH);
		const create = need(m.cases?.create, 'cases.create');
		const req = need((await rules()).toRequest, 'toRequest')(VALID);
		post.mockClear();
		await create(req);
		expect(post).toHaveBeenCalledTimes(1);
		expect(post).toHaveBeenCalledWith('/api/cases', req);
	});
});

describe('AC3 the old validators', () => {
	const cases: [string, Partial<CaseForm>, { customerId: boolean; title: boolean; summary: boolean }][] = [
		['a valid form', {}, { customerId: false, title: false, summary: false }],
		['no customer', { customerId: '' }, { customerId: true, title: false, summary: false }],
		['an empty title', { title: '' }, { customerId: false, title: true, summary: false }],
		['a 7-character title', { title: '1234567' }, { customerId: false, title: true, summary: false }],
		['an 8-character title', { title: '12345678' }, { customerId: false, title: false, summary: false }],
		['8 spaces (required and minLength count the raw value)', { title: '        ' }, { customerId: false, title: false, summary: false }],
		['a 120-character title', { title: 'x'.repeat(120) }, { customerId: false, title: false, summary: false }],
		['a 121-character title', { title: 'x'.repeat(121) }, { customerId: false, title: true, summary: false }],
		['an empty summary', { summary: '' }, { customerId: false, title: false, summary: true }],
		['a 19-character summary', { summary: 'x'.repeat(19) }, { customerId: false, title: false, summary: true }],
		['a 20-character summary', { summary: 'x'.repeat(20) }, { customerId: false, title: false, summary: false }],
		['the e2e spec\'s short values', { customerId: '', title: 'short', summary: 'too short' }, { customerId: true, title: true, summary: true }]
	];
	it.each(cases)('AC3 %s', async (_name, patch, expected) => {
		expect(need((await rules()).errors, 'errors')({ ...VALID, ...patch })).toEqual(expected);
	});

	it('AC3 the defaults fail all three, so nothing is sent from an untouched form', async () => {
		const m = await rules();
		expect(need(m.errors, 'errors')(need(m.DEFAULTS, 'DEFAULTS'))).toEqual({ customerId: true, title: true, summary: true });
	});
});
