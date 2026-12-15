// RISC-28 AC3, outside UTC: the old date pipe ('MMM d, y, HH:mm', en-US) writes the browser's local time, so a
// test that runs only in UTC cannot tell local time from UTC (blind review, 2026-12-15, finding 2). This file
// runs in three browser projects, Pacific/Kiritimati (UTC+14), America/New_York (daylight saving) and
// Australia/Adelaide (UTC+9:30 or +10:30, so local minutes differ from UTC's: second review), and compares
// with Angular 15.2.10's own formatDate in the same zone: docs/cards/RISC-28-sbs/golden-local-ref.json.
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import { text } from '../../../test-helpers/ui';
import { FORMAT_PATH, TIMELINE_PATH, component, load, need, type FormatModule } from '../modules';
import localJson from '../../../../docs/cards/RISC-28-sbs/golden-local-ref.json';

const local = localJson as { angularCommon: string; locale: string; zones: Record<string, Record<string, string>> };
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const record = local.zones[zone] ?? {};

let Timeline: Component<any>;

beforeAll(async () => {
	Timeline = await component(TIMELINE_PATH);
});

describe(`AC3 the date text in local time (${zone})`, () => {
	it('AC3 the browser runs in a recorded zone other than UTC', () => {
		expect(zone).not.toBe('UTC');
		expect(Object.keys(local.zones)).toContain(zone);
		expect(Object.keys(record)).toHaveLength(8);
	});

	it('AC3 dateTime writes each recorded instant in local time, as the old date pipe did', async () => {
		const dateTime = need((await load<Partial<FormatModule>>(FORMAT_PATH)).dateTime, 'dateTime');
		const got = Object.fromEntries(Object.keys(record).map((at) => [at, dateTime(at)]));
		expect(got).toEqual(record);
	});

	it('AC3 the timeline writes its dates in local time', async () => {
		const events = Object.keys(record).map((at, i) => ({ id: `d${i}`, at, type: 'status', actor: `Actor ${i}`, message: `Event ${i}` }));
		const { container } = await render(Timeline, { props: { events } });
		const metas = Array.from(container.querySelectorAll('app-timeline .timeline__meta')).map((m) => text(m));
		const expected = [...events].sort((a, b) => b.at.localeCompare(a.at)).map((e) => `${e.actor} · ${record[e.at]}`);
		expect(metas).toEqual(expected);
	});
});
