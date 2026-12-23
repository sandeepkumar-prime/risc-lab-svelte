// RISC-62 AC4: the system page's rules give the old component's results for the same inputs. The `old` functions are
// the old lines (risc-lab cba2465, features/admin/system-settings.component.ts), with `this` made a parameter, and
// Angular's number pipe stood in for by en-US grouping. The Build line is as the person answered (RISC-Q136, item 2).
// The module is found by path, so a missing module or export fails test by test and not the type check.
import { describe, expect, it } from 'vitest';
import type { MockSettings } from '../../lib/core/reference';

type Draft = { minLatency: number | null; maxLatency: number | null; failureRate: number; persist: boolean };

interface RulesModule {
	PRESETS?: Record<'fast' | 'slow' | 'flaky', Partial<MockSettings>>;
	isInvalid?: (draft: Draft) => boolean;
	toSettings?: (draft: Draft) => MockSettings;
	appliedMessage?: (rate: number) => string;
	percentLabel?: (rate: number) => string;
	counts?: (state: Record<string, unknown[]>) => { label: string; value: string }[];
	BUILD?: string;
	RESET_PROMPT?: { title: string; message: string; confirmLabel: string; danger: boolean };
}

const RULES_PATH = '/src/routes/(app)/admin/system/system-settings.ts';
const modules = import.meta.glob('/src/routes/**/admin/system/system-settings.ts');

async function rule<K extends keyof RulesModule>(name: K): Promise<NonNullable<RulesModule[K]>> {
	const importer = modules[RULES_PATH];
	if (!importer) throw new Error(`${RULES_PATH} is missing (RISC-62 is not built yet)`);
	const value = ((await importer()) as RulesModule)[name];
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-62 is not built yet)`);
	return value as NonNullable<RulesModule[K]>;
}

const RATES = Array.from({ length: 11 }, (_, i) => i * 0.05).concat([0.25, 0.35, 0.45, 1]);

describe('RISC-62 AC4 the system page rules', () => {
	it('AC4 the presets are the old ones', async () => {
		expect(await rule('PRESETS')).toStrictEqual({
			fast: { minLatency: 0, maxLatency: 0, failureRate: 0 },
			slow: { minLatency: 1200, maxLatency: 2500, failureRate: 0 },
			flaky: { minLatency: 150, maxLatency: 550, failureRate: 0.25 }
		});
	});

	it('AC4 max latency below min latency is invalid, as Number() read the boxes', async () => {
		const isInvalid = await rule('isInvalid');
		const d = (minLatency: number | null, maxLatency: number | null): Draft => ({ minLatency, maxLatency, failureRate: 0, persist: true });
		const cases: [number | null, number | null][] = [[900, 100], [100, 900], [0, 0], [null, 0], [10, null], [null, null], [-5, -10]];
		for (const [a, b] of cases) expect(isInvalid(d(a, b)), `${a}, ${b}`).toBe(Number(b) < Number(a));
	});

	it('AC4 Apply stores each number through Number(), so an emptied box is 0', async () => {
		const toSettings = await rule('toSettings');
		expect(toSettings({ minLatency: null, maxLatency: null, failureRate: 0.25, persist: false })).toStrictEqual({ minLatency: 0, maxLatency: 0, failureRate: 0.25, persist: false });
		expect(toSettings({ minLatency: 10, maxLatency: 20, failureRate: 0, persist: true })).toStrictEqual({ minLatency: 10, maxLatency: 20, failureRate: 0, persist: true });
	});

	it('AC4 the applied message and the failure-rate label are the old ones for every step', async () => {
		const appliedMessage = await rule('appliedMessage');
		const percentLabel = await rule('percentLabel');
		for (const r of RATES) {
			expect(appliedMessage(r), String(r)).toBe(r ? `${Math.round(r * 100)}% of requests will fail.` : 'Settings applied.');
			expect(percentLabel(r), String(r)).toBe(new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(r * 100));
		}
		expect(percentLabel(0.15)).toBe('15');
		expect(percentLabel(1)).toBe('100');
	});

	it('AC4 the nine counts are the old labels in the old order, grouped as the number pipe groups', async () => {
		const counts = await rule('counts');
		const n = (k: number) => Array.from({ length: k });
		const state = { customers: n(140), transactions: n(2656), alerts: n(249), cases: n(55), sars: n(29), watchlist: n(180), screenings: n(25), audit: n(1203), users: n(8) };
		expect(counts(state)).toStrictEqual([
			{ label: 'Customers', value: '140' },
			{ label: 'Transactions', value: '2,656' },
			{ label: 'Alerts', value: '249' },
			{ label: 'Cases', value: '55' },
			{ label: 'SARs', value: '29' },
			{ label: 'Watchlist entries', value: '180' },
			{ label: 'Screenings', value: '25' },
			{ label: 'Audit entries', value: '1,203' },
			{ label: 'Users', value: '8' }
		]);
	});

	it('AC4 the Build line is as answered, and the Reset question is the old one', async () => {
		expect(await rule('BUILD')).toBe('SvelteKit 3 · Svelte 5');
		expect(await rule('RESET_PROMPT')).toStrictEqual({
			title: 'Reset all demo data?',
			message: 'This cannot be undone. The app will reload with freshly generated data.',
			confirmLabel: 'Reset and reload',
			danger: true
		});
	});
});
