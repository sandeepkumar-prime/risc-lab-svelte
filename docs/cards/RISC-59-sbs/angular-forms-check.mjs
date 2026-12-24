// Cross-check of RISC-59 AC3's expected validation values against the real @angular/forms 15.2.10, with the old
// editor's form built as sar-editor.component.ts builds it.
import '@angular/compiler';
import { FormBuilder, Validators, FormArray } from '@angular/forms';
const fb = new FormBuilder();
const dateRange = (g) => { const s = g.get('activityStart')?.value, e = g.get('activityEnd')?.value; return s && e && e < s ? { dateRange: true } : null; };
const nonEmpty = (c) => (Array.isArray(c.value) && c.value.length ? null : { required: true });
const subj = (s = {}) => fb.nonNullable.group({ name: [s.name ?? '', [Validators.required, Validators.minLength(2)]], role: [s.role ?? 'Primary subject', Validators.required], idNumber: [s.idNumber ?? ''] });
function build(v, disabled = false) {
  const f = fb.nonNullable.group({ jurisdiction: ['FinCEN (US)', Validators.required], amount: [0, [Validators.required, Validators.min(0.01)]], activityStart: ['', Validators.required], activityEnd: ['', Validators.required], typologies: [[], nonEmpty], subjects: fb.array([subj()]), narrative: ['', [Validators.required, Validators.minLength(200), Validators.maxLength(8000)]] }, { validators: dateRange });
  const a = f.controls.subjects; a.clear(); v.subjects.forEach((s) => a.push(subj(s)));
  f.reset({ jurisdiction: v.jurisdiction, amount: v.amount, activityStart: v.activityStart, activityEnd: v.activityEnd, typologies: [...v.typologies], narrative: v.narrative });
  disabled ? f.disable() : f.enable();
  return f;
}
function errors(f) { const out = {}; for (const k of ['amount','activityStart','activityEnd','typologies','narrative']) { const e = f.get(k).errors; if (e) out[k] = Object.keys(e)[0]; } f.controls.subjects.controls.forEach((g, i) => { const e = g.get('name').errors; if (e) out[`subjects.${i}.name`] = Object.keys(e)[0]; }); if (f.hasError('dateRange')) out.dateRange = 'dateRange'; return out; }
function checklist(f) { const v = f.getRawValue(); const nl = v.narrative.trim().length; return [f.controls.amount.valid && !!v.activityStart && !!v.activityEnd && !f.hasError('dateRange'), v.typologies.length > 0, f.controls.subjects.valid && f.controls.subjects.length > 0, nl >= 200]; }
const base = { jurisdiction: 'FinCEN (US)', amount: 1500, activityStart: '2026-09-01', activityEnd: '2026-10-15', typologies: ['Structuring / smurfing'], subjects: [{ name: 'James Rossi', role: 'Primary subject', idNumber: '' }], narrative: 'N'.repeat(200) };
const F = (p = {}, d = false) => build({ ...base, ...p }, d);
const sub = (...n) => n.map((name) => ({ name, role: 'Primary subject', idNumber: '' }));
const out = {
  complete: [errors(F()), F().invalid],
  amount: [null, 0, -5, 0.009, 0.01, 1, NaN].map((amount) => [String(amount), errors(F({ amount })).amount ?? null]),
  dates: [errors(F({ activityStart: '' })), errors(F({ activityEnd: '' })), errors(F({ activityStart: '', activityEnd: '' })), errors(F({ activityStart: '2026-10-02', activityEnd: '2026-10-01' })), errors(F({ activityStart: '2026-10-01', activityEnd: '2026-10-01' }))],
  typologies: [errors(F({ typologies: [] }))],
  subjects: [errors(F({ subjects: sub('', 'A', 'Al', '  ', ' ') })), errors(F({ subjects: [] })), F({ subjects: [] }).invalid],
  narrative: ['', ' ', 'x'.repeat(199), 'x'.repeat(200), ' '.repeat(200), 'x'.repeat(8000), 'x'.repeat(8001)].map((n) => [n.length, errors(F({ narrative: n })).narrative ?? null]),
  checklist: [checklist(F()), checklist(F({ amount: null })), checklist(F({ amount: 0 })), checklist(F({ activityStart: '2026-10-02', activityEnd: '2026-10-01' })), checklist(F({ subjects: [] })), checklist(F({ subjects: sub('Al', 'B') })), checklist(F({ narrative: ' '.repeat(10) + 'x'.repeat(199) })), checklist(F({ narrative: 'x'.repeat(8001) }))],
  disabled: [checklist(F({}, true)), checklist(F({ typologies: [], narrative: '' }, true)), F({ activityStart: '2026-10-02', activityEnd: '2026-10-01' }, true).hasError('dateRange'), F({}, true).invalid],
  loadClears: (() => { const f = F(); f.controls.amount.markAsTouched(); f.markAsDirty(); f.reset({ amount: 3 }); return [f.dirty, f.controls.amount.touched]; })()
};
console.log(JSON.stringify(out));
