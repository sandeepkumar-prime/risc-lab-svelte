// RISC-29 AC4, the edges Verify found no test for: inputs beyond the seeded dates, where the shared formatDate
// must still read as the old `date` pipe (Angular 15.2.10 formatDate, en-US, the browser's time zone). Each
// expected text was recorded from Angular's own formatDate behind the old pipe's empty rule
// (.prime/tmp/RISC-29/b3/sbs.mjs in the programme folder). Calendar dates and local times read the same in
// every zone, so each case runs in three; the one zone-bound case runs in New York, as Verify found it.
import { afterAll, describe, expect, it } from 'vitest';
import { formatDate } from './format';

const startZone = process.env['TZ'];
const ZONES = ['UTC', 'Asia/Kolkata', 'America/New_York'];
const FULL = 'EEEE, MMM d, y, HH:mm';
const TWELVE = 'MMM d, y, h:mm a';
const INVALID = 'undefined, undefined NaN, NaN, NaN:NaN';
const INVALID_TWELVE = 'undefined NaN, NaN, NaN:NaN PM';

/** A local time in the zone the test runs in, with the year set as given (0 to 99 kept, not 19xx). */
function local(year: number, month: number, day: number, hours = 0): Date {
	const date = new Date(0);
	date.setFullYear(year, month, day);
	date.setHours(hours, 0, 0, 0);
	return date;
}

afterAll(() => {
	if (startZone === undefined) delete process.env['TZ'];
	else process.env['TZ'] = startZone;
});

describe.each(ZONES)('AC4 date pipe edges in %s', (zone) => {
	it('AC4 a calendar date with a year from 0 to 99 keeps its year and weekday', () => {
		process.env['TZ'] = zone;
		expect(formatDate('0001-01-01', FULL)).toBe('Monday, Jan 1, 1, 00:00');
		expect(formatDate('0050-03-01', FULL)).toBe('Tuesday, Mar 1, 50, 00:00');
		expect(formatDate('0099-06-15', 'MMM d, y')).toBe('Jun 15, 99');
		expect(formatDate('0099-06-15', FULL)).toBe('Monday, Jun 15, 99, 00:00');
		expect(formatDate('0099', FULL)).toBe('Thursday, Jan 1, 99, 00:00');
		expect(formatDate('0099-02', TWELVE)).toBe('Feb 1, 99, 12:00 AM');
		expect(formatDate('0100-01-01', FULL)).toBe('Friday, Jan 1, 100, 00:00');
	});

	it('AC4 a year of 0 or less prints as its era year', () => {
		process.env['TZ'] = zone;
		expect(formatDate('0000-06-15', FULL)).toBe('Thursday, Jun 15, 1, 00:00');
		expect(formatDate('0000', 'y')).toBe('1');
		expect(formatDate(local(0, 5, 15), 'MMM d, y')).toBe('Jun 15, 1');
		expect(formatDate(local(-1, 5, 14), FULL)).toBe('Monday, Jun 14, 2, 00:00');
		expect(formatDate(local(-1, 0, 1, 13), TWELVE)).toBe('Jan 1, 2, 1:00 PM');
	});

	it('AC4 a number or number text out of a date\'s range prints as the old pipe did, without throwing', () => {
		process.env['TZ'] = zone;
		for (const value of [Infinity, -Infinity, 8640000000000001, '8640000000000001', '275761-01-01T00:00:00Z', '999999-01-01']) {
			expect(formatDate(value, FULL), String(value)).toBe(INVALID);
			expect(formatDate(value, TWELVE), String(value)).toBe(INVALID_TWELVE);
			expect(formatDate(value, 'MMM d, y'), String(value)).toBe('undefined NaN, NaN');
		}
	});

	it('AC4 a text or Date that is not a date is still refused, as the old pipe threw', () => {
		process.env['TZ'] = zone;
		for (const value of ['nonsense', 'Infinity', new Date(NaN)]) {
			expect(() => formatDate(value, FULL), String(value)).toThrow();
		}
	});
});

describe('AC4 date pipe edges, zone-bound', () => {
	it('AC4 an instant in year 1 seen from New York reads Dec 31, 1 (Verify\'s case)', () => {
		process.env['TZ'] = 'America/New_York';
		expect(formatDate('0001-01-01T00:00:00.000+05:30', 'MMM d, y')).toBe('Dec 31, 1');
		expect(formatDate('-000001-06-15T00:00:00Z', 'MMM d, y')).toBe('Jun 14, 2');
	});
});
