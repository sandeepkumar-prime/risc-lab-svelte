// The old system page's logic (risc-lab cba2465, features/admin/system-settings.component.ts), kept apart from the
// page: the presets, the latency check, what Apply stores and says, the counts and the fixed texts. RISC-62 AC4
// compares each with the old lines. The Build line is as the person answered (RISC-Q136, item 2).
import type { MockDbState, MockSettings } from '../../../../lib/core/reference';

/** The form's values: a number box emptied by the user reads null, as Angular's number accessor gave. */
export type SettingsDraft = { minLatency: number | null; maxLatency: number | null; failureRate: number; persist: boolean };

export const PRESETS: Record<'fast' | 'slow' | 'flaky', Partial<MockSettings>> = {
	fast: { minLatency: 0, maxLatency: 0, failureRate: 0 },
	slow: { minLatency: 1200, maxLatency: 2500, failureRate: 0 },
	flaky: { minLatency: 150, maxLatency: 550, failureRate: 0.25 }
};

export const isInvalid = (draft: SettingsDraft) => Number(draft.maxLatency) < Number(draft.minLatency);

/** What Apply stores: each number through Number(), so an emptied box is 0. */
export function toSettings(draft: SettingsDraft): MockSettings {
	return {
		minLatency: Number(draft.minLatency),
		maxLatency: Number(draft.maxLatency),
		failureRate: Number(draft.failureRate),
		persist: draft.persist
	};
}

export const appliedMessage = (rate: number) => (rate ? `${Math.round(rate * 100)}% of requests will fail.` : 'Settings applied.');

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** The old `| number: '1.0-0'`: rounded, grouped, no decimals. */
export const percentLabel = (rate: number) => whole.format(rate * 100);
export const kbLabel = (kb: number) => whole.format(kb);

type Counted = 'customers' | 'transactions' | 'alerts' | 'cases' | 'sars' | 'watchlist' | 'screenings' | 'audit' | 'users';

const COUNTED: [string, Counted][] = [
	['Customers', 'customers'],
	['Transactions', 'transactions'],
	['Alerts', 'alerts'],
	['Cases', 'cases'],
	['SARs', 'sars'],
	['Watchlist entries', 'watchlist'],
	['Screenings', 'screenings'],
	['Audit entries', 'audit'],
	['Users', 'users']
];

/** The nine counts, as the old `| number` showed them. */
export function counts(state: Pick<MockDbState, Counted>): { label: string; value: string }[] {
	return COUNTED.map(([label, key]) => ({ label, value: state[key].length.toLocaleString('en-US') }));
}

export const BUILD = 'SvelteKit 3 · Svelte 5';

export const RESET_PROMPT = {
	title: 'Reset all demo data?',
	message: 'This cannot be undone. The app will reload with freshly generated data.',
	confirmLabel: 'Reset and reload',
	danger: true
};
