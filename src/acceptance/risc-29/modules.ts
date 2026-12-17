// RISC-29 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-11's and RISC-24's
// tests do, so a missing module or export fails its tests one by one with a plain message instead of breaking
// the type check. The shapes below are the contract the design (docs/cards/RISC-29.md, Plan) sets.

export interface ApiModule {
	api: {
		get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		reset(): void;
	};
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

/** The old CustomerService's seven calls, each one request through RISC-11's `api`. */
export interface CustomerModule {
	customers: {
		list(query: Record<string, unknown>): Promise<unknown>;
		profile(id: string): Promise<unknown>;
		onboard(req: unknown): Promise<unknown>;
		completeReview(id: string): Promise<unknown>;
		overrideRisk(id: string, riskOverride: string, reason: string): Promise<unknown>;
		setAccountStatus(id: string, accountId: string, accountStatus: string): Promise<unknown>;
		transactions(query: Record<string, unknown>): Promise<unknown>;
	};
}

export type DateValue = string | number | Date | null | undefined;

export interface FormatModule {
	/** The old `date` pipe for the 11 patterns the old templates use; '' where the pipe showed nothing. */
	formatDate?: (value: DateValue, pattern: string) => string;
	/** RISC-28's 'MMM d, y, HH:mm' helper. */
	dateTime?: (value: string | number | Date) => string;
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const CUSTOMER_PATH = '/src/lib/core/services/customer.ts';
export const FORMAT_PATH = '/src/lib/format.ts';

/** RISC-8's port of the old seed (type-checked by its own tsconfig, so loaded by path here). */
export interface SeedModule {
	buildSeed(now?: number): unknown;
}
export const SEED_PATH = '/src/lib/core/mock/seed.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/lib/core/mock/seed.ts', '/src/lib/format.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-29 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a function the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (typeof value !== 'function') throw new Error(`${name} is not exported yet (RISC-29 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
