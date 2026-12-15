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
