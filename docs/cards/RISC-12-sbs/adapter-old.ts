// Old side: the reference's Angular services at risc-lab cba2465 (scratch clone), unchanged,
// with @angular/core and @angular/common/http replaced by stubs at bundle time.
import { defer, NEVER, of, throwError } from 'rxjs';
import { ToastService } from '../risc-lab/src/app/core/services/toast.service';
import { ConfirmService } from '../risc-lab/src/app/core/services/confirm.service';
import { ReferenceDataService } from '../risc-lab/src/app/core/services/reference-data.service';
import type { Adapter, Outcome } from '../work/src/acceptance/risc-12/adapter';

function firstValue<T>(obs: { subscribe: (o: { next: (v: T) => void; error: (e: unknown) => void }) => unknown }): Promise<T> {
  return new Promise((resolve, reject) => {
    let done = false;
    obs.subscribe({
      next: v => {
        if (!done) {
          done = true;
          resolve(v);
        }
      },
      error: e => reject(e),
    });
  });
}

export const oldAdapter: Adapter = {
  name: 'old',
  toast() {
    const s = new ToastService();
    let latest: unknown[] = [];
    s.toasts$.subscribe(v => (latest = v));
    return {
      show: (k, t, m, ms) => (ms === undefined ? s.show(k as never, t, m) : s.show(k as never, t, m, ms)),
      success: (t, m) => s.success(t, m),
      error: (t, m) => s.error(t, m),
      info: (t, m) => s.info(t, m),
      dismiss: id => s.dismiss(id),
      list: () => latest,
    };
  },
  confirm() {
    const s = new ConfirmService();
    let pending: unknown = null;
    s.pending$.subscribe(p => (pending = p ? p.options : null));
    return {
      ask: (o, onResult, onDone) => {
        s.ask(o as never).subscribe({ next: onResult, complete: onDone });
      },
      askLate: o => {
        const obs = s.ask(o as never);
        return onResult => {
          obs.subscribe({ next: onResult });
        };
      },
      resolve: (c, comment) => (comment === undefined ? s.resolve(c) : s.resolve(c, comment)),
      pending: () => pending,
    };
  },
  refData(outcomes: Record<string, Outcome>) {
    const calls: Record<string, number> = {};
    const http = {
      get: (url: string) =>
        defer(() => {
          calls[url] = (calls[url] ?? 0) + 1;
          const o = outcomes[url] ?? { kind: 'error', status: 404 };
          if (o.kind === 'ok') return of(JSON.parse(JSON.stringify(o.body)));
          if (o.kind === 'never') return NEVER;
          return throwError(() => ({ status: o.status, error: { message: o.message ?? 'error' } }));
        }),
    };
    const s = new ReferenceDataService(http as never);
    return {
      countries: () => firstValue(s.countries$),
      fx: () => firstValue(s.fx$),
      users: () => firstValue(s.users$),
      countryName: code => s.countryName(code),
      calls: () => ({ ...calls }),
    };
  },
};
