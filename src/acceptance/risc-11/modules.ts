// RISC-11 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-12's tests
// do, so a missing module fails its tests one by one with a plain message instead of breaking the
// type check. The shapes below are the contract the design (docs/cards/RISC-11.md, Plan and
// Test design) sets for each module.
// Local copies of the core types the tests need: importing src/lib/core here would put it under the
// root type check, whose settings differ from src/lib/core/tsconfig.json.
type Role = 'analyst' | 'investigator' | 'compliance_officer' | 'admin';
interface User {
	id: string;
	name: string;
	email: string;
	role: Role;
	active: boolean;
}
interface AuthSession {
	token: string;
	user: User;
	expiresAt: string;
}
interface MockSettings {
	minLatency: number;
	maxLatency: number;
	failureRate: number;
	persist: boolean;
}
interface DbState {
	users: User[];
}

/** The request layer's error: the old HttpErrorResponse's fields that callers read. */
export interface HttpErrorLike extends Error {
	status: number;
	statusText: string;
	url: string;
	error: { message?: string } | string | null;
}

export interface ApiModule {
	api: {
		get<T = unknown>(url: string): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
	/** The old errorMessage(), same three texts. */
	errorMessage(err: unknown): string;
	/** The in-browser database behind the mock back end (the admin page changes its settings). */
	mockDb: { settings: MockSettings; state: DbState; reset(): void };
}

export interface AuthModule {
	AuthService: new () => AuthServiceLike;
	auth: AuthServiceLike;
}

export interface AuthServiceLike {
	readonly token: string | null;
	readonly user: User | null;
	readonly isAuthenticated: boolean;
	hasRole(...roles: Role[]): boolean;
	login(email: string, password: string): Promise<AuthSession>;
	logout(redirect?: boolean): void;
	expire(returnUrl: string): void;
}

export interface LoadingModule {
	/** Requests in flight, counted by the request layer. */
	loading: { readonly active: number };
}

export interface GuardsModule {
	/** For a route group's +layout.ts load: lets the user in or throws a redirect to /dashboard. */
	requireRole(roles: Role[]): void;
	/** The old pending-changes guard: true when the page may be left. */
	canLeave(hasUnsavedChanges: () => boolean): Promise<boolean>;
}

export interface AppLayoutModule {
	ssr?: boolean;
	load(event: { url: URL }): unknown;
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const LOADING_PATH = '/src/lib/core/services/loading.svelte.ts';
export const GUARDS_PATH = '/src/lib/core/guards/guards.ts';
export const APP_LAYOUT_PATH = '/src/routes/(app)/+layout.ts';

const modules = import.meta.glob([
	'/src/lib/core/http/*.ts',
	'/src/lib/core/services/*.ts',
	'/src/lib/core/guards/*.ts',
	'/src/routes/**/+layout.ts'
]);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-11 port is not built yet)`);
	return (await importer()) as T;
}

export const DEMO_PASSWORD = 'demo123';
export const EMAILS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	inactive: 'tom.becker@riskguard.demo',
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
} as const;

export const SESSION_KEY = 'riskguard.session';
