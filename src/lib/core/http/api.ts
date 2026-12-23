// The request layer, ported from the reference's four HTTP interceptors (RISC-11): core.module.ts
// chained them as auth -> loading -> error -> fake back end, and `request` below does the same
// steps in the same order around one call:
//   1. auth:     adds `Authorization: Bearer <token>` to `/api/` requests when signed in;
//   2. loading:  counts the request in flight until it ends, failed or not;
//   3. error:    on a failed `/api/` request, a 401 (not sign-in) ends the session, and a failed
//                write (not sign-in) toasts "Not permitted" (403) or "Action failed"; reads only throw;
//   4. back end: same-origin `/api/*` is answered by the in-browser mock API with its latency and
//                failure-injection settings; anything else goes to the network with `fetch`.
// Every later card calls `api.get/post/...` where the reference injected Angular's HttpClient.
import { ApiError, MockApi, MockDbService } from '../reference';
import { auth } from '../services/auth.svelte';
import { loading } from '../services/loading.svelte';
import { toast } from '../services/toast.svelte';

/** A failed request: the fields of Angular's HttpErrorResponse that callers read. */
export class HttpError extends Error {
	constructor(
		readonly status: number,
		readonly statusText: string,
		readonly url: string,
		/** The response body: `{ message }` from the mock back end, else whatever the server sent. */
		readonly error: { message?: string } | string | null
	) {
		super(`Http failure response for ${url}: ${status} ${statusText}`);
		this.name = 'HttpError';
	}
}

/** The reference's errorMessage(), with its three texts. */
export function errorMessage(err: unknown): string {
	if (err instanceof HttpError) {
		if (err.status === 0) return 'Network unavailable. Check your connection and try again.';
		const body = err.error;
		const message = body !== null && typeof body === 'object' ? body.message : undefined;
		return message ?? err.statusText ?? `Request failed (${err.status})`;
	}
	return err instanceof Error ? err.message : 'Something went wrong.';
}

/** The in-browser database behind the mock back end (the admin page changes its settings). */
export const mockDb = new MockDbService();
const mockApi = new MockApi(mockDb);

const OUTAGE_MESSAGE = 'Simulated outage (failure injection is enabled in Administration → System & mock API).';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Options a caller may add to a request (RISC-24): a signal that cancels it, as unsubscribing did. */
export interface RequestOptions {
	signal?: AbortSignal;
}

function request<T>(method: Method, url: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
	// 1. auth. Read now, as the reference's interceptor read the token when the request was made.
	const headers = new Headers();
	const token = auth.token;
	if (token && url.startsWith('/api/')) headers.set('Authorization', `Bearer ${token}`);

	// 2. loading.
	loading.start();
	return send<T>(method, url, headers, body, options.signal)
		.catch((err: unknown) => {
			// 3. error.
			if (err instanceof HttpError && url.startsWith('/api/')) {
				if (err.status === 401 && !url.startsWith('/api/auth/login')) {
					auth.expire(currentUrl());
				} else if (method !== 'GET' && !url.startsWith('/api/auth/login')) {
					// Reads surface errors inline in the page; writes get a toast so the user knows the action failed.
					toast.error(err.status === 403 ? 'Not permitted' : 'Action failed', errorMessage(err));
				}
			}
			throw err;
		})
		.finally(() => loading.stop());
}

/** The address the user is on, as the reference's router.url: path, query and fragment. */
function currentUrl(): string {
	return location.pathname + location.search + location.hash;
}

// 4. back end.
/** The error a cancelled request rejects with, as `fetch` does. Not an HttpError, so it is never toasted. */
function abortError(): DOMException {
	return new DOMException('The request was cancelled.', 'AbortError');
}

/** Waits `ms`, or rejects at once with an AbortError when `signal` aborts (the timer is cleared). */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			signal?.removeEventListener('abort', onAbort);
			resolve();
		}, ms);
		function onAbort(): void {
			clearTimeout(timer);
			reject(abortError());
		}
		signal?.addEventListener('abort', onAbort, { once: true });
	});
}

async function send<T>(method: Method, url: string, headers: Headers, body: unknown, signal?: AbortSignal): Promise<T> {
	if (signal?.aborted) throw abortError();
	const target = new URL(url, location.origin);
	if (target.origin === location.origin && target.pathname.startsWith('/api/')) {
		return mock<T>(method, url, target, headers, body, signal);
	}
	return network<T>(method, url, headers, body, signal);
}

async function mock<T>(method: Method, url: string, target: URL, headers: Headers, body: unknown, signal?: AbortSignal): Promise<T> {
	const { minLatency, maxLatency, failureRate } = mockDb.settings;
	const latency = minLatency + Math.random() * Math.max(0, maxLatency - minLatency);
	const token = headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? null;
	// No timer at zero latency (the e2e and unit tests' setting), so such answers settle at once.
	if (latency > 0) await wait(latency, signal);

	if (failureRate > 0 && Math.random() < failureRate && !target.pathname.startsWith('/api/auth')) {
		throw new HttpError(503, 'Service Unavailable', url, { message: OUTAGE_MESSAGE });
	}
	try {
		// Deep-copy through JSON so pages can never change the "server" state by reference.
		const sent = body ? JSON.parse(JSON.stringify(body)) : null;
		const { body: result } = mockApi.handle(method, target.pathname, target.searchParams, sent, token);
		return (result === null ? null : JSON.parse(JSON.stringify(result))) as T;
	} catch (e) {
		const status = e instanceof ApiError ? e.status : 500;
		const message = e instanceof Error ? e.message : 'Unexpected mock server error';
		if (!(e instanceof ApiError)) console.error('[mock-api]', e);
		throw new HttpError(status, message, url, { message });
	}
}

async function network<T>(method: Method, url: string, headers: Headers, body: unknown, signal?: AbortSignal): Promise<T> {
	const init: RequestInit = { method, headers };
	if (signal) init.signal = signal;
	if (body !== undefined && body !== null) {
		headers.set('Content-Type', 'application/json');
		init.body = JSON.stringify(body);
	}
	let response: Response;
	try {
		response = await fetch(url, init);
	} catch {
		if (signal?.aborted) throw abortError();
		// Offline, refused or blocked: Angular reported these as status 0.
		throw new HttpError(0, 'Unknown Error', url, null);
	}
	const parsed = await readBody(response);
	if (!response.ok) throw new HttpError(response.status, response.statusText, url, parsed as HttpError['error']);
	return parsed as T;
}

async function readBody(response: Response): Promise<unknown> {
	const text = await response.text().catch(() => '');
	if (!text) return null;
	if (!/json/i.test(response.headers.get('content-type') ?? '')) return text;
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}

export const api = {
	get: <T = unknown>(url: string, options?: RequestOptions) => request<T>('GET', url, undefined, options),
	post: <T = unknown>(url: string, body?: unknown, options?: RequestOptions) => request<T>('POST', url, body ?? null, options),
	put: <T = unknown>(url: string, body?: unknown) => request<T>('PUT', url, body ?? null),
	patch: <T = unknown>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? null),
	delete: <T = unknown>(url: string) => request<T>('DELETE', url)
};
