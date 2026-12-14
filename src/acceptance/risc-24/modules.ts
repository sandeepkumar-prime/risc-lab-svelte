// RISC-24 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-11's tests
// do, so a missing module fails its tests one by one with a plain message instead of breaking the
// type check. The shapes below are the contract the design (docs/cards/RISC-24.md, Plan) sets.

/** RISC-11's request layer, with the optional cancel signal this card adds (AC4). */
export interface ApiModule {
	api: {
		get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
	};
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		state: { notifications: { id: string; read: boolean }[] };
		reset(): void;
	};
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

export interface LoadingIndicator {
	/** True while the progress bar shows: the old `loading$`, debounced 120 ms. */
	readonly visible: boolean;
}

export interface LoadingModule {
	/** RISC-11's count of requests in flight. */
	loading: { readonly active: number; start(): void; stop(): void };
	/** This card: one reader of the count with the old bar's 120 ms rule. Call inside a component or `$effect.root`. */
	createLoadingIndicator(): LoadingIndicator;
}

export interface DashboardModule {
	dashboard: {
		summary(): Promise<unknown>;
		search(q: string, signal?: AbortSignal): Promise<unknown>;
		notifications(): Promise<unknown>;
		markAllRead(): Promise<unknown>;
	};
}

export interface HttpParamsModule {
	/** The old `toParams`, as a query string: '' or '?k=v&...'. */
	toQuery(query: Record<string, unknown>): string;
}

export interface ToastModule {
	toast: { toasts: unknown[] };
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const LOADING_PATH = '/src/lib/core/services/loading.svelte.ts';
export const DASHBOARD_PATH = '/src/lib/core/services/dashboard.ts';
export const HTTP_PARAMS_PATH = '/src/lib/core/services/http-params.ts';
export const TOAST_PATH = '/src/lib/core/services/toast.svelte.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-24 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a function the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (typeof value !== 'function') throw new Error(`${name} is not exported yet (RISC-24 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
