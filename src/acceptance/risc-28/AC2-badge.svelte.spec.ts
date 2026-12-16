// RISC-28 AC2: the badge draws what the old app-badge drew (element, classes, dot, text) for every input recorded
// from the old component (docs/cards/RISC-28-sbs/golden-ref.json): each status tone in each kind, empty and
// unknown values, a set label, a tone override and the dot turned off.
// Old template: <span class="badge" [ngClass]="'badge--' + tone"><span class="badge__dot" *ngIf="dot"></span>{{ label || (value | statusLabel: kind) }}</span>
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import { classes, tags } from '../../test-helpers/ui';
import { BADGE_PATH, component, golden, valueOf, type BadgeRecord } from './modules';

let Badge: Component<any>;

beforeAll(async () => {
	Badge = await component(BADGE_PATH);
});

/** What the new badge draws, in the record's terms, plus anything the old markup did not have. */
async function drawn(props: Record<string, unknown>) {
	const { container, unmount } = await render(Badge, props);
	const host = container.querySelector('app-badge');
	const span = host?.firstElementChild ?? null;
	const out = {
		hostChildren: tags(host),
		classes: classes(span),
		dot: tags(span).includes('span'),
		dotClasses: tags(span).includes('span') ? classes(span?.firstElementChild) : [],
		spanChildren: tags(span),
		// The text exactly as drawn: the old template has no whitespace around the label.
		text: span?.textContent ?? null
	};
	unmount();
	return out;
}

function expected(r: BadgeRecord) {
	return {
		hostChildren: ['span'],
		classes: [...r.classes].sort(),
		dot: r.dot,
		dotClasses: r.dot ? ['badge__dot'] : [],
		spanChildren: r.dot ? ['span'] : [],
		text: r.text
	};
}

describe('AC2 Badge', () => {
	it('AC2 the record covers every tone key of the old table in each of the six kinds', () => {
		expect(golden.toneKeys).toHaveLength(27);
		expect(Object.keys(golden.badge).sort()).toEqual(['alert', 'case', 'plain', 'role', 'sar', 'scenario']);
		for (const kind of Object.keys(golden.badge)) {
			for (const key of golden.toneKeys) expect(golden.badge[kind]).toHaveProperty(JSON.stringify(key));
		}
	});

	for (const kind of Object.keys(golden.badge)) {
		it(`AC2 draws the old badge for every recorded value, kind ${kind}`, async () => {
			const diffs: unknown[] = [];
			for (const [key, record] of Object.entries(golden.badge[kind] ?? {})) {
				const got = await drawn({ value: valueOf(key), kind });
				const want = expected(record);
				if (JSON.stringify(got) !== JSON.stringify(want)) diffs.push({ value: key, got, want });
			}
			expect(diffs).toEqual([]);
		});
	}

	for (const [name, record] of Object.entries(golden.badgeSets)) {
		it(`AC2 draws the old badge: ${name}`, async () => {
			expect(await drawn(record.inputs)).toEqual(expected(record));
		});
	}
});
