// RISC-60 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-52's and RISC-56's tests do,
// so a missing module or export fails its tests one by one with a plain message instead of breaking the type check.
// The shapes below are the contract the design sets (docs/cards/RISC-60.md, Plan: Design and the fresh reader's
// findings; Test design).
import type { BacktestResult, RiskLevel, Rule, RuleParam } from '../../lib/core/models';

/** src/routes/(app)/rules/rule-list.ts: the old RuleListComponent's getters (rule-list.component.ts lines 68-85). */
export interface RuleListModule {
	enabledCount?: (rules: readonly Rule[]) => number;
	totalAlerts?: (rules: readonly Rule[]) => number;
	avgFp?: (rules: readonly Rule[]) => number;
	/** The average card's tone, from the average: 'red' above 60, else 'green'. */
	avgFpTone?: (avg: number) => string;
	noisiest?: (rules: readonly Rule[]) => Rule | undefined;
	/** The false-positive bar's background, from the rate. */
	fpColour?: (rate: number) => string;
}

/** src/routes/(app)/rules/[id]/rule-editor.ts: the old RuleEditorComponent's rules (rule-editor.component.ts). */
export interface RuleEditorModule {
	/** True when the threshold control is invalid: required, min, max (Angular's validators, line 129). */
	paramError?: (p: RuleParam, value: number | null | string) => boolean;
	/** The old changed(i): Number(value) !== p.value. */
	changed?: (p: RuleParam, value: number | null | string) => boolean;
	/** The old proposedParams: each param with value Number(values[i]). */
	proposed?: (rule: Rule, values: readonly (number | null | string)[]) => RuleParam[];
	delta?: (a: number, b: number) => string;
	/** The range input's step: 100 when max - min > 1000, else 1. */
	rangeStep?: (p: RuleParam) => number;
	/** True when the description fails required or maxLength(400). */
	descriptionError?: (d: string) => boolean;
	LOOKBACKS?: readonly number[];
	/** The form's value for a loaded rule: severity, description and the param values. */
	formFrom?: (rule: Rule) => { severity: RiskLevel; description: string } & Record<string, unknown>;
}

/** src/lib/core/services/rules.ts: the old RuleService (compliance.service.ts lines 90-108). */
export interface RulesServiceModule {
	rules?: {
		list?: () => Promise<Rule[]>;
		get?: (id: string) => Promise<Rule>;
		save?: (id: string, patch: Partial<Pick<Rule, 'enabled' | 'severity' | 'description' | 'params'>>) => Promise<Rule>;
		backtest?: (id: string, params: RuleParam[], days: number) => Promise<BacktestResult>;
	};
}

export const RULE_LIST_PATH = '/src/routes/(app)/rules/rule-list.ts';
export const RULE_EDITOR_PATH = '/src/routes/(app)/rules/[id]/rule-editor.ts';
export const RULES_SERVICE_PATH = '/src/lib/core/services/rules.ts';

const modules = import.meta.glob(['/src/lib/core/services/rules.ts', '/src/routes/**/rules/rule-list.ts', '/src/routes/**/rules/*/rule-editor.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-60 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-60 is not built yet)`);
	return value;
}

const param = (key: string, label: string, value: number, unit: string, min: number, max: number): RuleParam => ({ key, label, value, unit, min, max });

/** A rule as the seed has it (R001, TM-CASH-01), with any field replaced. */
export function rule(over: Partial<Rule> = {}): Rule {
	return {
		id: 'R001',
		code: 'TM-CASH-01',
		name: 'Large cash transaction',
		description: 'Single cash deposit or withdrawal at or above the CTR reporting threshold.',
		category: 'large_cash',
		enabled: true,
		severity: 'medium',
		params: [param('threshold', 'Cash threshold', 10000, 'USD', 1000, 100000)],
		alertsLast30: 12,
		falsePositiveRate: 50,
		version: 1,
		updatedAt: '2026-11-01T00:00:00.000Z',
		updatedBy: 'Sarah Whitfield',
		...over
	};
}

/** R002's four parameters, R009's 0-1000 minimum amount and R008's zero value: the seed's edge cases. */
export const PARAMS = {
	cash: param('threshold', 'Cash threshold', 10000, 'USD', 1000, 100000),
	reporting: param('threshold', 'Reporting threshold', 10000, 'USD', 1000, 50000),
	band: param('bandPct', 'Band below threshold', 20, '%', 5, 50),
	minCount: param('minCount', 'Minimum deposits', 3, 'txns', 2, 10),
	window: param('windowDays', 'Window', 7, 'days', 1, 30),
	cardMin: param('minAmount', 'Minimum amount', 0, 'USD', 0, 1000),
	geoMin: param('minAmount', 'Minimum amount', 0, 'USD', 0, 10000),
	inbound: param('minAmount', 'Minimum inbound', 25000, 'USD', 1000, 500000),
	span1001: param('x', 'Span 1001', 5, 'u', 0, 1001)
};
