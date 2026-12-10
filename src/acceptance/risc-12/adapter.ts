// RISC-12 side-by-side: the one interface the scenarios talk to. An adapter wraps one
// implementation (old: the reference's Angular services; new: the Svelte port) behind it.
// Moved here from docs/cards/RISC-12-sbs/adapter.ts (Assess) unchanged but for formatting.

export type Outcome =
	| { kind: 'ok'; body: unknown }
	| { kind: 'error'; status: number; message?: string }
	| { kind: 'never' };

export interface ToastApi {
	show(kind: string, title: string, message?: string, timeoutMs?: number): void;
	success(title: string, message?: string): void;
	error(title: string, message?: string): void;
	info(title: string, message?: string): void;
	dismiss(id: number): void;
	list(): unknown[];
}

export interface ConfirmApi {
	/** Starts a question; onResult gets each result, onDone fires when the answer stream completes. */
	ask(options: Record<string, unknown>, onResult: (r: unknown) => void, onDone: () => void): void;
	/** Starts a question but subscribes only when the returned function is called. */
	askLate(options: Record<string, unknown>): (onResult: (r: unknown) => void) => void;
	resolve(confirmed: boolean, comment?: string): void;
	pending(): unknown;
}

export interface RefDataApi {
	countries(): Promise<unknown>;
	fx(): Promise<unknown>;
	users(): Promise<unknown>;
	countryName(code: string): string;
	calls(): Record<string, number>;
}

export interface Adapter {
	name: string;
	toast(): ToastApi;
	confirm(): ConfirmApi;
	refData(outcomes: Record<string, Outcome>): RefDataApi;
}

export const COUNTRIES_URL = 'https://cdn.jsdelivr.net/npm/world-countries@5/countries.json';
export const FX_URL = 'https://open.er-api.com/v6/latest/USD';
export const USERS_URL = '/api/users';
