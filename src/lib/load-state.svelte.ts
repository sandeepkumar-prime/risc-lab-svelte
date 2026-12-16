// The old withLoadState operator (risc-lab cba2465, src/app/shared/load-state.ts) over a promise: the new app
// has no rxjs, and its services return promises. `current` is { loading: true } first, then
// { loading: false, data } or { loading: false, error } with the app's message for that failure.
import { errorMessage } from './core/http/api';

export interface LoadState<T> {
	loading: boolean;
	data?: T;
	error?: string;
}

export function withLoadState<T>(promise: Promise<T>): { readonly current: LoadState<T> } {
	let current = $state<LoadState<T>>({ loading: true });
	promise.then(
		(data) => (current = { loading: false, data }),
		(err: unknown) => (current = { loading: false, error: errorMessage(err) })
	);
	return {
		get current() {
			return current;
		}
	};
}
