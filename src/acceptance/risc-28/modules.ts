// RISC-28 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-11's and RISC-24's
// tests do, so a missing module fails its tests one by one with a plain message instead of breaking the type
// check. The shapes below are the contract the design sets (docs/cards/RISC-28.md, Plan, Design).
import type { Component } from 'svelte';
import goldenJson from '../../../docs/cards/RISC-28-sbs/golden-ref.json';

export interface FormatModule {
	/** The old CountryNamePipe: '—' for empty input, the name for a known code, else the code unchanged. */
	countryName(code: string | null | undefined): string;
	/** The old date pipe with 'MMM d, y, HH:mm', en-US, in the browser's time zone. */
	dateTime(value: string): string;
}

export interface LoadState<T> {
	loading: boolean;
	data?: T;
	error?: string;
}

export interface LoadStateModule {
	/** The old withLoadState operator over a promise: `current` is { loading: true }, then the data or the error. */
	withLoadState<T>(promise: Promise<T>): { readonly current: LoadState<T> };
}

export interface ApiModule {
	errorMessage(err: unknown): string;
	HttpError: new (status: number, statusText: string, url: string, error: { message?: string } | string | null) => Error;
	mockDb: { settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean }; reset(): void };
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void; readonly user: { role: string } | null };
}

export const FORMAT_PATH = '/src/lib/format.ts';
export const LOAD_STATE_PATH = '/src/lib/load-state.svelte.ts';
export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const BADGE_PATH = '/src/lib/components/Badge.svelte';
export const TIMELINE_PATH = '/src/lib/components/Timeline.svelte';
export const NOTES_PATH = '/src/lib/components/Notes.svelte';
export const HAS_ROLE_PATH = '/src/lib/components/HasRole.svelte';

const modules = import.meta.glob([
	'/src/lib/format.ts',
	'/src/lib/load-state.svelte.ts',
	'/src/lib/core/http/api.ts',
	'/src/lib/core/services/auth.svelte.ts',
	'/src/lib/components/*.svelte'
]);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-28 port is not built yet)`);
	return (await importer()) as T;
}

/** A component's default export, or a plain failure when the file is not there yet. */
export async function component(path: string): Promise<Component<any>> {
	return (await load<{ default: Component<any> }>(path)).default;
}

/** Fails with a plain message when a function the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (typeof value !== 'function') throw new Error(`${name} is not exported yet (RISC-28 is not built yet)`);
	return value;
}

// The side-by-side record of the old components (docs/cards/RISC-28-sbs/characterise-ref.mjs, risc-lab cba2465).
export interface BadgeRecord {
	tone: string;
	classes: string[];
	dot: boolean;
	text: string;
}
export interface TimelineEventInput {
	id: string;
	at: string;
	type: string;
	actor: string;
	message: string;
}
export interface NoteInput {
	id: string;
	authorId: string;
	authorName: string;
	createdAt: string;
	text: string;
}
export interface Golden {
	timeZone: string;
	locale: string;
	toneKeys: string[];
	badge: Record<string, Record<string, BadgeRecord>>;
	badgeSets: Record<string, BadgeRecord & { inputs: Record<string, unknown> }>;
	dateTime: Record<string, string>;
	timeline: Record<string, { events: TimelineEventInput[]; drawn: { id: string; icon: string; message: string; meta: string }[] }>;
	notes: Record<string, { notes: NoteInput[]; emptyState: boolean; drawn: { id: string; avatarName: string; author: string; date: string; text: string }[] }>;
	notesDefaults: { busy: boolean; readonly: boolean; placeholder: string; draft: string };
}
export const golden = goldenJson as unknown as Golden;

/** The recorder's key for a value back to the value: JSON, and 'undefined' for undefined. */
export function valueOf(key: string): string | null | undefined {
	return key === 'undefined' ? undefined : (JSON.parse(key) as string | null);
}

export const DEMO_PASSWORD = 'demo123';
export const ANALYST = 'priya.sharma@riskguard.demo';
export const ADMIN = 'arjun.mehta@riskguard.demo';
export const SESSION_KEY = 'riskguard.session';
