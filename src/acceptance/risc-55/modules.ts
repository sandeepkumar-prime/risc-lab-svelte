// RISC-55 acceptance tests: the dashboard route's modules, found by path (import.meta.glob) as earlier cards' tests
// do, so a missing module fails its tests one by one with a plain message instead of breaking the type check. The
// contract the design (docs/cards/RISC-55.md, Plan) sets: `dashboard.ts` exports `greeting(hour, name)`, the old
// buildGreeting over an hour and `auth.user?.name`; `+page.svelte` takes no props and loads through
// `dashboard.summary(signal)`, which calls `api.get('/api/dashboard/summary', { signal })`.
import type { Component } from 'svelte';

export const PAGE_PATH = '/src/routes/(app)/dashboard/+page.svelte';
export const RULES_PATH = '/src/routes/(app)/dashboard/dashboard.ts';
export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const FORMAT_PATH = '/src/lib/format.ts';

export interface RulesModule {
	greeting?: (hour: number, name: string | undefined) => string;
}

export interface ApiModule {
	api: { get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T> };
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		reset(): void;
	};
	errorMessage(err: unknown): string;
}

export interface AuthModule {
	auth: { user: { name: string; role: string } | null; login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

export interface FormatModule {
	relativeTime(value: string | number | Date | null | undefined): string;
	isPast(value: string | null | undefined): boolean;
	statusLabel(value: string): string;
}

export interface Datum { label: string; value: number }
export interface SlaAlert { id: string; priority: string; customerName: string; ruleName: string; dueAt: string }
export interface Activity { actor: string; details: string; action: string; entityId: string; at: string }
export interface Summary {
	openAlerts: number;
	newAlertsToday: number;
	openCases: number;
	overdueCases: number;
	highRiskCustomers: number;
	sarsFiledYtd: number;
	falsePositiveRate: number;
	avgHandlingHours: number;
	alertTrend: Datum[];
	alertsByScenario: Datum[];
	casesByStatus: Datum[];
	riskDistribution: Datum[];
	topRules: { id: string; code: string; name: string; alerts: number; fpRate: number }[];
	slaBreaches: SlaAlert[];
	recentActivity: Activity[];
}

export const SUMMARY_PATH = '/api/dashboard/summary';

/** True when a request address is the dashboard summary. */
export const isSummary = (url: unknown) => new URL(String(url), location.origin).pathname === SUMMARY_PATH;

/** A link's address as path and decoded query pairs, so `,` and `%2C` read the same. */
export function parts(href: string | null | undefined): { path: string; query: [string, string][] } {
	const u = new URL(String(href), location.origin);
	return { path: u.pathname, query: [...u.searchParams.entries()] };
}

/** Text with runs of white space made one space. */
export const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** The page's card section whose h2 is `title`. */
export function panel(title: string): HTMLElement {
	const h = [...document.querySelectorAll('section.card h2')].find((e) => norm(e.textContent) === title);
	if (!h) throw new Error(`no panel "${title}"`);
	return h.closest('section') as HTMLElement;
}

export interface PageModule {
	default: Component<Record<string, never>>;
}

const modules = import.meta.glob(['/src/routes/\\(app\\)/dashboard/*.{ts,svelte}', '/src/lib/core/http/api.ts', '/src/lib/core/services/*.ts', '/src/lib/format.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (RISC-55 is not built yet)`);
	return (await importer()) as T;
}

/** The old DashboardComponent.buildGreeting (risc-lab cba2465), over a given hour and user name. */
export function oldGreeting(hour: number, name: string | undefined): string {
	const first = name?.split(' ')[0] ?? '';
	return `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${first}`;
}

export const DEMO_PASSWORD = 'demo123';
export const SESSION_KEY = 'riskguard.session';
export const USERS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	compliance_officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
} as const;
