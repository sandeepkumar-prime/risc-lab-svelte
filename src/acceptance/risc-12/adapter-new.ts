// RISC-12 side-by-side, new side: the Svelte port behind the same adapter as the old services.
// The port's modules are found by path (import.meta.glob), so these tests load and fail one by one,
// with a plain message, while a module is missing, rather than breaking the type check.
// The shapes below are the contract the design (docs/cards/RISC-12.md, Plan) sets for each module.
import type { Adapter, Outcome } from './adapter';

export interface ToastModule {
	ToastService: new () => {
		toasts: unknown[];
		show(kind: string, title: string, message?: string, timeoutMs?: number): void;
		success(title: string, message?: string): void;
		error(title: string, message?: string): void;
		info(title: string, message?: string): void;
		dismiss(id: number): void;
	};
	toast: unknown;
}

export interface ConfirmModule {
	ConfirmService: new () => {
		pending: { options: Record<string, unknown> } | null;
		ask(options: Record<string, unknown>): Promise<unknown>;
		resolve(confirmed: boolean, comment?: string): void;
	};
	confirm: unknown;
}

export interface ReferenceDataModule {
	createReferenceData(get: (url: string) => Promise<unknown>): {
		countries(): Promise<unknown>;
		fx(): Promise<unknown>;
		users(): Promise<unknown>;
		countryName(code: string): string;
	};
	referenceData: unknown;
}

const modules = import.meta.glob('/src/lib/core/services/*.ts');

export const TOAST_PATH = '/src/lib/core/services/toast.svelte.ts';
export const CONFIRM_PATH = '/src/lib/core/services/confirm.svelte.ts';
export const REFERENCE_DATA_PATH = '/src/lib/core/services/reference-data.ts';

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`RISC-12: ${path} does not exist yet`);
	return (await importer()) as T;
}

/** A plain copy, as the old side's values were plain objects (a $state list may be a proxy). */
const plain = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export async function newAdapter(): Promise<Adapter> {
	const t = await load<ToastModule>(TOAST_PATH);
	const c = await load<ConfirmModule>(CONFIRM_PATH);
	const r = await load<ReferenceDataModule>(REFERENCE_DATA_PATH);
	return {
		name: 'new',
		toast() {
			const s = new t.ToastService();
			return {
				show: (k, title, m, ms) => (ms === undefined ? s.show(k, title, m) : s.show(k, title, m, ms)),
				success: (title, m) => s.success(title, m),
				error: (title, m) => s.error(title, m),
				info: (title, m) => s.info(title, m),
				dismiss: (id) => s.dismiss(id),
				list: () => plain(s.toasts)
			};
		},
		confirm() {
			const s = new c.ConfirmService();
			return {
				ask: (o, onResult, onDone) => {
					void s.ask(o).then((res) => {
						onResult(res);
						onDone();
					});
				},
				askLate: (o) => {
					const p = s.ask(o);
					return (onResult) => {
						void p.then(onResult);
					};
				},
				resolve: (confirmed, comment) => (comment === undefined ? s.resolve(confirmed) : s.resolve(confirmed, comment)),
				pending: () => (s.pending ? plain(s.pending.options) : null)
			};
		},
		refData(outcomes: Record<string, Outcome>) {
			const calls: Record<string, number> = {};
			const get = (url: string): Promise<unknown> => {
				calls[url] = (calls[url] ?? 0) + 1;
				const o = outcomes[url] ?? { kind: 'error', status: 404 };
				if (o.kind === 'ok') return Promise.resolve(JSON.parse(JSON.stringify(o.body)));
				if (o.kind === 'never') return new Promise(() => undefined);
				return Promise.reject({ status: o.status, error: { message: o.message ?? 'error' } });
			};
			const s = r.createReferenceData(get);
			return {
				countries: () => s.countries().then(plain),
				fx: () => s.fx().then(plain),
				users: () => s.users().then(plain),
				countryName: (code) => s.countryName(code),
				calls: () => ({ ...calls })
			};
		}
	};
}
