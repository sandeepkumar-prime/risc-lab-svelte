// Tess's own regeneration of AC3's golden from the old source text (risc-lab cba2465), compared as raw bytes.
// The option objects are the old code's own expressions, cut out of case-detail.component.ts and evaluated; the
// transitions are the old workflow.ts literal, evaluated. Inputs (case ids, docs, sizes) are taken from the golden.
import { readFileSync } from 'node:fs';
const REF = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/ref/src/app';
const GOLD = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/head/src/acceptance/risc-48/AC3-confirm-upload-golden.json';
const comp = readFileSync(`${REF}/features/cases/case-detail.component.ts`, 'utf8');
const wf = readFileSync(`${REF}/core/utils/workflow.ts`, 'utf8');

const lit = wf.slice(wf.indexOf('= {', wf.indexOf('CASE_TRANSITIONS')) + 2, wf.indexOf('};', wf.indexOf('CASE_TRANSITIONS')) + 1);
const CASE_TRANSITIONS = new Function(`return ${lit}`)();

function objAfter(src, marker) {
	const s = src.indexOf('{', src.indexOf(marker));
	let d = 0;
	for (let i = s; i < src.length; i++) {
		if (src[i] === '{') d++;
		if (src[i] === '}' && --d === 0) return src.slice(s, i + 1);
	}
}
const runT = comp.slice(comp.indexOf('runTransition(t: CaseTransition)'));
const transExpr = objAfter(runT, '.ask(');
const remExpr = objAfter(comp.slice(comp.indexOf('removeDocument(doc')), '.ask(');
const maxExpr = /const MAX_UPLOAD = ([^;]+);/.exec(comp)[1];
const errArgs = /this\.toast\.error\(([^;]+)\);/.exec(comp.slice(comp.indexOf('onFiles(')))[1];
const MAX_UPLOAD = new Function(`return ${maxExpr}`)();
const transition = new Function('t', 'id', `return ${transExpr}`);
const removal = new Function('doc', 'id', `return ${remExpr}`);
const refuse = new Function('f', `return [${errArgs}]`);
console.log('expressions:', transExpr.replace(/\s+/g, ' '), '|', remExpr.replace(/\s+/g, ' '), '|', maxExpr, '|', errArgs);

const gold = JSON.parse(readFileSync(GOLD, 'utf8'));
const caseIds = [...new Set(gold.transitions.map((g) => g.caseId))];
const out = { source: gold.source, transitions: [], removals: [], uploads: [] };
for (const [status, ts] of Object.entries(CASE_TRANSITIONS))
	for (const caseId of caseIds)
		for (const t of ts) out.transitions.push({ caseId, status, transition: t, options: JSON.parse(JSON.stringify(transition(t, caseId))) });
for (const g of gold.removals) out.removals.push({ caseId: g.caseId, doc: g.doc, options: removal(g.doc, g.caseId) });
for (const g of gold.uploads) {
	const f = { name: g.name, size: g.size };
	const big = f.size > MAX_UPLOAD;
	const [title, message] = refuse(f);
	out.uploads.push({ name: f.name, size: f.size, sent: big ? [] : [{ name: f.name, size: f.size }], refused: big ? [{ title, message }] : [] });
}
const raw = readFileSync(GOLD, 'utf8');
for (const [label, s] of [['tab-indented + newline', JSON.stringify(out, null, '\t') + '\n'], ['tab-indented', JSON.stringify(out, null, '\t')], ['2-space + newline', JSON.stringify(out, null, 2) + '\n']]) {
	console.log(label, 'bytes equal:', Buffer.from(s).equals(Buffer.from(raw)), s.length, raw.length);
}
console.log('parsed equal (order kept):', JSON.stringify(out) === JSON.stringify(gold));
console.log('transitions in golden', gold.transitions.length, 'regenerated', out.transitions.length);
