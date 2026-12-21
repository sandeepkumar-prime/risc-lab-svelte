// Regenerates the AC3 golden from the old source by a path of my own: the old component's class is cut from
// case-detail.component.ts, its Angular/rxjs imports replaced by minimal stand-ins, and its methods run with
// recording services. Compares with the committed golden.
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const OLD = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/old/src/app';
const GOLD = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/head/src/acceptance/risc-48/AC3-confirm-upload-golden.json';

// The old workflow module, types stripped.
const wf = stripTypeScriptTypes(readFileSync(`${OLD}/core/utils/workflow.ts`, 'utf8').replace(/^import .*$/gm, ''));
const wfMod = await import('data:text/javascript,' + encodeURIComponent(wf));
const { CASE_TRANSITIONS, canTransition } = wfMod;

// The old component's body, from "const MAX_UPLOAD" to the end, decorator removed.
let src = readFileSync(`${OLD}/features/cases/case-detail.component.ts`, 'utf8');
src = src.slice(src.indexOf('const MAX_UPLOAD'));
src = src.replace(/@Component\(\{[\s\S]*?\}\)\n/, '');
src = src.replace(/implements OnInit /, '').replace('export class', 'class');
// readonly investigators$ uses refData.users$ with rxjs map: drop it, it is not exercised here.
src = src.replace(/^\s*readonly investigators\$[^\n]*\n/m, '');
let js = stripTypeScriptTypes(src, { mode: 'transform' });
// Mini rxjs: synchronous observables enough for ask().pipe(switchMap, catchError).subscribe and of().
const prelude = `
const of = (v) => obs((n) => n(v));
function obs(run) { return { pipe(...ops) { return ops.reduce((o, f) => f(o), this); }, subscribe(h) { const next = typeof h === 'function' ? h : h?.next ?? (() => {}); run(next); }, _run: run }; }
const switchMap = (f) => (src) => obs((n) => src._run((v) => f(v)._run(n)));
const catchError = (f) => (src) => src;
const map = (f) => (src) => obs((n) => src._run((v) => n(f(v))));
const tap = (f) => (src) => obs((n) => src._run((v) => { f(v); n(v); }));
const CASE_TRANSITIONS = __wf.CASE_TRANSITIONS, canTransition = __wf.canTransition;
const errorMessage = (e) => String(e);
`;
const mod = await import('data:text/javascript,' + encodeURIComponent(`export default (__wf) => { ${prelude}\n${js}\n return CaseDetailComponent; }`));
const Cls = mod.default(wfMod);

function make(caseId, status) {
	const rec = { asks: [], toasts: [], uploads: [], deletes: [] };
	const confirm = { ask: (o) => { rec.asks.push(JSON.parse(JSON.stringify(o))); return of({ confirmed: false }); } };
	const toast = { success() {}, error: (title, message) => rec.toasts.push({ title, message }) };
	const cases = { uploadDocument: (id, f) => { rec.uploads.push(f); return of({ ...f, id: 'x' }); }, deleteDocument: () => of(null), transition: () => of(null) };
	function of(v) { return { pipe(...ops) { return ops.reduce((o, f) => f(o), this); }, subscribe(h) { (typeof h === 'function' ? h : h.next)(v); }, _run: (n) => n(v) }; }
	const c = new Cls(null, null, cases, null, { users$: null }, confirm, toast, { user: { role: 'admin' } });
	c.data = { id: caseId, status, documents: [] };
	return { c, rec };
}

const golden = JSON.parse(readFileSync(GOLD, 'utf8'));
const mine = { transitions: [], removals: [], uploads: [] };
for (const caseId of ['CS-02051', 'CS-00007']) {
	for (const [status, ts] of Object.entries(CASE_TRANSITIONS)) {
		for (const t of ts) {
			const { c, rec } = make(caseId, status);
			c.runTransition(t);
			mine.transitions.push({ caseId, status, transition: JSON.parse(JSON.stringify(t)), options: rec.asks[0] });
		}
	}
}
for (const g of golden.removals) {
	const { c, rec } = make(g.caseId, 'investigating');
	c.removeDocument(g.doc);
	mine.removals.push({ caseId: g.caseId, doc: g.doc, options: rec.asks[0] });
}
for (const size of [0, 1, 10485759, 10485760, 10485761, 11534336, 52428800]) {
	const { c, rec } = make('CS-02051', 'investigating');
	const name = `evidence-${size}.bin`;
	c.onFiles([{ name, size }]);
	mine.uploads.push({ name, size, sent: rec.uploads, refused: rec.toasts });
}
writeFileSync('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/golden-mine.json', JSON.stringify(mine, null, '\t'));
// Compare: order of transitions in the golden may group by case; compare as sets keyed by caseId+status+label.
const key = (t) => `${t.caseId}|${t.status}|${t.transition.label}|${t.transition.to}`;
const gt = new Map(golden.transitions.map((t) => [key(t), JSON.stringify(t)]));
const mt = new Map(mine.transitions.map((t) => [key(t), JSON.stringify(t)]));
let diff = 0;
for (const [k, v] of mt) if (gt.get(k) !== v) { diff++; console.log('DIFF', k, '\n mine', v, '\n gold', gt.get(k)); }
for (const k of gt.keys()) if (!mt.has(k)) { diff++; console.log('ONLY IN GOLDEN', k); }
const sameRem = JSON.stringify(mine.removals) === JSON.stringify(golden.removals.map(({ caseId, doc, options }) => ({ caseId, doc, options })));
const sameUp = JSON.stringify(mine.uploads) === JSON.stringify(golden.uploads);
const sameOrder = JSON.stringify(mine.transitions) === JSON.stringify(golden.transitions);
console.log(`transitions ${mine.transitions.length} vs ${golden.transitions.length}, differing ${diff}, same order ${sameOrder}; removals same ${sameRem}; uploads same ${sameUp}`);
