// RISC-12 side-by-side scenarios, shared by the old side (Node, docs/cards/RISC-12-sbs/driver.ts)
// and the new side (Vitest, the AC1 to AC3 specs beside this file). Ported from the Assess driver:
// the same inputs, ids and order, with three changes that leave the old side's record byte-identical
// (proof in docs/cards/RISC-12.md, Test design):
//  - a section filter, so each criterion's spec runs only its own part;
//  - `flush()` (a few microtasks) before each confirm record, because a promise settles asynchronously;
//  - `settle(p)` around each reference-data await, so the new side can drive fake timers through 5 s.
import type { Adapter, Outcome } from './adapter';
import { COUNTRIES_URL, FX_URL, USERS_URL } from './adapter';

export type Rec = { id: string; input: unknown; output: unknown };
export type Section = 'toast' | 'confirm' | 'ref';

export interface RunOptions {
	sections: Section[];
	countriesFixture: unknown;
	fxFixture: unknown;
	/** Waits for a reference-data promise. Old side: the promise itself, on real timers. */
	settle: <T>(p: Promise<T>) => Promise<T>;
}

export async function flush(): Promise<void> {
	for (let i = 0; i < 10; i++) await Promise.resolve();
}

export async function runScenarios(adapter: Adapter, opts: RunOptions): Promise<Rec[]> {
	const { countriesFixture, fxFixture, settle } = opts;
	const recs: Rec[] = [];
	const rec = (id: string, input: unknown, output: unknown) => recs.push({ id, input, output });

	// ---- fake timers (toast only) ----
	type Timer = { delay: number; fn: () => void; seq: number };
	let timers: Timer[] = [];
	const realSetTimeout = globalThis.setTimeout;
	function fakeTimers() {
		timers = [];
		let seq = 0;
		(globalThis as { setTimeout: unknown }).setTimeout = (fn: () => void, delay?: number) => {
			timers.push({ delay: delay ?? 0, fn, seq: seq++ });
			return 0;
		};
	}
	function realTimers() {
		(globalThis as { setTimeout: unknown }).setTimeout = realSetTimeout;
	}
	function fireAll(after: () => unknown): unknown[] {
		const order = [...timers].sort((a, b) => a.delay - b.delay || a.seq - b.seq);
		return order.map((t) => {
			t.fn();
			return { delay: t.delay, after: after() };
		});
	}
	const ids = (list: unknown[]) => (list as { id: number }[]).map((x) => x.id);

	// ---- toast ----
	if (opts.sections.includes('toast')) {
		const KINDS = ['success', 'error', 'info', 'warning'];
		const TITLES = ['Saved', 'Action failed', '', 'Case CS-02051 escalated', 'Ünïcode ✓'];
		const MESSAGES: (string | undefined)[] = [undefined, '', 'Not permitted', 'Line one\nline two'];
		const TIMEOUTS: (number | undefined)[] = [undefined, 0, 1000, 7000];

		for (const kind of KINDS)
			for (const title of TITLES)
				for (const message of MESSAGES)
					for (const timeoutMs of TIMEOUTS) {
						fakeTimers();
						const t = adapter.toast();
						t.show(kind, title, message, timeoutMs);
						rec(
							`toast.show.${kind}.${JSON.stringify(title)}.${JSON.stringify(message)}.${timeoutMs}`,
							{ kind, title, message, timeoutMs },
							{
								list: t.list(),
								delays: timers.map((x) => x.delay),
								afterTimers: fireAll(() => t.list())
							}
						);
						realTimers();
					}

		for (const method of ['success', 'error', 'info'] as const)
			for (const message of MESSAGES) {
				fakeTimers();
				const t = adapter.toast();
				t[method]('Title', message);
				rec(`toast.${method}.${JSON.stringify(message)}`, { method, message }, { list: t.list(), delays: timers.map((x) => x.delay) });
				realTimers();
			}

		for (let n = 1; n <= 8; n++) {
			fakeTimers();
			const t = adapter.toast();
			for (let i = 1; i <= n; i++) t.success(`T${i}`);
			rec(`toast.stack.${n}`, { n }, { ids: ids(t.list()), afterTimers: fireAll(() => ids(t.list())) });
			realTimers();
		}

		for (const id of [1, 2, 3, 99, 0, -1]) {
			fakeTimers();
			const t = adapter.toast();
			t.success('A');
			t.error('B');
			t.info('C');
			t.dismiss(id);
			rec(`toast.dismiss.${id}`, { id }, { ids: ids(t.list()), afterTimers: fireAll(() => ids(t.list())) });
			realTimers();
		}

		{
			fakeTimers();
			const t = adapter.toast();
			t.error('E1');
			t.success('S1');
			t.show('info', 'I1', undefined, 100);
			t.dismiss(2);
			t.show('warning', 'W1', 'm', 4500);
			rec('toast.mixed', {}, { list: t.list(), afterTimers: fireAll(() => ids(t.list())) });
			realTimers();
		}
	}

	// ---- confirm ----
	const OPTIONS: Record<string, unknown>[] = [
		{ title: 'Discard unsaved changes?', message: 'You have edits that are not saved.', confirmLabel: 'Discard changes', danger: true },
		{ title: 'Close alert', message: 'Give a reason.', commentLabel: 'Reason', commentRequired: true },
		{ title: 'Reset demo data', message: 'All changes are lost.' },
		{ title: '', message: '', cancelLabel: 'Keep', confirmLabel: '', danger: false, commentLabel: 'Note', commentRequired: false }
	];
	const ANSWERS: [boolean, string | undefined][] = [
		[true, undefined],
		[false, undefined],
		[true, 'reason given'],
		[true, '  padded  '],
		[false, 'ignored?'],
		[true, '']
	];

	if (opts.sections.includes('confirm')) {
		for (const [oi, o] of OPTIONS.entries())
			for (const [ai, [c, comment]] of ANSWERS.entries()) {
				const s = adapter.confirm();
				const results: unknown[] = [];
				let done = false;
				s.ask(o, (r) => results.push(r), () => (done = true));
				const pendingBefore = s.pending();
				s.resolve(c, comment);
				await flush();
				rec(`confirm.answer.${oi}.${ai}`, { options: o, confirmed: c, comment }, { pendingBefore, pendingAfter: s.pending(), results, done });
			}

		{
			const s = adapter.confirm();
			s.resolve(true, 'x');
			await flush();
			rec('confirm.resolve-nothing-pending', {}, { pending: s.pending() });
		}
		{
			const s = adapter.confirm();
			const a: unknown[] = [];
			const b: unknown[] = [];
			let aDone = false;
			let bDone = false;
			s.ask(OPTIONS[0]!, (r) => a.push(r), () => (aDone = true));
			s.ask(OPTIONS[1]!, (r) => b.push(r), () => (bDone = true));
			const pendingMid = s.pending();
			s.resolve(true, 'second');
			await flush();
			rec('confirm.second-ask-replaces-first', {}, { pendingMid, a, aDone, b, bDone, pendingAfter: s.pending() });
		}
		{
			const s = adapter.confirm();
			const a: unknown[] = [];
			s.ask(OPTIONS[2]!, (r) => a.push(r), () => undefined);
			s.resolve(true);
			s.resolve(false);
			await flush();
			rec('confirm.double-resolve', {}, { a });
		}
		{
			const s = adapter.confirm();
			const sub = s.askLate(OPTIONS[2]!);
			s.resolve(true);
			const a: unknown[] = [];
			sub((r) => a.push(r));
			await flush();
			rec('confirm.resolve-before-subscribe', {}, { a });
		}
	}

	// ---- reference data ----
	if (opts.sections.includes('ref')) {
		const ok = (body: unknown): Outcome => ({ kind: 'ok', body });
		const err = (status: number): Outcome => ({ kind: 'error', status });
		const never: Outcome = { kind: 'never' };

		const summariseCountries = (v: unknown) => {
			const list = v as { code: string; name: string; region: string }[];
			return { count: list.length, all: list };
		};

		const USERS = [
			{ id: 'U1', name: 'Arjun', role: 'analyst', active: true },
			{ id: 'U2', name: 'Zoë', role: 'admin', active: false }
		];
		const SMALL_COUNTRIES = [
			{ cca2: 'AX', name: { common: 'Åland Islands' }, region: 'Europe' },
			{ cca2: 'ZA', name: { common: 'South Africa' }, region: 'Africa' },
			{ cca2: 'AF', name: { common: 'Afghanistan' }, region: 'Asia' },
			{ cca2: 'CI', name: { common: "Côte d'Ivoire" }, region: 'Africa' },
			{ cca2: 'cz', name: { common: 'czechia' }, region: 'Europe' }
		];

		const countryCases: [string, Outcome][] = [
			['fixture', ok(countriesFixture)],
			['small-unsorted', ok(SMALL_COUNTRIES)],
			['empty', ok([])],
			['http-500', err(500)],
			['http-0', err(0)],
			['bad-shape', ok({ not: 'a list' })],
			['never', never]
		];
		for (const [name, o] of countryCases) {
			const r = adapter.refData({ [COUNTRIES_URL]: o });
			const callsBefore = r.calls();
			const t0 = Date.now();
			const v = await settle(r.countries().then(summariseCountries, (e) => ({ error: e })));
			const waited = Date.now() - t0;
			rec(`ref.countries.${name}`, { outcome: name }, { callsBefore, value: v, waitedAtLeast5s: waited >= 4900, calls: r.calls() });
		}

		const fxBase = fxFixture as Record<string, unknown>;
		const fxCases: [string, Outcome][] = [
			['fixture', ok(fxFixture)],
			['result-error', ok({ ...fxBase, result: 'error' })],
			['http-500', err(500)],
			['bad-date', ok({ ...fxBase, time_last_update_utc: 'not a date' })],
			['never', never]
		];
		for (const [name, o] of fxCases) {
			const r = adapter.refData({ [FX_URL]: o });
			const t0 = Date.now();
			const v = (await settle(r.fx().then((x) => x, (e) => ({ error: String(e) })))) as Record<string, unknown>;
			const waited = Date.now() - t0;
			const shape = v && typeof v === 'object' && 'source' in v && v['source'] === 'fallback' ? { ...v, updatedAt: typeof v['updatedAt'] } : v;
			rec(`ref.fx.${name}`, { outcome: name }, { value: shape, waitedAtLeast5s: waited >= 4900, calls: r.calls() });
		}

		for (const [name, o] of [
			['ok', ok(USERS)],
			['http-500', err(500)],
			['http-401', err(401)]
		] as [string, Outcome][]) {
			const r = adapter.refData({ [USERS_URL]: o });
			const a = await settle(r.users().then((x) => x, (e) => ({ error: e })));
			const b = await settle(r.users().then((x) => x, (e) => ({ error: e })));
			rec(`ref.users.${name}`, { outcome: name }, { a, b, calls: r.calls() });
		}

		{
			const r = adapter.refData({ [COUNTRIES_URL]: ok(SMALL_COUNTRIES), [FX_URL]: ok(fxFixture) });
			await settle(Promise.all([r.countries(), r.countries(), r.fx(), r.fx()]));
			await settle(r.countries());
			rec('ref.shared-once', {}, { calls: r.calls() });
		}

		{
			const r = adapter.refData({ [COUNTRIES_URL]: ok(SMALL_COUNTRIES) });
			const codes = ['IN', 'GB', 'AX', 'in', '', 'XX', 'ZZ', ' IN', 'IND'];
			rec('ref.countryName', { codes }, { names: codes.map((c) => r.countryName(c)), calls: r.calls() });
		}
	}

	return recs;
}
