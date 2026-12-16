// Tess, RISC-28 Verify: records the new components' output for the shared inputs (scratch only, never committed).
import { it, describe } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, flushSync, tick } from 'svelte';
import Badge from '../lib/components/Badge.svelte';
import Timeline from '../lib/components/Timeline.svelte';
import Notes from '../lib/components/Notes.svelte';
import HasRole from '../lib/components/HasRole.svelte';
import { countryName, dateTime } from '../lib/format';
import { withLoadState } from '../lib/load-state.svelte';
import * as api from '../lib/core/http/api';
import * as authMod from '../lib/core/services/auth.svelte';
import { SBS } from './zz-sbs-inputs';
import { emit, serAll, masked } from './zz-ser';

const U = (v: any) => (v === '__undefined__' ? undefined : v);
const settle = () => new Promise((r) => setTimeout(r, 0));
const auth: any = (authMod as any).auth;
const EMAIL: Record<string, string> = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	compliance_officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};
const snip = (h: string) => createRawSnippet(() => ({ render: () => h }));
/** The new components draw their own host tag; the old fixture root held the template directly. */
function unwrap(container: Element, tag: string) {
	const host = container.querySelector(tag);
	return { hostAttrs: host ? Array.from(host.attributes).map((a) => `${a.name}=${a.value}`) : 'no host', rootCount: container.children.length, dom: host ? serAll(host) : serAll(container) };
}

describe('ZZ SBS new', () => {
	it('env', () => {
		emit('env', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offsetJan: new Date('2026-01-15T00:00:00Z').getTimezoneOffset() });
	});

	it('country', () => {
		emit('country', SBS.countryInputs.map((c: any) => countryName(U(c))));
	});

	it('dateTime', () => {
		const all = new Set<string>();
		for (const t of Object.values(SBS.timelines) as any[]) for (const e of t) all.add(e.at);
		for (const n of Object.values(SBS.noteLists) as any[]) for (const e of n) all.add(e.createdAt);
		const out: Record<string, string | null> = {};
		for (const at of [...all].sort()) out[at] = dateTime(at);
		emit('dateTime', out);
	});

	it('badge', async () => {
		const out: any[] = [];
		const hosts: any[] = [];
		for (const c of SBS.badgeCases) {
			const props: any = {};
			for (const k of Object.keys(c)) props[k] = U(c[k]);
			const r = await render(Badge, { props });
			const u = unwrap(r.container, 'app-badge');
			out.push(u.dom);
			hosts.push([u.hostAttrs, u.rootCount]);
			r.unmount();
		}
		emit('badge', out);
		emit('badgeHosts', hosts);
	});

	it('timeline', async () => {
		const out: Record<string, any> = {};
		for (const [name, events] of Object.entries(SBS.timelines) as any) {
			const before = JSON.stringify(events);
			const r = await render(Timeline, { props: { events } });
			const u = unwrap(r.container, 'app-timeline');
			out[name] = { dom: u.dom, inputKept: JSON.stringify(events) === before, host: [u.hostAttrs, u.rootCount] };
			r.unmount();
		}
		emit('timeline', out);
	});

	it('notes lists', async () => {
		const out: Record<string, any> = {};
		for (const [name, notes] of Object.entries(SBS.noteLists) as any) {
			for (const readonly of [false, true]) {
				const props: any = { notes };
				if (readonly) props.readonly = true;
				const r = await render(Notes, { props });
				await tick();
				out[`${name}|ro=${readonly}`] = unwrap(r.container, 'app-notes').dom;
				r.unmount();
			}
		}
		emit('notesLists', out);
	});

	it('notes form', async () => {
		const steps: any[] = [];
		const added: string[] = [];
		let navigated = false;
		const r = await render(Notes, { props: { notes: [], onadd: (t: string) => added.push(t) } });
		const root = r.container.querySelector('app-notes') as HTMLElement;
		const ta = () => root.querySelector('textarea') as HTMLTextAreaElement;
		const btn = () => root.querySelector('button') as HTMLButtonElement;
		const flush = async () => { flushSync(); await tick(); await settle(); flushSync(); };
		const snap = (label: string) => steps.push({ label, dom: root ? serAll(root) : null, value: ta()?.value ?? null, disabled: btn()?.disabled ?? null, added: [...added] });
		const type = async (v: string) => { ta().value = v; ta().dispatchEvent(new Event('input', { bubbles: true })); await flush(); };
		window.addEventListener('beforeunload', () => (navigated = true));
		snap('initial');
		await type('Wire from');
		snap('typed');
		await type('   \n  ');
		snap('blank');
		await type(' x ');
		snap('one char padded');
		await type('a'.repeat(2000));
		snap('2000');
		await r.rerender({ busy: true });
		await flush();
		snap('busy with text');
		btn().click();
		await flush();
		snap('click while busy');
		await r.rerender({ busy: false });
		await flush();
		await type('  Source of funds requested.  \n');
		snap('before add');
		btn().click();
		await flush();
		snap('after add');
		await type('enter submits?');
		(root.querySelector('form') as HTMLFormElement).requestSubmit();
		await flush();
		snap('after requestSubmit');
		await type('   ');
		(root.querySelector('form') as HTMLFormElement).requestSubmit();
		await flush();
		snap('requestSubmit blank');
		await r.rerender({ placeholder: 'Custom placeholder' });
		await flush();
		snap('placeholder');
		await r.rerender({ readonly: true });
		await flush();
		snap('readonly later');
		emit('notesForm', steps);
		emit('notesNavigated', navigated);
	});

	it('hasRole', async () => {
		const db: any = (api as any).mockDb;
		if (db) { db.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false }; db.reset(); }
		const out: Record<string, any> = {};
		for (const withElse of [true, false]) {
			for (const roles of SBS.roleLists) {
				auth.logout(false);
				flushSync();
				const props: any = { roles, children: snip('<span class="allowed">Approve</span>') };
				if (withElse) props.fallback = snip('<span class="denied">Read only</span>');
				const r = await render(HasRole, { props });
				const seq: any[] = [];
				for (const role of SBS.userSeq) {
					auth.logout(false);
					flushSync();
					if (role) await auth.login(EMAIL[role], 'demo123');
					flushSync();
					await tick();
					seq.push(serAll(r.container));
				}
				out[`${withElse ? 'else' : 'plain'}|${roles.join(',')}`] = seq;
				r.unmount();
			}
		}
		auth.logout(false);
		emit('hasRole', out);
	});

	it('loadState', async () => {
		const out: any[] = [];
		const rec = async (p: Promise<unknown>) => {
			const s = withLoadState(p);
			const first = { ...s.current };
			await settle();
			const last = { ...s.current };
			return [first, last];
		};
		for (const v of SBS.data) out.push(await rec(Promise.resolve(v)));
		for (const fl of SBS.failures) {
			let err: any;
			if (fl.http) err = new (api as any).HttpError(fl.http[0], fl.http[1], fl.http[2], fl.http[3]);
			else if ('error' in fl) err = new Error(fl.error);
			else err = U(fl.raw);
			out.push(await rec(Promise.reject(err)));
		}
		emit('loadState', out);
		emit('masked', masked);
	});
});
