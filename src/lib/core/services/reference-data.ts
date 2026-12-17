// Reference data from public, key-less APIs, ported from the reference's
// core/services/reference-data.service.ts (RISC-12). Each list falls back to bundled data so the app
// keeps working offline or behind a firewall.
//
// rxjs to promises: each list is requested on the first call (rxjs requested on first subscribe) and
// shared after (shareReplay(1)). Countries and FX race a 5 s timer and map inside the chain, so a wrong
// shape or a bad date falls back as catchError did. A timed-out request is not cancelled; its late
// answer is ignored. `users` has no fallback and is requested again after an error, as rxjs 7's
// shareReplay resubscribed after an error.
// No static import of '../http/api' or '../reference': reference.ts loads this file eagerly (RISC-13), and
// api.ts needs reference.ts evaluated first, so either import made a cycle; a test that mocks reference.ts
// (RISC-13's onboarding specs) then waited on itself for ever. Pages reach this service through reference.ts.
import { COUNTRIES } from '../mock/reference-data';
import type { Country, User } from '../models';

export interface FxRates {
	base: string;
	rates: Record<string, number>;
	updatedAt: string;
	source: 'live' | 'fallback';
}

interface RestCountry {
	cca2: string;
	name: { common: string };
	region: string;
}

interface FxResponse {
	result: string;
	rates: Record<string, number>;
	time_last_update_utc: string;
}

/** Makes one GET request and resolves with the parsed JSON body; rejects on any failure. */
export type GetJson = <T>(url: string) => Promise<T>;

export const COUNTRIES_URL = 'https://cdn.jsdelivr.net/npm/world-countries@5/countries.json';
export const FX_URL = 'https://open.er-api.com/v6/latest/USD';
export const USERS_URL = '/api/users';
const TIMEOUT_MS = 5000;

/** As in the reference, `updatedAt` is the time this module loaded. */
const FALLBACK_RATES: FxRates = {
	base: 'USD',
	rates: { USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.2, AED: 3.67, SGD: 1.35, CHF: 0.88, JPY: 149.5, AUD: 1.53, CAD: 1.36, HKD: 7.82 },
	updatedAt: new Date().toISOString(),
	source: 'fallback'
};

const byName = (a: Country, b: Country) => a.name.localeCompare(b.name);

function withTimeout<T>(request: Promise<T>): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error('Timeout has occurred')), TIMEOUT_MS);
		request.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(error: unknown) => {
				clearTimeout(timer);
				reject(error);
			}
		);
	});
}

export interface ReferenceData {
	countries(): Promise<Country[]>;
	fx(): Promise<FxRates>;
	users(): Promise<User[]>;
	countryName(code: string): string;
}

/** `get` is the app's request function; RISC-11 passes its `api` layer's get. */
export function createReferenceData(get: GetJson): ReferenceData {
	let countries: Promise<Country[]> | undefined;
	let fx: Promise<FxRates> | undefined;
	let users: Promise<User[]> | undefined;

	return {
		countries() {
			countries ??= withTimeout(get<RestCountry[]>(COUNTRIES_URL))
				.then((list) => list.map((c) => ({ code: c.cca2, name: c.name.common, region: c.region })).sort(byName))
				.catch(() => [...COUNTRIES].sort(byName));
			return countries;
		},
		fx() {
			fx ??= withTimeout(get<FxResponse>(FX_URL))
				.then((r): FxRates =>
					r.result === 'success'
						? { base: 'USD', rates: r.rates, updatedAt: new Date(r.time_last_update_utc).toISOString(), source: 'live' }
						: FALLBACK_RATES
				)
				.catch(() => FALLBACK_RATES);
			return fx;
		},
		users() {
			users ??= get<User[]>(USERS_URL).catch((error: unknown) => {
				users = undefined;
				throw error;
			});
			return users;
		},
		countryName(code: string): string {
			// The bundled list only, as the reference: a live-only country keeps its code.
			return COUNTRIES.find((c) => c.code === code)?.name ?? code;
		}
	};
}

/** Plain fetch, failing with the reference's HttpErrorResponse shape: `{ status, error: { message } }`. */
export const fetchJson: GetJson = async <T>(url: string): Promise<T> => {
	let response: Response;
	try {
		response = await fetch(url);
	} catch (cause) {
		throw { status: 0, error: { message: cause instanceof Error ? cause.message : String(cause) } };
	}
	if (!response.ok) throw { status: response.status, error: { message: response.statusText } };
	return (await response.json()) as T;
};

/**
 * The app's one reference-data service, over the app's `api.get` (RISC-16), as the reference's went through
 * HttpClient: `/api/users` reaches the mock back end, with the session's token, instead of the static host.
 */
export const referenceData = createReferenceData(<T>(url: string) =>
	import('../http/api').then(({ api }) => api.get<T>(url))
);
