// RISC-28 AC3: the timeline draws the events newest first, each with the old icon for its type ('info' when
// unknown), its message and "actor · date", the date as the old app wrote it ('MMM d, y, HH:mm', en-US), in UTC
// as the reference's e2e runs. Expected values: docs/cards/RISC-28-sbs/golden-ref.json, recorded from the old
// TimelineComponent and Angular 15.2.10's own formatDate.
// Old template: <ol class="timeline"><li *ngFor="let e of sorted" class="timeline__item"><span class="timeline__icon">
// <app-icon [name]="icon(e)" [size]="14"></app-icon></span><div><p class="timeline__msg">{{ e.message }}</p>
// <span class="timeline__meta">{{ e.actor }} · {{ e.at | date: 'MMM d, y, HH:mm' }}</span></div></li></ol>
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import { classes, iconOf, tags, text } from '../../test-helpers/ui';
import { FORMAT_PATH, TIMELINE_PATH, component, golden, load, need, type FormatModule } from './modules';

// Props go under `props`: a top-level `events` key is Svelte's mount option, not the prop (harness fix, Build).
let Timeline: Component<any>;

beforeAll(async () => {
	Timeline = await component(TIMELINE_PATH);
});

describe('AC3 the date text', () => {
	it('AC3 the tests run in time zone UTC, as the record was made', () => {
		expect(golden.timeZone).toBe('UTC');
		expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('UTC');
		expect(new Date('2026-06-01T00:00:00Z').getTimezoneOffset()).toBe(0);
	});

	it('AC3 dateTime writes each recorded instant as the old date pipe did', async () => {
		const dateTime = need((await load<Partial<FormatModule>>(FORMAT_PATH)).dateTime, 'dateTime');
		const got = Object.fromEntries(Object.keys(golden.dateTime).map((at) => [at, dateTime(at)]));
		expect(got).toEqual(golden.dateTime);
	});
});

describe('AC3 Timeline', () => {
	for (const [name, record] of Object.entries(golden.timeline)) {
		it(`AC3 draws the old timeline: ${name}`, async () => {
			const { container } = await render(Timeline, { props: { events: record.events } });
			const host = container.querySelector('app-timeline');
			expect(tags(host)).toEqual(['ol']);
			const list = host?.firstElementChild;
			expect(classes(list)).toEqual(['timeline']);
			const items = Array.from(list?.children ?? []);
			const drawn = items.map((li) => {
				const [iconBox, body] = Array.from(li.children);
				const [msg, meta] = Array.from(body?.children ?? []);
				return {
					tag: li.tagName.toLowerCase(),
					classes: classes(li),
					children: tags(li),
					iconBox: classes(iconBox),
					icon: iconOf(iconBox?.firstElementChild),
					body: tags(body),
					msgClasses: classes(msg),
					message: msg?.textContent,
					metaClasses: classes(meta),
					meta: text(meta)
				};
			});
			expect(drawn).toEqual(
				record.drawn.map((d) => ({
					tag: 'li',
					classes: ['timeline__item'],
					children: ['span', 'div'],
					iconBox: ['timeline__icon'],
					icon: { name: d.icon, size: '14' },
					body: ['p', 'span'],
					msgClasses: ['timeline__msg'],
					message: d.message,
					metaClasses: ['timeline__meta'],
					meta: d.meta
				}))
			);
		});
	}

	it('AC3 does not reorder the events it was given', async () => {
		const events = golden.timeline['case timeline, every type, out of order']?.events ?? [];
		const before = JSON.stringify(events);
		await render(Timeline, { props: { events } });
		expect(JSON.stringify(events)).toBe(before);
	});
});
