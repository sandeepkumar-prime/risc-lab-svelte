// Tess, RISC-28 Verify: records the old components' output for the shared inputs (scratch only, never committed).
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { SharedModule } from './shared/shared.module';
import { BadgeComponent, NotesComponent, TimelineComponent } from './shared/components/ui.components';
import { CountryNamePipe } from './shared/pipes/pipes';
import { withLoadState } from './shared/load-state';
import { AuthService } from './core/services/auth.service';
import { SBS } from './zz-sbs-inputs';
import { emit, serAll } from './zz-ser';

const U = (v: any) => (v === '__undefined__' ? undefined : v);
const user$ = new BehaviorSubject<any>(null);

@Component({ template: `<ng-container *appHasRole="roles; else other"><span class="allowed">Approve</span></ng-container><ng-template #other><span class="denied">Read only</span></ng-template>` })
class HostElse { roles: any[] = []; }
@Component({ template: `<ng-container *appHasRole="roles"><span class="allowed">Approve</span></ng-container>` })
class HostPlain { roles: any[] = []; }

const flush = async (f: any) => { f.detectChanges(); await f.whenStable(); f.detectChanges(); };

describe('ZZ SBS old', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ imports: [SharedModule], declarations: [HostElse, HostPlain], providers: [{ provide: AuthService, useValue: { user$ } }] });
	});

	it('env', () => {
		emit('env', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offsetJan: new Date('2026-01-15T00:00:00Z').getTimezoneOffset() });
	});

	it('country', () => {
		const p = new CountryNamePipe();
		emit('country', SBS.countryInputs.map((c: any) => p.transform(U(c))));
	});

	it('dateTime', () => {
		const d = new DatePipe('en-US');
		const all = new Set<string>();
		for (const t of Object.values(SBS.timelines) as any[]) for (const e of t) all.add(e.at);
		for (const n of Object.values(SBS.noteLists) as any[]) for (const e of n) all.add(e.createdAt);
		const out: Record<string, string | null> = {};
		for (const at of [...all].sort()) out[at] = d.transform(at, 'MMM d, y, HH:mm');
		emit('dateTime', out);
	});

	it('badge', () => {
		const out: any[] = [];
		for (const c of SBS.badgeCases) {
			const f = TestBed.createComponent(BadgeComponent);
			for (const k of Object.keys(c)) f.componentRef.setInput(k, U(c[k]));
			f.detectChanges();
			out.push(serAll(f.nativeElement));
			f.destroy();
		}
		emit('badge', out);
	});

	it('timeline', () => {
		const out: Record<string, any> = {};
		for (const [name, events] of Object.entries(SBS.timelines) as any) {
			const before = JSON.stringify(events);
			const f = TestBed.createComponent(TimelineComponent);
			f.componentRef.setInput('events', events);
			f.detectChanges();
			out[name] = { dom: serAll(f.nativeElement), inputKept: JSON.stringify(events) === before };
			f.destroy();
		}
		emit('timeline', out);
	});

	it('notes lists', async () => {
		const out: Record<string, any> = {};
		for (const [name, notes] of Object.entries(SBS.noteLists) as any) {
			for (const readonly of [false, true]) {
				const f = TestBed.createComponent(NotesComponent);
				f.componentRef.setInput('notes', notes);
				if (readonly) f.componentRef.setInput('readonly', true);
				await flush(f);
				out[`${name}|ro=${readonly}`] = serAll(f.nativeElement);
				f.destroy();
			}
		}
		emit('notesLists', out);
	});

	it('notes form', async () => {
		const steps: any[] = [];
		const added: string[] = [];
		const f = TestBed.createComponent(NotesComponent);
		f.componentInstance.add.subscribe((t: string) => added.push(t));
		f.componentRef.setInput('notes', []);
		await flush(f);
		const root: HTMLElement = f.nativeElement;
		const ta = () => root.querySelector('textarea') as HTMLTextAreaElement;
		const btn = () => root.querySelector('button') as HTMLButtonElement;
		const snap = (label: string) => steps.push({ label, dom: serAll(root), value: ta()?.value ?? null, disabled: btn()?.disabled ?? null, added: [...added] });
		const type = async (v: string) => { ta().value = v; ta().dispatchEvent(new Event('input')); await flush(f); };
		snap('initial');
		await type('Wire from');
		snap('typed');
		await type('   \n  ');
		snap('blank');
		await type(' x ');
		snap('one char padded');
		await type('a'.repeat(2000));
		snap('2000');
		f.componentRef.setInput('busy', true);
		await flush(f);
		snap('busy with text');
		btn().click();
		await flush(f);
		snap('click while busy');
		f.componentRef.setInput('busy', false);
		await flush(f);
		await type('  Source of funds requested.  \n');
		snap('before add');
		btn().click();
		await flush(f);
		snap('after add');
		await type('enter submits?');
		(root.querySelector('form') as HTMLFormElement).requestSubmit();
		await flush(f);
		snap('after requestSubmit');
		await type('   ');
		(root.querySelector('form') as HTMLFormElement).requestSubmit();
		await flush(f);
		snap('requestSubmit blank');
		f.componentRef.setInput('placeholder', 'Custom placeholder');
		await flush(f);
		snap('placeholder');
		f.componentRef.setInput('readonly', true);
		await flush(f);
		snap('readonly later');
		emit('notesForm', steps);
	});

	it('hasRole', async () => {
		const out: Record<string, any> = {};
		for (const host of [HostElse, HostPlain]) {
			for (const roles of SBS.roleLists) {
				user$.next(null);
				const f = TestBed.createComponent(host as any);
				(f.componentInstance as any).roles = roles;
				f.detectChanges();
				const seq: any[] = [];
				for (const role of SBS.userSeq) {
					user$.next(role ? { role, name: role } : null);
					f.detectChanges();
					seq.push(serAll(f.nativeElement));
				}
				out[`${host === HostElse ? 'else' : 'plain'}|${roles.join(',')}`] = seq;
				f.destroy();
			}
		}
		emit('hasRole', out);
	});

	it('loadState', () => {
		const out: any[] = [];
		for (const v of SBS.data) {
			const seen: any[] = [];
			of(v).pipe(withLoadState()).subscribe((s) => seen.push(s));
			out.push(seen);
		}
		for (const fl of SBS.failures) {
			let err: any;
			if (fl.http) err = new HttpErrorResponse({ status: fl.http[0], statusText: fl.http[1], url: fl.http[2], error: fl.http[3] });
			else if ('error' in fl) err = new Error(fl.error);
			else err = U(fl.raw);
			const seen: any[] = [];
			throwError(() => err).pipe(withLoadState()).subscribe((s) => seen.push(s));
			out.push(seen);
		}
		emit('loadState', out);
	});
});
