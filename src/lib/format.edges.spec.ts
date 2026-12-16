// RISC-19 AC1, an edge Verify found no test for: the old isPast pipe (risc-lab cba2465,
// src/app/shared/pipes/pipes.ts) compares with a strict `<`, so a date exactly equal to now is not past.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPast } from './format';

afterEach(() => {
	vi.useRealTimers();
});

describe('isPast at the edge', () => {
	it('AC1 a date exactly equal to now is not past; one millisecond earlier is', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-10T09:00:00.000Z'));
		expect(isPast('2026-12-10T09:00:00.000Z')).toBe(false);
		expect(isPast('2026-12-10T08:59:59.999Z')).toBe(true);
		expect(isPast('2026-12-10T09:00:00.001Z')).toBe(false);
	});
});
