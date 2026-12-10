// RISC-19 AC2: the old app's 13 tests of these six pipes (risc-lab cba2465, src/app/shared/pipes/pipes.spec.ts),
// ported with the same inputs and expected results. As that spec's header asks: "keep the expected strings and
// swap `new XPipe().transform` for the function". The statusLabel and countryName tests go with slice 4.
import { describe, expect, it } from 'vitest';
import { fileSize, flag, initials, isPast, money, relativeTime } from './format';

describe('formatting functions', () => {
	describe('money', () => {
		it('AC2 formats whole dollars with grouping', () => expect(money(1234567.89)).toBe('$1,234,568'));
		it('AC2 supports other currencies', () => {
			expect(money(1500, 'EUR')).toBe('€1,500');
			expect(money(1500, 'GBP')).toBe('£1,500');
		});
		it('AC2 supports compact notation', () => {
			expect(money(255_200, 'USD', true)).toBe('$255.2K');
			expect(money(3_400_000, 'USD', true)).toBe('$3.4M');
		});
		it('AC2 renders a dash for missing values', () => {
			expect(money(null)).toBe('—');
			expect(money(undefined)).toBe('—');
			expect(money(NaN)).toBe('—');
		});
		it('AC2 formats zero and negatives', () => {
			expect(money(0)).toBe('$0');
			expect(money(-250)).toBe('-$250');
		});
	});

	describe('relativeTime', () => {
		const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
		it('AC2 says "just now" under a minute', () => expect(relativeTime(ago(10_000))).toBe('just now'));
		it('AC2 uses the largest whole unit', () => {
			expect(relativeTime(ago(5 * 60_000))).toBe('5m ago');
			expect(relativeTime(ago(3 * 3_600_000))).toBe('3h ago');
			expect(relativeTime(ago(2 * 86_400_000))).toBe('2d ago');
			expect(relativeTime(ago(65 * 86_400_000))).toBe('2mo ago');
			expect(relativeTime(ago(800 * 86_400_000))).toBe('2y ago');
		});
		it('AC2 handles future dates', () =>
			expect(relativeTime(new Date(Date.now() + 3 * 86_400_000 + 60_000).toISOString())).toBe('in 3d'));
		it('AC2 renders a dash for empty input', () => expect(relativeTime(null)).toBe('—'));
	});

	describe('initials', () => {
		it('AC2 takes the first and last initials', () => {
			expect(initials('Sarah Whitfield')).toBe('SW');
			expect(initials('Mary Ann de Souza')).toBe('MS');
			expect(initials('madonna')).toBe('M');
			expect(initials('')).toBe('?');
		});
	});

	describe('flag', () => {
		it('AC2 renders regional-indicator flag emoji', () => {
			expect(flag('in')).toBe('🇮🇳');
			expect(flag('GB')).toBe('🇬🇧');
			expect(flag('USA')).toBe('');
		});
	});

	describe('fileSize / isPast', () => {
		it('AC2 formats bytes using binary units', () => {
			expect(fileSize(0)).toBe('0 B');
			expect(fileSize(512)).toBe('512 B');
			expect(fileSize(1536)).toBe('1.5 KB');
			expect(fileSize(10 * 1024 * 1024)).toBe('10.0 MB');
		});
		it('AC2 detects past dates', () => {
			expect(isPast('2000-01-01T00:00:00Z')).toBe(true);
			expect(isPast(new Date(Date.now() + 60_000).toISOString())).toBe(false);
			expect(isPast(null)).toBe(false);
		});
	});
});
