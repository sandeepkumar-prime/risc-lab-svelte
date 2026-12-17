// RISC-29, after review: the old review-due rule (customer-list.component.ts, isReviewDue), next review less
// than 30 days away or past. Pins the 30-day window at its edge, so a change of the window fails here.
import { describe, expect, it } from 'vitest';
import { isReviewDue } from './customer-list';

const DAY = 86_400_000;
const NOW = Date.parse('2026-06-01T12:00:00.000Z');
const at = (ms: number) => ({ nextReviewAt: new Date(ms).toISOString() });

describe('isReviewDue, the old 30-day window', () => {
	it('is due when the next review is past', () => {
		expect(isReviewDue(at(NOW - 5 * DAY), NOW)).toBe(true);
	});

	it('is due when the next review is today or under 30 days away', () => {
		expect(isReviewDue(at(NOW), NOW)).toBe(true);
		expect(isReviewDue(at(NOW + 10 * DAY), NOW)).toBe(true);
		expect(isReviewDue(at(NOW + 30 * DAY - 1), NOW)).toBe(true);
	});

	it('is not due at exactly 30 days, nor beyond', () => {
		expect(isReviewDue(at(NOW + 30 * DAY), NOW)).toBe(false);
		expect(isReviewDue(at(NOW + 31 * DAY), NOW)).toBe(false);
		expect(isReviewDue(at(NOW + 60 * DAY), NOW)).toBe(false);
		expect(isReviewDue(at(NOW + 400 * DAY), NOW)).toBe(false);
	});

	it('reads the clock when no time is given', () => {
		const soon = { nextReviewAt: new Date(Date.now() + 10 * DAY).toISOString() };
		const later = { nextReviewAt: new Date(Date.now() + 60 * DAY).toISOString() };
		expect(isReviewDue(soon)).toBe(true);
		expect(isReviewDue(later)).toBe(false);
	});
});
