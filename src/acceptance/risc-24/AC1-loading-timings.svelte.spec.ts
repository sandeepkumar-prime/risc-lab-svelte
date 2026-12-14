// RISC-24 AC1: over the 16 recorded request patterns (docs/cards/RISC-24-sbs/scenarios.mjs), the new
// loading indicator turns on and off at the same times as the old bar in golden-ref.json, counting from
// when the indicator is created. The pattern that ends at exactly 120 ms is left out (a tie decided by
// rxjs's scheduling order, ruled outside the agreed inputs); the 119 and 121 ms patterns are compared.
// Each pattern drives RISC-11's count (`loading.start` / `loading.stop`) at its times on Vitest's fake
// clock, the indicator is created at the pattern's 'subscribe' time (else at 0), and every change of
// `visible` is recorded to the millisecond. In Chromium.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { scenarios } from '../../../docs/cards/RISC-24-sbs/scenarios.mjs';
import golden from '../../../docs/cards/RISC-24-sbs/golden-ref.json';
import { IndicatorProbe, resetCount } from './indicator.svelte';
import { LOADING_PATH, load, type LoadingModule } from './modules';

type Event = [number, 'start' | 'stop' | 'subscribe'];

const LEFT_OUT = 'request of exactly 120 ms';
/** Long enough for every pattern to settle: the last event is at 700 ms, plus the 120 ms wait. */
const HORIZON = 1500;

const recorded = golden.scenarios as unknown as Record<string, { visible: [number, boolean][] }>;
const patterns = scenarios as unknown as Record<string, Event[]>;

describe('AC1 loading indicator timings match the old bar', () => {
	let l: LoadingModule;
	let probe: IndicatorProbe | null = null;

	beforeEach(async () => {
		l = await load<LoadingModule>(LOADING_PATH);
		resetCount(l);
		vi.useFakeTimers({ now: 0 });
	});

	afterEach(() => {
		probe?.destroy();
		probe = null;
		vi.useRealTimers();
		resetCount(l);
	});

	it('AC1 the record covers 16 patterns and every one but the exact 120 ms tie is compared', () => {
		expect(Object.keys(patterns)).toHaveLength(16);
		expect(Object.keys(recorded).sort()).toEqual(Object.keys(patterns).sort());
		expect(Object.keys(patterns)).toContain(LEFT_OUT);
		expect(Object.keys(patterns)).toContain('request of 119 ms');
		expect(Object.keys(patterns)).toContain('request of 121 ms');
	});

	for (const name of Object.keys(patterns).filter((n) => n !== LEFT_OUT)) {
		it(`AC1 ${name}: the bar changes at the old times`, async () => {
			const events = patterns[name];
			const p = new IndicatorProbe(l);
			probe = p;
			// Events are scheduled first, as the recording scheduled them before any of the bar's own timers.
			for (const [time, what] of events) {
				setTimeout(() => {
					if (what === 'subscribe') p.create();
					else l.loading[what]();
					flushSync();
				}, time);
			}
			if (!events.some(([, what]) => what === 'subscribe')) p.create();
			await p.runUntil(HORIZON);
			expect(p.changes).toEqual(recorded[name].visible);
		});
	}
});
