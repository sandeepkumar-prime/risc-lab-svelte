// Regenerate the AC3 golden from the old code by my own path: the old workflow.ts transpiled with TypeScript, and the
// option objects written exactly as the old component (risc-lab cba2465 case-detail.component.ts) builds them in
// runTransition, removeDocument and onFiles. Inputs (case ids, documents, sizes) are the committed golden's own.
// node regen-golden.mjs <old workflow.ts> <committed golden> <out>
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';

const [wf, goldenPath, out] = process.argv.slice(2);
const js = ts.transpileModule(readFileSync(wf, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { CASE_TRANSITIONS } = await import('data:text/javascript,' + encodeURIComponent(js));
const committed = JSON.parse(readFileSync(goldenPath, 'utf8'));

const MAX_UPLOAD = 10 * 1024 * 1024; // old: const MAX_UPLOAD = 10 * 1024 * 1024;
// old runTransition's confirm.ask argument
const transitionOptions = (id, t) => ({
	title: t.label,
	message: `Move ${id} to “${t.to.replace('_', ' ')}”. This is recorded in the case timeline and audit trail.`,
	confirmLabel: t.label,
	commentLabel: t.requiresComment ? 'Comment' : 'Comment (optional)',
	commentRequired: t.requiresComment,
	danger: t.to === 'closed'
});
// old removeDocument's confirm.ask argument
const removeOptions = (id, doc) => ({ title: 'Remove evidence?', message: `${doc.name} will be removed from ${id}.`, confirmLabel: 'Remove', danger: true });
// old onFiles for one file
const upload = (f) => {
	const sent = [], refused = [];
	if (f.size > MAX_UPLOAD) refused.push({ title: 'File too large', message: `${f.name} exceeds the 10 MB limit.` });
	else sent.push({ name: f.name, size: f.size });
	return { name: f.name, size: f.size, sent, refused };
};
const rt = (o) => JSON.parse(JSON.stringify(o));

const caseIds = [...new Set(committed.transitions.map((g) => g.caseId))];
const transitions = [];
for (const status of Object.keys(CASE_TRANSITIONS))
	for (const caseId of caseIds)
		for (const t of CASE_TRANSITIONS[status]) transitions.push({ caseId, status, transition: rt(t), options: rt(transitionOptions(caseId, t)) });
const removals = committed.removals.map((r) => ({ caseId: r.caseId, doc: r.doc, options: rt(removeOptions(r.caseId, r.doc)) }));
const uploads = committed.uploads.map((u) => upload({ name: u.name, size: u.size }));
const regen = { source: committed.source, transitions, removals, uploads };
writeFileSync(out, JSON.stringify(regen, null, '\t') + '\n');
console.log('transitions', transitions.length, 'removals', removals.length, 'uploads', uploads.length);
