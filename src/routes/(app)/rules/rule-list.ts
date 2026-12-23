// The old rule library's logic (risc-lab cba2465, features/rules/rule-list.component.ts), RISC-60: the getters
// (lines 68-85) with the rules as a parameter, the template's tone and colour bindings (lines 16 and 37), the
// switch's toast and the disable question (lines 87-110). The page (+page.svelte) is the old markup over these.
import type { Rule } from '../../../lib/core/models';
import type { ConfirmOptions } from '../../../lib/core/services/confirm.svelte';

export const enabledCount = (rules: readonly Rule[]): number => rules.filter((r) => r.enabled).length;

export const totalAlerts = (rules: readonly Rule[]): number => rules.reduce((s, r) => s + r.alertsLast30, 0);

/** The mean false-positive rate of the rules with alerts, rounded; 0 when none has any. */
export function avgFp(rules: readonly Rule[]): number {
	const active = rules.filter((r) => r.alertsLast30);
	return active.length ? Math.round(active.reduce((s, r) => s + r.falsePositiveRate, 0) / active.length) : 0;
}

/** The average card's tone: red above 60, else green. */
export const avgFpTone = (avg: number): 'red' | 'green' => (avg > 60 ? 'red' : 'green');

/** The rule with alerts and the highest false-positive rate, the first in list order on a tie (a stable sort). */
export const noisiest = (rules: readonly Rule[]): Rule | undefined =>
	rules.filter((r) => r.alertsLast30).sort((a, b) => b.falsePositiveRate - a.falsePositiveRate)[0];

/** The false-positive bar's background: red above 70, amber above 45, else green. */
export const fpColour = (rate: number): string => (rate > 70 ? '#ef4444' : rate > 45 ? '#f59e0b' : '#10b981');

/** The success toast after the switch saved: title and message. */
export const toggleToast = (enabled: boolean, saved: Rule): [string, string] => [
	enabled ? 'Rule enabled' : 'Rule disabled',
	`${saved.code} saved as v${saved.version}`
];

/** The question asked before a rule is disabled. */
export const disablePrompt = (rule: Rule): ConfirmOptions => ({
	title: `Disable ${rule.code}?`,
	message: 'Transactions will no longer be monitored for this scenario. Regulators expect documented justification for coverage gaps.',
	confirmLabel: 'Disable rule',
	danger: true
});
