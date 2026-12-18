// RISC-47 AC4: record what the old case detail page's rules give, by running the old code itself.
//
// Usage: node build-golden.mjs <risc-lab checkout at cba2465> <node_modules with typescript and rxjs> <out dir> <golden.json>
//
// It transpiles the reference's case-detail.component.ts, workflow-stepper.component.ts, mock-api.ts,
// mock-db.service.ts and everything they import (TypeScript's own transpileModule, legacy decorators, no type
// metadata) into <out dir> as ES modules. @angular/* imports become no-op stand-ins (decorators that do nothing,
// classes that are never used on this path); rxjs is the real one. Then, for every case in the old seed
// (buildSeed with a fixed clock), it asks the old MockApi for GET /api/cases/:id, as the page did, sets the
// result as the old component's `data` and reads its getters `reached`, `tabs`, `counterparties`, `isActive`
// and, for each of the four roles and for no user, `transitions`; the old stepper's `current` for the case's
// status and `reached`; and the old `investigators$` over GET /api/users. The case fields those rules read are
// written beside the results, so the new rules can be run on the same input.
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [refRoot, depsDir, outDir, goldenPath] = process.argv.slice(2).map((p) => p && resolve(p));
if (!goldenPath) {
	console.error('usage: node build-golden.mjs <risc-lab> <node_modules dir> <out dir> <golden.json>');
	process.exit(2);
}
const require = createRequire(join(depsDir, 'noop.js'));
const ts = require('typescript');
const app = join(refRoot, 'src/app');
const entries = ['features/cases/case-detail.component.ts', 'features/cases/workflow-stepper.component.ts', 'core/mock/mock-api.ts', 'core/mock/mock-db.service.ts', 'core/mock/seed.ts'];

// --- transpile the import graph -------------------------------------------------------------------------
const stubNames = new Map(); // '@angular/core' -> Set of names
const done = new Set();
function sourceFor(spec, fromFile) {
	const base = resolve(dirname(fromFile), spec);
	if (existsSync(`${base}.ts`)) return `${base}.ts`;
	if (existsSync(base) && statSync(base).isDirectory() && existsSync(join(base, 'index.ts'))) return join(base, 'index.ts');
	throw new Error(`cannot resolve ${spec} from ${fromFile}`);
}
const outFor = (file) => join(outDir, relative(app, file)).replace(/\.ts$/, '.mjs');
function stubFile(spec) {
	return join(outDir, '__stubs__', `${spec.replace(/[@/]/g, '_')}.mjs`);
}
function emit(file) {
	if (done.has(file)) return;
	done.add(file);
	const src = readFileSync(file, 'utf8');
	let js = ts.transpileModule(src, {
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
		const real = pathToFileURL(require.resolve(spec)).href.replace(/\.js$/, '.js');
		return `${kw}${mid}'${spec.startsWith('rxjs') ? esmOf(spec) : real}'`;
	});
	mkdirSync(dirname(outFor(file)), { recursive: true });
	writeFileSync(outFor(file), js);
	deps.forEach(emit);
}
function esmOf(spec) {
	// rxjs 7 ships ES modules under dist/esm5 (package "exports" "import" condition); take the file Node would.
	const pkg = JSON.parse(readFileSync(join(depsDir, 'rxjs/package.json'), 'utf8'));
	const sub = spec === 'rxjs' ? '.' : `./${spec.slice('rxjs/'.length)}`;
	const exp = pkg.exports[sub];
	const target = typeof exp === 'string' ? exp : exp.node ?? exp.es2015 ?? exp.default;
	const file = typeof target === 'string' ? target : target.import ?? target.default;
	return pathToFileURL(join(depsDir, 'rxjs', file)).href;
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
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const load = (rel) => import(pathToFileURL(join(outDir, rel)).href);
const { CaseDetailComponent } = await load('features/cases/case-detail.component.mjs');
const { WorkflowStepperComponent } = await load('features/cases/workflow-stepper.component.mjs');
const { MockApi } = await load('core/mock/mock-api.mjs');
const { MockDbService } = await load('core/mock/mock-db.service.mjs');
const { buildSeed } = await load('core/mock/seed.mjs');
const { of, firstValueFrom } = await import(esmOf('rxjs'));

const NOW = Date.UTC(2026, 11, 9, 12, 0, 0); // fixed clock, as RISC-14's harness; no rule here reads the time
const db = new MockDbService();
db.settings = { ...db.settings, persist: false };
db.state = buildSeed(NOW);
const api = new MockApi(db);
const query = { get: () => null, has: () => false, keys: () => [] };
const admin = db.state.users.find((u) => u.role === 'admin' && u.active);
const token = `mock-token.${admin.id}.golden`;
const get = (path) => api.handle('GET', path, query, null, token).body;

const ROLES = ['analyst', 'investigator', 'compliance_officer', 'admin'];
const users = get('/api/users');
const component = (role) => new CaseDetailComponent(null, null, null, null, { users$: of(users) }, null, null, { user: role ? { role } : null });
const investigators = await firstValueFrom(component('admin').investigators$);

const cases = [];
for (const { id } of db.state.cases) {
	const detail = get(`/api/cases/${id}`);
	const c = component('admin');
	c.data = detail;
	const stepper = new WorkflowStepperComponent();
	stepper.status = detail.status;
	stepper.reached = c.reached;
	const transitions = {};
	for (const role of [...ROLES, null]) {
		const r = component(role);
		r.data = detail;
		transitions[role ?? 'none'] = r.transitions;
	}
	cases.push({
		id,
		input: {
			id: detail.id,
			status: detail.status,
			timeline: detail.timeline.map((e) => ({ message: e.message })),
			transactions: detail.transactions.map((t) => ({ id: t.id, counterparty: t.counterparty, counterpartyCountry: t.counterpartyCountry, amount: t.amount })),
			notes: detail.notes.map((n) => ({ id: n.id })),
			documents: detail.documents.map((d) => ({ id: d.id }))
		},
		reached: c.reached,
		stepIndex: stepper.current,
		tabs: c.tabs,
		counterparties: c.counterparties,
		isActive: c.isActive,
		transitions
	});
}

const golden = {
	source: 'risc-lab cba2465: features/cases/case-detail.component.ts getters, workflow-stepper.component.ts current, over core/mock/mock-api.ts GET /api/cases/:id and GET /api/users, seed built at 2026-12-09T12:00:00Z',
	roles: ROLES,
	users: users.map((u) => ({ id: u.id, name: u.name, role: u.role, active: u.active })),
	investigators: investigators.map((u) => u.id),
	cases
};
mkdirSync(dirname(goldenPath), { recursive: true });
writeFileSync(goldenPath, `${JSON.stringify(golden, null, '\t')}\n`);
console.log(`${cases.length} cases, ${golden.users.length} users, ${golden.investigators.length} investigators -> ${goldenPath}`);
