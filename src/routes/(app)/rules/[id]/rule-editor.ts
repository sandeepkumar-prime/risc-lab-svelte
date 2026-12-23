// The old rule editor's rules (risc-lab cba2465, features/rules/rule-editor.component.{ts,html}), RISC-60: the
// threshold validators (ts line 129: required, min, max), changed(i) and proposedParams (lines 73-79), delta (lines
// 81-84), the range step (html line 28), the description's validators (line 29: required, maxLength(400)), the
// lookbacks (line 26) and the form's value for a loaded rule (lines 128-130). The page (+page.svelte) is the old
// template over these.
import type { RiskLevel, Rule, RuleParam } from '../../../../lib/core/models';

/** A threshold input's value: a number, null when the number input is empty, or the text a test hands in. */
export type ParamValue = number | null | string;

/** The form's value: severity, description and the thresholds in the rule's order. */
export interface RuleForm {
	severity: RiskLevel;
	description: string;
	params: ParamValue[];
}

export const SEVERITIES: readonly RiskLevel[] = ['low', 'medium', 'high', 'critical'];

export const LOOKBACKS: readonly number[] = [30, 60, 90, 180];
export const DEFAULT_LOOKBACK = 90;

const empty = (v: ParamValue): boolean => v === null || v === undefined || (typeof v === 'string' && v.length === 0);

/** True when the threshold is invalid, as Angular's required, min and max validators read it. */
export function paramError(p: RuleParam, value: ParamValue): boolean {
	if (empty(value)) return true;
	const n = parseFloat(String(value));
	return !isNaN(n) && (n < p.min || n > p.max);
}

/** The old changed(i): the input differs from the saved value. */
export const changed = (p: RuleParam, value: ParamValue): boolean => Number(value) !== p.value;

/** The old proposedParams: every parameter with its value from the input. */
export const proposed = (rule: Rule, values: readonly ParamValue[]): RuleParam[] =>
	rule.params.map((p, i) => ({ ...p, value: Number(values[i]) }));

export function delta(a: number, b: number): string {
	const d = b - a;
	return d === 0 ? '±0' : d > 0 ? `+${d}` : `${d}`;
}

/** The range input's step: 100 when the range spans more than 1000, else 1. */
export const rangeStep = (p: RuleParam): number => (p.max - p.min > 1000 ? 100 : 1);

/** True when the description fails required or maxLength(400). */
export const descriptionError = (d: string): boolean => d.length === 0 || d.length > 400;

/** True when any threshold is invalid (the old paramControls.invalid). */
export const paramsInvalid = (rule: Rule, values: readonly ParamValue[]): boolean => rule.params.some((p, i) => paramError(p, values[i] ?? null));

export const formFrom = (rule: Rule): RuleForm => ({
	severity: rule.severity,
	description: rule.description,
	params: rule.params.map((p) => p.value)
});
