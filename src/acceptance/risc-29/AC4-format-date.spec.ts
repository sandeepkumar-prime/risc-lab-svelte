// RISC-29 AC4: dates read as in the old app. The shared formatDate gives the same text as Angular's own
// formatDate (what the old `date` pipe called; en-US, the browser's time zone, since the old app sets no
// LOCALE_ID or DATE_PIPE_DEFAULT_OPTIONS) for every date in the seeded data, in each of the 11 patterns the old
// templates use, in two time zones (UTC, and Asia/Kolkata for a half-hour offset). The old text is recorded in
// docs/cards/RISC-29-sbs/golden-dates.json by characterise-dates.mjs from the reference's own seed and Angular
// 15.2.10. In Node, where the time zone can be switched per test.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { FORMAT_PATH, SEED_PATH, load, need, type FormatModule, type SeedModule } from './modules';

interface Golden {
	reference: string;
	angular: string;
	now: string;
	inputs: string[];
	zones: Record<string, Record<string, string[]>>;
}

const golden: Golden = JSON.parse(readFileSync(fileURLToPath(new URL('../../../docs/cards/RISC-29-sbs/golden-dates.json', import.meta.url)), 'utf8'));
const PATTERNS = ['medium', 'y', 'HH:mm', 'MMM y', 'MMM d', 'MMM d, y', 'MMM d, HH:mm', 'MMM d, y HH:mm', 'MMM d, y, HH:mm', 'MMM d, y, h:mm a', 'EEEE, MMM d, y, HH:mm'];
const ZONE_OFFSET: Record<string, number> = { UTC: 0, 'Asia/Kolkata': -330 };
const DATE_TEXT = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

function seededDates(state: unknown): string[] {
	const seen = new Set<string>();
	const walk = (v: unknown): void => {
		if (typeof v === 'string') {
			if (DATE_TEXT.test(v)) seen.add(v);
		} else if (Array.isArray(v)) v.forEach(walk);
		else if (v && typeof v === 'object') Object.values(v).forEach(walk);
	};
	walk(state);
	return [...seen];
}

const startZone = process.env['TZ'];
function useZone(zone: string): void {
	process.env['TZ'] = zone;
	expect(new Date(golden.now).getTimezoneOffset(), `the run is in ${zone}`).toBe(ZONE_OFFSET[zone]);
}

async function formatDate() {
	return need((await load<FormatModule>(FORMAT_PATH)).formatDate, 'formatDate');
}

describe('AC4 dates read as in the old app', () => {
	afterAll(() => {
		if (startZone === undefined) delete process.env['TZ'];
		else process.env['TZ'] = startZone;
	});

	it('AC4 the record covers the 11 old patterns in two zones, from Angular 15.2.10 at risc-lab cba2465', () => {
		expect(golden.reference).toBe('risc-lab cba2465');
		expect(golden.angular).toBe('15.2.10');
		expect(Object.keys(golden.zones)).toEqual(['UTC', 'Asia/Kolkata']);
		for (const zone of Object.keys(golden.zones)) {
			expect(Object.keys(golden.zones[zone])).toEqual(PATTERNS);
			for (const p of PATTERNS) expect(golden.zones[zone][p]).toHaveLength(golden.inputs.length);
		}
	});

	it('AC4 the new seed holds the same dates as the old seed the record was made from', async () => {
		const { buildSeed } = await load<SeedModule>(SEED_PATH);
		expect(golden.inputs.length).toBeGreaterThan(5000);
		expect(golden.inputs.some((v) => v.length === 10)).toBe(true); // calendar dates, read as local midnight
		expect(seededDates(buildSeed(Date.parse(golden.now)))).toEqual(golden.inputs);
	});

	for (const zone of Object.keys(ZONE_OFFSET)) {
		for (const pattern of PATTERNS) {
			it(`AC4 '${pattern}' in ${zone} gives the old text for every seeded date`, async () => {
				const format = await formatDate();
				useZone(zone);
				const expected = golden.zones[zone][pattern];
				const actual = golden.inputs.map((v) => format(v, pattern));
				const wrong = golden.inputs.flatMap((v, i) => (actual[i] === expected[i] ? [] : [`${v}: ${JSON.stringify(actual[i])}, old ${JSON.stringify(expected[i])}`]));
				expect(wrong.slice(0, 5), `${wrong.length} of ${golden.inputs.length} differ`).toEqual([]);
			});
		}
	}

	it('AC4 the same instant as a number or a Date reads as its ISO text does', async () => {
		const format = await formatDate();
		useZone('Asia/Kolkata');
		const sample = golden.inputs.filter((v) => v.length > 10).slice(0, 50);
		for (const pattern of PATTERNS) {
			for (const v of sample) {
				const expected = golden.zones['Asia/Kolkata'][pattern][golden.inputs.indexOf(v)];
				expect(format(Date.parse(v), pattern)).toBe(expected);
				expect(format(new Date(v), pattern)).toBe(expected);
			}
		}
	});

	it('AC4 no value shows nothing, as the old pipe did for null, undefined and an empty text', async () => {
		const format = await formatDate();
		for (const pattern of PATTERNS) {
			expect(format(null, pattern)).toBe('');
			expect(format(undefined, pattern)).toBe('');
			expect(format('', pattern)).toBe('');
		}
	});

	it('AC4 a text that is not a date is refused, as the old pipe threw', async () => {
		const format = await formatDate();
		expect(() => format('not a date', 'MMM d, y')).toThrow();
	});

	it("AC4 RISC-28's dateTime agrees with formatDate 'MMM d, y, HH:mm' for every seeded timestamp", async () => {
		const format = await formatDate();
		const dateTime = need((await load<FormatModule>(FORMAT_PATH)).dateTime, 'dateTime (RISC-28)');
		for (const zone of Object.keys(ZONE_OFFSET)) {
			useZone(zone);
			const wrong = golden.inputs.filter((v) => v.length > 10 && dateTime(v) !== format(v, 'MMM d, y, HH:mm'));
			expect(wrong.slice(0, 5), `${zone}: ${wrong.length} differ`).toEqual([]);
		}
	});
});
