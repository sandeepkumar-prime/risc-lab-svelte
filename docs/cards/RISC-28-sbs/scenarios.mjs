// Inputs for the RISC-28 side-by-side: the badge over every kind, the timeline, the notes list and the date
// format, with the shapes the old pages pass (ISO date-times from the mock API) and edge cases.

export const KINDS = ['alert', 'case', 'sar', 'role', 'scenario', 'plain'];

// Values beyond the old TONES table's keys (those are read from the old source and added by the recorder).
export const EXTRA_VALUES = ['', null, undefined, 'unknown_value', 'kyc', 'SAR', 'Investigating', 'structuring', 'analyst', 'compliance_officer', 'under_review'];

// Inputs a page sets besides value and kind.
export const BADGE_SETS = {
	'label set': { value: 'escalated', kind: 'alert', label: 'Needs you' },
	'label set, empty value': { value: '', label: 'Custom' },
	'tone override': { value: 'closed', kind: 'case', toneOverride: 'success' },
	'tone override, unknown value': { value: 'whatever', toneOverride: 'orange' },
	'dot off': { value: 'high', dot: false },
	'dot off, label and tone override': { value: 'new', kind: 'alert', dot: false, label: 'Fresh', toneOverride: 'violet' },
	'defaults (no inputs)': {}
};

export const DATES = [
	'2026-12-14T09:05:00.000Z',
	'2026-01-01T00:00:00.000Z',
	'2026-12-31T23:59:59.999Z',
	'2026-03-08T02:30:00-05:00',
	'2026-07-04T12:00:00+05:30',
	'2025-02-28T13:07:42Z',
	'2024-02-29T18:45:00.123Z',
	'1999-11-09T05:00:00.000Z'
];

const ev = (id, at, type, actor, message) => ({ id, at, type, actor, message });

export const TIMELINES = {
	'case timeline, every type, out of order': [
		ev('e1', '2026-12-01T08:00:00.000Z', 'created', 'System', 'Case opened from alert ALT-1042'),
		ev('e2', '2026-12-03T14:22:00.000Z', 'assignment', 'Priya Shah', 'Assigned to Daniel Okafor'),
		ev('e3', '2026-12-02T09:15:00.000Z', 'alert', 'System', 'Alert ALT-1043 linked'),
		ev('e4', '2026-12-05T16:40:00.000Z', 'status', 'Daniel Okafor', 'Status changed to Investigating'),
		ev('e5', '2026-12-04T11:05:00.000Z', 'note', 'Daniel Okafor', 'Added a note'),
		ev('e6', '2026-12-06T10:00:00.000Z', 'document', 'Daniel Okafor', 'Uploaded bank-statement.pdf'),
		ev('e7', '2026-12-08T13:30:00.000Z', 'sar', 'Maria Lopez', 'SAR-0091 drafted'),
		ev('e8', '2026-12-09T17:59:00.000Z', 'disposition', 'Maria Lopez', 'Closed: true positive')
	],
	'unknown type draws the info icon': [ev('u1', '2026-12-10T10:00:00.000Z', 'comment', 'Ann Lee', 'Something else happened')],
	'ties keep input order': [
		ev('t1', '2026-12-10T10:00:00.000Z', 'note', 'A', 'first given'),
		ev('t2', '2026-12-11T10:00:00.000Z', 'status', 'B', 'newest'),
		ev('t3', '2026-12-10T10:00:00.000Z', 'note', 'C', 'second given')
	],
	'dates across the year and offsets': DATES.map((at, i) => ev(`d${i}`, at, 'status', `Actor ${i}`, `Event ${i}`)),
	'empty': []
};

const note = (id, createdAt, authorName, text) => ({ id, authorId: `u-${authorName}`, authorName, createdAt, text });

export const NOTES = {
	'three notes, out of order': [
		note('n1', '2026-12-02T09:00:00.000Z', 'Daniel Okafor', 'Customer called about the wire.'),
		note('n2', '2026-12-04T15:30:00.000Z', 'Priya Shah', 'Requested source of funds.'),
		note('n3', '2026-12-03T07:45:00.000Z', 'Maria Lopez', 'Counterparty is on the watch list.\nEscalating.')
	],
	'one note, single-word name': [note('s1', '2026-01-01T00:00:00.000Z', 'Admin', 'Hello')],
	'empty': []
};
