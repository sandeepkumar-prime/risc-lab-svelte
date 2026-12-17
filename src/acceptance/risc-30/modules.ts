// RISC-30 acceptance tests: the profile route's modules, found by path (import.meta.glob) as RISC-29's tests do,
// so a missing module fails its tests one by one with a plain message instead of breaking the type check. The
// contract the design (docs/cards/RISC-30.md, Plan) sets: `+page.ts` exports `load({ params })`, the old
// resolver, which gives `{ profile }` or, when the profile cannot be loaded, shows the toast "Could not open
// customer" with the error's message and returns to /customers; `+page.svelte` takes `data: { profile }`.
import type { Component } from 'svelte';

export const PAGE_PATH = '/src/routes/(app)/customers/[id]/+page.svelte';
export const LOAD_PATH = '/src/routes/(app)/customers/[id]/+page.ts';
export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const CONFIRM_PATH = '/src/lib/core/services/confirm.svelte.ts';
export const TOAST_PATH = '/src/lib/core/services/toast.svelte.ts';

export interface ApiModule {
	api: {
		get<T = unknown>(url: string): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		reset(): void;
	};
	errorMessage(err: unknown): string;
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

export interface ConfirmModule {
	confirm: {
		pending: { options: Record<string, unknown> } | null;
		resolve(confirmed: boolean, comment?: string): void;
	};
}

export interface ToastModule {
	toast: { toasts: { kind: string; title: string; message?: string }[]; dismiss(id: number): void };
}

export interface PageModule {
	default: Component<{ data: { profile: unknown } }>;
}

export interface LoadModule {
	load?: (event: { params: { id: string }; url: URL; route: { id: string } }) => Promise<unknown> | unknown;
}

const modules = import.meta.glob(['/src/routes/\\(app\\)/customers/*/+page.{ts,svelte}', '/src/lib/core/http/api.ts', '/src/lib/core/services/*.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (RISC-30 is not built yet)`);
	return (await importer()) as T;
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const INVESTIGATOR = 'mei.lin@riskguard.demo';
export const OFFICER = 'sarah.whitfield@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
