// RISC-28 AC6: the load-state helper reports loading first, then the data, or on failure the app's error message
// for that failure. The old withLoadState (risc-lab cba2465, shared/load-state.ts) gave { loading: true }, then
// { loading: false, data } or { loading: false, error: errorMessage(err) }; the new one wraps a promise, as the new
// app's services return promises, and its `current` is reactive.
import { beforeAll, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { API_PATH, LOAD_STATE_PATH, load, need, type ApiModule, type LoadState, type LoadStateModule } from './modules';

let withLoadState: LoadStateModule['withLoadState'];
let api: ApiModule;

beforeAll(async () => {
	withLoadState = need((await load<Partial<LoadStateModule>>(LOAD_STATE_PATH)).withLoadState, 'withLoadState');
	api = await load<ApiModule>(API_PATH);
});

/** A promise and its settle functions, so the test decides when it ends. */
function deferred<T>() {
	let resolve!: (v: T) => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('AC6 withLoadState', () => {
	it('AC6 loading first, then the data', async () => {
		const d = deferred<{ id: string }[]>();
		const state = withLoadState(d.promise);
		expect(state.current).toStrictEqual({ loading: true });
		await settle();
		expect(state.current).toStrictEqual({ loading: true });
		d.resolve([{ id: 'A1' }]);
		await settle();
		expect(state.current).toStrictEqual({ loading: false, data: [{ id: 'A1' }] });
	});

	it('AC6 data that is empty or falsy is still data', async () => {
		for (const value of [[], 0, '', null]) {
			const state = withLoadState(Promise.resolve(value));
			await settle();
			expect(state.current).toStrictEqual({ loading: false, data: value });
		}
	});

	it("AC6 on failure, the app's error message for that failure", async () => {
		const failures: unknown[] = [
			new api.HttpError(500, 'Internal Server Error', '/api/alerts', { message: 'Database unavailable' }),
			new api.HttpError(404, 'Not Found', '/api/cases/X', null),
			new api.HttpError(0, 'Unknown Error', '/api/alerts', null),
			new Error('Request timed out'),
			'a thrown string'
		];
		const expected = [
			'Database unavailable',
			'Not Found',
			'Network unavailable. Check your connection and try again.',
			'Request timed out',
			'Something went wrong.'
		];
		const got: LoadState<unknown>[] = [];
		for (const err of failures) {
			const d = deferred<unknown>();
			const state = withLoadState(d.promise);
			expect(state.current).toStrictEqual({ loading: true });
			d.reject(err);
			await settle();
			got.push(state.current);
		}
		expect(got).toStrictEqual(expected.map((error) => ({ loading: false, error })));
		expect(got.map((s) => s.error)).toEqual(failures.map((e) => api.errorMessage(e)));
	});

	it('AC6 a page reading `current` sees each change', async () => {
		const d = deferred<string>();
		const state = withLoadState(d.promise);
		const seen: LoadState<string>[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen.push({ ...state.current });
			});
		});
		flushSync();
		d.resolve('done');
		await settle();
		flushSync();
		stop();
		expect(seen).toStrictEqual([{ loading: true }, { loading: false, data: 'done' }]);
	});
});
