// The old app's formatting pipes (risc-lab cba2465, src/app/shared/pipes/pipes.ts) as plain functions.
// Each body is the old transform, unchanged; RISC-19 AC1 compares them with the old pipes on 241 recorded inputs.
import { ALERT_STATUS_LABEL, CASE_STATUS_LABEL, COUNTRIES, ROLE_LABEL, SAR_STATUS_LABEL, SCENARIO_LABEL } from './core/reference';

/** "5m ago", "in 3d", "just now"; a dash for no value. */
export function relativeTime(value: string | number | Date | null | undefined): string {
	if (!value) return '—';
	const diff = Date.now() - new Date(value).getTime();
	const future = diff < 0;
	const abs = Math.abs(diff);
	const units: [number, string][] = [
		[365 * 86_400_000, 'y'],
		[30 * 86_400_000, 'mo'],
		[86_400_000, 'd'],
		[3_600_000, 'h'],
		[60_000, 'm']
	];
	for (const [ms, label] of units) {
		if (abs >= ms) {
			const n = Math.floor(abs / ms);
			return future ? `in ${n}${label}` : `${n}${label} ago`;
		}
	}
	return 'just now';
}

/** The old `number` pipe (digitsInfo 1.0-3, en-US): the alert's rule parameters (RISC-47) and the rule editor (RISC-60). */
export const ruleNumber = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 3 });

/** A currency amount in en-US form, whole units (one decimal when compact); a dash for no value. */
export function money(value: number | null | undefined, currency = 'USD', compact = false): string {
	if (value === null || value === undefined || isNaN(value)) return '—';
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency,
		notation: compact ? 'compact' : 'standard',
		maximumFractionDigits: compact ? 1 : 0
	}).format(value);
}

/** The first and last initials of a name; "?" for none. */
export function initials(value: string | null | undefined): string {
	if (!value) return '?';
	const parts = value.split(/\s+/).filter(Boolean);
	return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase();
}

/** Bytes in binary units: "512 B", "1.5 KB". */
export function fileSize(bytes: number | null | undefined): string {
	if (!bytes) return '0 B';
	const units = ['B', 'KB', 'MB', 'GB'];
	const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
	return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

/** The flag emoji of a two-letter country code; empty otherwise. */
export function flag(code: string | null | undefined): string {
	if (!code || code.length !== 2) return '';
	return String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** True when the ISO date is in the past. */
export function isPast(value: string | null | undefined): boolean {
	return !!value && Date.parse(value) < Date.now();
}

/** The old CountryNamePipe: the country's name for a known code, the code unchanged otherwise; a dash for no value. */
export function countryName(code: string | null | undefined): string {
	if (!code) return '—';
	return COUNTRIES.find((c) => c.code === code)?.name ?? code;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad2 = (n: number) => String(n).padStart(2, '0');

/** The old date pipe with 'MMM d, y, HH:mm' (en-US, the browser's time zone): "Dec 14, 2026, 09:05". */
export function dateTime(value: string | number | Date): string {
	const d = new Date(value);
	return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** A status or code as a label: the kind's table first, then SAR/KYC/... upper-cased, else "pending_review" as "Pending review"; a dash for no value. */
export function statusLabel(
	value: string | null | undefined,
	kind: 'alert' | 'case' | 'sar' | 'role' | 'scenario' | 'plain' = 'plain'
): string {
	if (!value) return '—';
	const maps: Record<string, Record<string, string>> = {
		alert: ALERT_STATUS_LABEL,
		case: CASE_STATUS_LABEL,
		sar: SAR_STATUS_LABEL,
		role: ROLE_LABEL,
		scenario: SCENARIO_LABEL
	};
	const label = maps[kind]?.[value];
	if (label) return label;
	if (/^(sar|kyc|pep|edd|ach|ubo)$/i.test(value)) return value.toUpperCase();
	const text = value.replace(/_/g, ' ');
	return text.charAt(0).toUpperCase() + text.slice(1);
}

// The old `date` pipe (Angular 15.2.10 DatePipe and formatDate, en-US, the browser's time zone: the old app sets
// no LOCALE_ID or DATE_PIPE_DEFAULT_OPTIONS), for the patterns the old templates use. RISC-29 AC4 compares it with
// Angular's own formatDate over every seeded date in two time zones.
const DATE_PIPE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_PIPE_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DATE_PIPE_NAMED: Record<string, string> = { medium: 'MMM d, y, h:mm:ss a' };
// Angular's own patterns: a calendar date (read as local midnight) and its ISO 8601 form.
const DATE_ONLY = /^(\d{4}(-\d{1,2}(-\d{1,2})?)?)$/;
const ISO8601 = /^(\d{4,})-?(\d\d)-?(\d\d)(?:T(\d\d)(?::?(\d\d)(?::?(\d\d)(?:\.(\d+))?)?)?(Z|([+-])(\d\d):?(\d\d))?)?$/;

/**
 * Angular's toDate: the value as a Date, read the way the old pipe read it. Like Angular, only the last step
 * (a text no rule reads) throws; a number, a number text or an ISO text out of a Date's range gives an invalid
 * Date, which the old pipe printed as "undefined NaN, NaN" rather than refusing.
 */
function oldToDate(value: string | number | Date): Date {
	if (value instanceof Date && !isNaN(value.valueOf())) return new Date(value.valueOf());
	if (typeof value === 'number') return new Date(value);
	if (typeof value === 'string') {
		const parsed = oldTextToDate(value.trim());
		if (parsed) return parsed;
	}
	const date = new Date(value);
	if (isNaN(date.valueOf())) throw new Error(`Unable to convert "${String(value)}" into a date`);
	return date;
}

/** Angular's createDate: local midnight of the calendar date, years 0 to 99 kept as they are (not 19xx). */
function oldCreateDate(year: number, month: number, day: number): Date {
	const date = new Date(0);
	date.setFullYear(year, month, day);
	date.setHours(0, 0, 0);
	return date;
}

function oldTextToDate(text: string): Date | undefined {
	if (DATE_ONLY.test(text)) {
		const [y, m = 1, d = 1] = text.split('-').map(Number);
		return oldCreateDate(y, m - 1, d);
	}
	const number = parseFloat(text);
	if (!isNaN(Number(text) - number)) return new Date(number);
	const match = text.match(ISO8601);
	if (match) {
		const date = new Date(0);
		const utc = !!match[8];
		const tzHour = match[9] ? Number(match[9] + match[10]) : 0;
		const tzMin = match[9] ? Number(match[9] + match[11]) : 0;
		const y = Number(match[1]);
		const mo = Number(match[2]) - 1;
		const d = Number(match[3]);
		const h = Number(match[4] || 0) - tzHour;
		const mi = Number(match[5] || 0) - tzMin;
		const s = Number(match[6] || 0);
		const ms = Math.floor(parseFloat('0.' + (match[7] || 0)) * 1000);
		if (utc) {
			date.setUTCFullYear(y, mo, d);
			date.setUTCHours(h, mi, s, ms);
		} else {
			date.setFullYear(y, mo, d);
			date.setHours(h, mi, s, ms);
		}
		return date;
	}
	return undefined;
}

/**
 * The old `date` pipe: `formatDate(v, 'MMM d, y')`; '' where the pipe showed nothing (null, undefined, '', NaN).
 * As Angular's formatters: a year of 0 or less prints as its era year (0 as 1, -1 as 2), and an invalid Date
 * (from a number out of range or not finite) prints "undefined" for names and "NaN" for numbers.
 */
export function formatDate(value: string | number | Date | null | undefined, pattern: string): string {
	if (value == null || value === '' || value !== value) return '';
	const d = oldToDate(value);
	const format = DATE_PIPE_NAMED[pattern] ?? pattern;
	const pad = (n: number) => String(n).padStart(2, '0');
	return format.replace(/EEEE|MMM|HH|mm|ss|[dyha]/g, (token) => {
		switch (token) {
			case 'EEEE':
				return String(DATE_PIPE_DAYS[d.getDay()]);
			case 'MMM':
				return String(DATE_PIPE_MONTHS[d.getMonth()]);
			case 'HH':
				return pad(d.getHours());
			case 'mm':
				return pad(d.getMinutes());
			case 'ss':
				return pad(d.getSeconds());
			case 'd':
				return String(d.getDate());
			case 'y': {
				const year = d.getFullYear();
				return String(year <= 0 ? 1 - year : year);
			}
			case 'h': {
				const hours = d.getHours();
				return String(hours > 12 ? hours - 12 : hours === 0 ? 12 : hours);
			}
			default:
				return d.getHours() < 12 ? 'AM' : 'PM';
		}
	});
}
