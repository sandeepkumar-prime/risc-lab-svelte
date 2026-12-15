// RISC-28 AC3: the timeline sorts a copy, newest first, and leaves the events it was given in their order. Each
// test renders its own fresh copy of the recorded events, so an earlier test that sorted the shared record cannot
// hide a sort in place (blind review, 2026-12-15, finding 1).
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import { TIMELINE_PATH, component, golden } from './modules';

let Timeline: Component<any>;

beforeAll(async () => {
	Timeline = await component(TIMELINE_PATH);
});

const fresh = (name: string) => structuredClone(golden.timeline[name]?.events ?? []);

describe('AC3 Timeline leaves its input alone', () => {
	it('AC3 the recorded every-type set is out of order, so a sort in place would show', () => {
		const events = fresh('case timeline, every type, out of order');
		const newestFirst = [...events].sort((a, b) => b.at.localeCompare(a.at));
		expect(events.length).toBeGreaterThan(2);
		expect(events.map((e) => e.id)).not.toEqual(newestFirst.map((e) => e.id));
	});

	it('AC3 does not reorder a fresh copy of the events it was given', async () => {
		const events = fresh('case timeline, every type, out of order');
		const before = JSON.stringify(events);
		await render(Timeline, { props: { events } });
		expect(JSON.stringify(events)).toBe(before);
	});
});
