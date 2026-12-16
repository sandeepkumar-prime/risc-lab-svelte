// Tess, RISC-28 Verify: one input set for both the old (Angular) and the new (Svelte) side.
import { readFileSync, writeFileSync } from 'node:fs';
const [, , oldRoot, out] = process.argv;
const ref = readFileSync(`${oldRoot}/src/app/core/mock/reference-data.ts`, 'utf8');
const wf = readFileSync(`${oldRoot}/src/app/core/utils/workflow.ts`, 'utf8');
const ui = readFileSync(`${oldRoot}/src/app/shared/components/ui.components.ts`, 'utf8');
const codes = [...ref.matchAll(/code: '([A-Z]{2})'/g)].map((m) => m[1]);
const block = (src, name) => src.slice(src.indexOf(name)).split('};')[0];
const keysOf = (txt) => [...txt.matchAll(/^\s+([a-z_]+):/gm)].map((m) => m[1]);
const tones = keysOf(block(ui, 'const TONES'));
const labelKeys = ['CASE_STATUS_LABEL', 'ALERT_STATUS_LABEL', 'SAR_STATUS_LABEL', 'ROLE_LABEL', 'SCENARIO_LABEL'].flatMap((n) => keysOf(block(wf, `export const ${n}`)));
const extra = ['', 'unknown_value', 'sar', 'SAR', 'kyc', 'Pep', 'edd', 'ach', 'ubo', 'ubos', 'x', 'already Capital', 'two__underscores', '_lead', 'trail_', 'ÉLAN_vital', 'multi word value', 'Closed', 'NEW', '42'];
const values = [...new Set([...tones, ...labelKeys, ...extra])];
const kinds = ['plain', 'alert', 'case', 'sar', 'role', 'scenario'];
const badgeCases = [];
for (const kind of kinds) {
	for (const v of values) badgeCases.push({ value: v, kind });
	badgeCases.push({ value: null, kind });
	badgeCases.push({ value: '__undefined__', kind });
}
for (const v of ['new', 'critical', 'unknown_value', '', null]) {
	badgeCases.push({ value: v, kind: 'alert', label: 'Custom label' });
	badgeCases.push({ value: v, kind: 'alert', toneOverride: 'danger' });
	badgeCases.push({ value: v, kind: 'case', toneOverride: 'made-up' });
	badgeCases.push({ value: v, kind: 'case', dot: false });
	badgeCases.push({ value: v, kind: 'sar', label: 'L', toneOverride: 'success', dot: false });
	badgeCases.push({ value: v, kind: 'plain', label: '' });
}
const countryInputs = [...codes, '', null, '__undefined__', 'ZZ', 'in', 'us', ' IN', 'IND', 'XK', 'EU'];
const instants = [
	'2024-01-01T00:00:00.000Z', '2023-12-31T23:59:59.999Z', '2024-02-29T12:30:00.000Z', '2024-03-10T06:59:00.000Z',
	'2024-03-10T07:00:00.000Z', '2024-03-31T00:59:00.000Z', '2024-03-31T01:00:00.000Z', '2024-04-06T16:29:00.000Z',
	'2024-04-06T16:30:00.000Z', '2024-10-05T16:30:00.000Z', '2024-10-27T01:00:00.000Z', '2024-11-03T05:59:00.000Z',
	'2024-11-03T06:00:00.000Z', '2026-12-16T09:05:07.123Z', '2026-06-30T13:45:00Z', '2025-07-04T00:00:00.000Z',
	'2025-07-04T10:00:00+05:30', '2025-07-04T23:30:00-03:30', '2000-01-01T00:00:00.000Z', '1999-12-31T12:00:00.000Z',
	'2026-01-09T08:07:00.000Z', '2026-09-19T19:09:59.500Z', '2030-12-31T23:59:00.000Z', '2026-05-15T00:00:30.000Z'
];
const types = ['created', 'status', 'assignment', 'note', 'alert', 'document', 'sar', 'disposition', 'unknown', '', 'constructor_x'];
const timelines = {
	empty: [],
	every_type: types.map((t, i) => ({ id: `e${i}`, at: instants[(i * 7) % instants.length], type: t, actor: `Actor ${i}`, message: `Message ${i} <b>not html</b>` })),
	all_instants: instants.map((at, i) => ({ id: `d${i}`, at, type: types[i % 8], actor: i % 3 ? `A ${i}` : 'System', message: `M${i}` })),
	ties: [
		{ id: 't1', at: '2026-01-01T10:00:00.000Z', type: 'note', actor: 'One', message: 'first given' },
		{ id: 't2', at: '2026-01-01T10:00:00.000Z', type: 'status', actor: 'Two', message: 'second given' },
		{ id: 't3', at: '2026-01-02T10:00:00.000Z', type: 'sar', actor: 'Three', message: 'newest' },
		{ id: 't4', at: '2026-01-01T10:00:00.000Z', type: 'alert', actor: 'Four', message: 'third given' }
	],
	whitespace: [{ id: 'w', at: instants[0], type: 'note', actor: '  Spaced  ', message: '  line one\nline two  ' }]
};
const names = ['Priya Sharma', 'Mei Lin', 'Arjun Mehta', 'sarah', 'José  María  López', ''];
const noteLists = {
	empty: [],
	one: [{ id: 'n1', authorId: 'U1', authorName: 'Priya Sharma', createdAt: instants[13], text: 'Only note' }],
	many: instants.slice(0, 12).map((c, i) => ({ id: `n${i}`, authorId: `U${i}`, authorName: names[i % names.length], createdAt: c, text: `Note ${i}\n  with  spaces ` })),
	ties: [
		{ id: 'a', authorId: 'U1', authorName: 'A A', createdAt: '2026-02-02T02:02:00.000Z', text: 'a' },
		{ id: 'b', authorId: 'U2', authorName: 'B B', createdAt: '2026-02-02T02:02:00.000Z', text: 'b' },
		{ id: 'c', authorId: 'U3', authorName: 'C C', createdAt: '2026-02-03T02:02:00.000Z', text: 'c' }
	]
};
const failures = [
	{ http: [500, 'Internal Server Error', '/api/alerts', { message: 'Database unavailable' }] },
	{ http: [404, 'Not Found', '/api/cases/X', null] },
	{ http: [403, 'Forbidden', '/api/x', { message: '' }] },
	{ http: [409, 'Conflict', '/api/x', { other: 1 }] },
	{ http: [0, 'Unknown Error', '/api/alerts', null] },
	{ http: [0, 'Unknown Error', '/api/alerts', { message: 'ignored' }] },
	{ http: [401, '', '/api/x', null] },
	{ http: [422, 'Unprocessable', '/api/x', 'plain string body'] },
	{ error: 'Request timed out' },
	{ error: '' },
	{ raw: 'a thrown string' },
	{ raw: null },
	{ raw: '__undefined__' },
	{ raw: { message: 'not an Error' } }
];
const data = [[{ id: 'A1' }], [], 0, '', null, false, { a: 1 }, 'text'];
const roleLists = [[], ['analyst'], ['admin'], ['admin', 'compliance_officer'], ['investigator', 'analyst'], ['analyst', 'investigator', 'compliance_officer', 'admin']];
const userSeq = [null, 'analyst', 'investigator', null, 'compliance_officer', 'admin', 'analyst', null, 'admin'];
const inputs = { countryInputs, badgeCases, timelines, noteLists, failures, data, roleLists, userSeq };
writeFileSync(out, `// generated by gen-inputs.mjs\nexport const SBS: any = ${JSON.stringify(inputs, null, 1)};\n`);
console.log(`countries ${countryInputs.length}, badges ${badgeCases.length}, instants ${instants.length}, timelines ${Object.keys(timelines).length}, note lists ${Object.keys(noteLists).length}, failures ${failures.length}, data ${data.length}, role lists ${roleLists.length} x users ${userSeq.length}`);
