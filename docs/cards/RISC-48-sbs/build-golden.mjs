// RISC-48 AC3: record what the old case detail page asks and checks before a write, by running the old code itself.
//
// Usage: node build-golden.mjs <risc-lab checkout at cba2465> <node_modules with rxjs> <node_modules with typescript> <out dir> <golden.json>
//
// It transpiles the reference's case-detail.component.ts and everything it imports (TypeScript's own
// transpileModule, legacy decorators, no type metadata) into <out dir> as ES modules, as RISC-47's golden did
// (docs/cards/RISC-47-sbs/build-golden.mjs). @angular/* imports become no-op stand-ins; rxjs is the real one.
// Then, with stand-ins for the confirm, toast and case services that record what they are given:
// - for every status in the old CASE_TRANSITIONS and every transition of it, the old `runTransition` is called on a
//   case in that status and the options it hands `confirm.ask` are recorded (the dialog is answered "cancel");
// - the old `removeDocument` is called on two documents and its `confirm.ask` options are recorded;
// - the old `onFiles` is called with files of chosen sizes around the 10 MB limit and, for each file, whether it
//   was sent to `uploadDocument` (and with what) or refused with a toast (and which) is recorded.
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [refRoot, rxjsDir, tsDir, outDir, goldenPath] = process.argv.slice(2).map((p) => p && resolve(p));
if (!goldenPath) {
	console.error('usage: node build-golden.mjs <risc-lab> <node_modules with rxjs> <node_modules with typescript> <out dir> <golden.json>');
	process.exit(2);
}
const ts = createRequire(join(tsDir, 'noop.js'))('typescript');
const app = join(refRoot, 'src/app');
const entries = ['features/cases/case-detail.component.ts', 'core/utils/workflow.ts'];

// --- transpile the import graph (as RISC-47's golden) ----------------------------------------------------
const stubNames = new Map();
const done = new Set();
function sourceFor(spec, fromFile) {
	const base = resolve(dirname(fromFile), spec);
	if (existsSync(`${base}.ts`)) return `${base}.ts`;
	if (existsSync(base) && statSync(base).isDirectory() && existsSync(join(base, 'index.ts'))) return join(base, 'index.ts');
	throw new Error(`cannot resolve ${spec} from ${fromFile}`);
}
const outFor = (file) => join(outDir, relative(app, file)).replace(/\.ts$/, '.mjs');
const stubFile = (spec) => join(outDir, '__stubs__', `${spec.replace(/[@/]/g, '_')}.mjs`);
function esmOf(spec) {
	const pkg = JSON.parse(readFileSync(join(rxjsDir, 'rxjs/package.json'), 'utf8'));
	const sub = spec === 'rxjs' ? '.' : `./${spec.slice('rxjs/'.length)}`;
	const exp = pkg.exports[sub];
	const target = typeof exp === 'string' ? exp : exp.node ?? exp.es2015 ?? exp.default;
	const file = typeof target === 'string' ? target : target.import ?? target.default;
	return pathToFileURL(join(rxjsDir, 'rxjs', file)).href;
}
function emit(file) {
	if (done.has(file)) return;
	done.add(file);
	let js = ts.transpileModule(readFileSync(file, 'utf8'), {
		fileName: file,
		compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022, experimentalDecorators: true, emitDecoratorMetadata: false, useDefineForClassFields: false }
	}).outputText;
	const deps = [];
	js = js.replace(/(import|export)([^'";]*?from\s*)'([^']+)'/g, (whole, kw, mid, spec) => {
		if (spec.startsWith('.')) {
			const target = sourceFor(spec, file);
			deps.push(target);
			let rel = relative(dirname(outFor(file)), outFor(target));
			if (!rel.startsWith('.')) rel = `./${rel}`;
			return `${kw}${mid}'${rel}'`;
		}
		if (spec.startsWith('@angular/')) {
			const names = stubNames.get(spec) ?? new Set();
			for (const m of mid.matchAll(/([A-Za-z_$][\w$]*)(?:\s+as\s+[\w$]+)?\s*[,}]/g)) names.add(m[1]);
			stubNames.set(spec, names);
			let rel = relative(dirname(outFor(file)), stubFile(spec));
			if (!rel.startsWith('.')) rel = `./${rel}`;
			return `${kw}${mid}'${rel}'`;
		}
		if (spec.startsWith('rxjs')) return `${kw}${mid}'${esmOf(spec)}'`;
		throw new Error(`unexpected import ${spec} in ${file}`);
	});
	mkdirSync(dirname(outFor(file)), { recursive: true });
	writeFileSync(outFor(file), js);
	deps.forEach(emit);
}
entries.forEach((e) => emit(join(app, e)));
for (const [spec, names] of stubNames) {
	const body = [`// Stand-in for ${spec}: decorators do nothing; nothing else is used on the golden's path.`];
	body.push('const stub = () => function stand() { return function standIn() {}; };');
	for (const n of names) body.push(`export const ${n} = stub();`);
	mkdirSync(dirname(stubFile(spec)), { recursive: true });
	writeFileSync(stubFile(spec), `${body.join('\n')}\n`);
}

// --- run the old code -----------------------------------------------------------------------------------
const load = (rel) => import(pathToFileURL(join(outDir, rel)).href);
const { CaseDetailComponent } = await load('features/cases/case-detail.component.mjs');
const { CASE_TRANSITIONS } = await load('core/utils/workflow.mjs');
const { of } = await import(esmOf('rxjs'));

let asked = [];
let toasts = [];
let uploads = [];
const confirm = { ask: (o) => (asked.push(o), of({ confirmed: false })) };
const toast = { success: (title, message) => toasts.push({ kind: 'success', title, message }), error: (title, message) => toasts.push({ kind: 'error', title, message }) };
const caseService = { uploadDocument: (id, file) => (uploads.push({ id, file }), of({ id: `DOC-${uploads.length}`, name: file.name, size: file.size })) };
const component = () => new CaseDetailComponent(null, null, caseService, null, { users$: of([]) }, confirm, toast, { user: { role: 'admin' } });
const strip = (o) => JSON.parse(JSON.stringify(o)); // the options as a dialog receives them: undefined keys dropped

const CASE_IDS = ['CS-02051', 'CS-00007'];
const transitions = [];
for (const status of Object.keys(CASE_TRANSITIONS)) {
	for (const caseId of CASE_IDS) {
		for (const t of CASE_TRANSITIONS[status]) {
			const c = component();
			c.data = { id: caseId, status, notes: [], documents: [] };
			asked = [];
			c.runTransition(t);
			if (asked.length !== 1) throw new Error(`runTransition asked ${asked.length} times`);
			transitions.push({ caseId, status, transition: strip(t), options: strip(asked[0]) });
		}
	}
}

const removals = [];
for (const [caseId, doc] of [
	['CS-02051', { id: 'DOC-1', name: 'kyc-pack.pdf', size: 1000 }],
	['CS-00007', { id: 'DOC-9', name: 'Bank statement “March”.xlsx', size: 5 }]
]) {
	const c = component();
	c.data = { id: caseId, status: 'investigating', notes: [], documents: [doc] };
	asked = [];
	c.removeDocument(doc);
	removals.push({ caseId, doc, options: strip(asked[0]) });
}

const MB10 = 10 * 1024 * 1024;
const SIZES = [0, 1, MB10 - 1, MB10, MB10 + 1, 11 * 1024 * 1024, 50 * 1024 * 1024];
const uploadChecks = [];
for (const size of SIZES) {
	const c = component();
	c.data = { id: 'CS-02051', status: 'investigating', notes: [], documents: [] };
	toasts = [];
	uploads = [];
	const name = `evidence-${size}.bin`;
	c.onFiles([{ name, size }]);
	uploadChecks.push({
		name,
		size,
		sent: uploads.map((u) => u.file),
		refused: toasts.filter((t) => t.kind === 'error').map(({ title, message }) => ({ title, message }))
	});
}

const golden = {
	source: 'risc-lab cba2465: features/cases/case-detail.component.ts runTransition, removeDocument and onFiles over core/utils/workflow.ts CASE_TRANSITIONS, with recording stand-ins for ConfirmService, ToastService and CaseService',
	transitions,
	removals,
	uploads: uploadChecks
};
mkdirSync(dirname(goldenPath), { recursive: true });
writeFileSync(goldenPath, `${JSON.stringify(golden, null, '\t')}\n`);
console.log(`${transitions.length} transition dialogs, ${removals.length} removal dialogs, ${uploadChecks.length} upload checks -> ${goldenPath}`);
