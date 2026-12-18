// RISC-51 AC3 and AC4: record what the old case list page does, by running the old component itself.
//
// Usage: node build-golden.mjs <risc-lab checkout at cba2465> <node_modules dir> <out dir> <golden.json>
//
// <node_modules dir> holds the reference's own versions (its package-lock.json): @angular/core, common, router,
// compiler and platform-browser 15.2.10, rxjs 7.8.2, zone.js 0.12.0 and typescript 4.9.5. Nothing is installed in
// the reference or in this repository; the card's scratch folder is the place for it:
//   npm i @angular/core@15.2.10 @angular/common@15.2.10 @angular/router@15.2.10 @angular/compiler@15.2.10 \
//     @angular/platform-browser@15.2.10 rxjs@7.8.2 zone.js@0.12.0 typescript@4.9.5
//
// It transpiles the reference's case-list.component.ts, seed.ts and everything they import (TypeScript's own
// transpileModule, legacy decorators, no type metadata) into <out dir> as ES modules, with every @angular/* and rxjs
// import pointing at the REAL installed packages (one copy each, shared with this script). No Angular code is
// stubbed. Then it builds a real Angular injector (Router with provideRouter and the router's location mocks,
// HttpClient with its testing backend, so a request is recorded and never sent), and creates the old
// CaseListComponent by hand (new CaseListComponent(route, router, caseService, refData), with the real old
// CaseService and ReferenceDataService). For each input:
//   - an address: the router navigates to /cases<search>; ngOnInit runs; the golden records the old component's
//     `filters` (its `parse`), and the list request HttpClient was asked for: the raw query string of
//     `urlWithParams` (the old toParams over Angular's HttpParams / HttpUrlEncodingCodec) and its decoded
//     parameters in order, read with URLSearchParams.
//   - a filter change: from an address as above, it calls the old `update(patch)` (the patches the old template
//     makes) or `clearFilters()`, waits for the router, and records the address the router wrote (raw and decoded
//     with URLSearchParams, in order); then the filters and the list request the old component makes on that
//     address, as for an address (and checks they are the request the live component sent, when it sent one).
// For AC4: the old `boardColumns`, `isOverdue` (Date.now fixed to NOW) over the old seed's cases and a table of
// statuses and due dates, `column(status)` over the old seed's cases, `users$` over GET /api/users answered with
// the old seed's users (the old mock's GET /api/users returns state.users as is) and over a table of one user per
// role, active and not, and the roles of the "New case" link's *appHasRole in case-list.component.html.
// The output is the same bytes on every run: no clock, no randomness (the seed is built with NOW).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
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
const real = (spec) => pathToFileURL(require.resolve(spec)).href; // one resolution for this script and the old code
const version = (pkg) => JSON.parse(readFileSync(join(depsDir, pkg, 'package.json'), 'utf8')).version;
const app = join(refRoot, 'src/app');
// The services are written by hand into the constructor below (with no type metadata, the component's import of
// them is a type only), so they are entries of their own.
const entries = ['features/cases/case-list.component.ts', 'core/services/case.service.ts', 'core/services/reference-data.service.ts', 'core/mock/seed.ts'];
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0); // the clock RISC-47's golden used; the seed is built with it

// --- transpile the import graph, Angular and rxjs left real -----------------------------------------------
const done = new Set();
function sourceFor(spec, fromFile) {
	const base = resolve(dirname(fromFile), spec);
	if (existsSync(`${base}.ts`)) return `${base}.ts`;
	if (existsSync(base) && statSync(base).isDirectory() && existsSync(join(base, 'index.ts'))) return join(base, 'index.ts');
	throw new Error(`cannot resolve ${spec} from ${fromFile}`);
}
const outFor = (file) => join(outDir, relative(app, file)).replace(/\.ts$/, '.mjs');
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
		return `${kw}${mid}'${real(spec)}'`;
	});
	mkdirSync(dirname(outFor(file)), { recursive: true });
	writeFileSync(outFor(file), js);
	deps.forEach(emit);
}
entries.forEach((e) => emit(join(app, e)));

// --- a real Angular injector: Router (location mocks), HttpClient (testing backend) ------------------------
await import(real('@angular/compiler')); // JIT, for the partially compiled Angular packages
const core = await import(real('@angular/core'));
const { provideRouter, Router } = await import(real('@angular/router'));
const { DOCUMENT } = await import(real('@angular/common'));
const { provideLocationMocks } = await import(real('@angular/common/testing'));
const { provideHttpClient, HttpClient } = await import(real('@angular/common/http'));
const { provideHttpClientTesting, HttpTestingController } = await import(real('@angular/common/http/testing'));
const { CaseListComponent } = await import(pathToFileURL(outFor(join(app, 'features/cases/case-list.component.ts'))).href);
const { CaseService } = await import(pathToFileURL(outFor(join(app, 'core/services/case.service.ts'))).href);
const { ReferenceDataService } = await import(pathToFileURL(outFor(join(app, 'core/services/reference-data.service.ts'))).href);
const { buildSeed } = await import(pathToFileURL(outFor(join(app, 'core/mock/seed.ts'))).href);

const injector = core.createEnvironmentInjector(
	[
		{ provide: core.ɵINJECTOR_SCOPE, useValue: 'root' },
		{ provide: core.NgZone, useValue: new core.ɵNoopNgZone() },
		{ provide: DOCUMENT, useValue: { title: '' } }, // the router's title strategy sets document.title; nothing else reads it
		provideRouter([{ path: 'cases', children: [] }]),
		provideLocationMocks(),
		provideHttpClient(),
		provideHttpClientTesting()
	],
	core.platformCore().injector
);
const router = injector.get(Router);
const http = injector.get(HttpClient);
const backend = injector.get(HttpTestingController);
const caseService = new CaseService(http);
const settle = async () => {
	for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
	if (router.getCurrentNavigation()) throw new Error('the router is still navigating');
};
const split = (url) => {
	const at = url.indexOf('?');
	const raw = at < 0 ? '' : url.slice(at + 1);
	return { path: at < 0 ? url : url.slice(0, at), raw, params: [...new URLSearchParams(raw)] };
};
function listRequests() {
	const reqs = backend.match(() => true);
	for (const r of reqs) {
		if (r.request.method !== 'GET' || r.request.url !== '/api/cases') throw new Error(`unexpected request ${r.request.method} ${r.request.url}`);
	}
	return reqs.filter((r) => !r.cancelled).map((r) => split(r.request.urlWithParams));
}

/** The old component on /cases<search>: its filters and the list request ngOnInit sends. */
async function open(search) {
	await router.navigateByUrl(`/cases${search}`);
	await settle();
	backend.match(() => true);
	const comp = new CaseListComponent(router.routerState.root.firstChild, router, caseService, new ReferenceDataService(http));
	comp.ngOnInit();
	const sent = listRequests();
	if (sent.length !== 1) throw new Error(`${search}: ${sent.length} list requests`);
	if (sent[0].path !== '/api/cases') throw new Error(`${search}: path ${sent[0].path}`);
	return { comp, filters: { ...comp.filters }, request: { raw: sent[0].raw, params: sent[0].params } };
}

// --- AC3 inputs ------------------------------------------------------------------------------------------
const ADDRESSES = [
	['defaults', ''],
	['search by case ID', '?q=CS-02051'],
	['status open', '?status=open'],
	['status investigating', '?status=investigating'],
	['status pending_review', '?status=pending_review'],
	['status escalated', '?status=escalated'],
	['status sar_filed', '?status=sar_filed'],
	['status closed', '?status=closed'],
	['status all (no status sent)', '?status=all'],
	['status active written out', '?status=active'],
	['status empty', '?status='],
	['status repeated (first wins)', '?status=open&status=closed'],
	['priority', '?priority=high'],
	['type', '?type=aml'],
	['assignee me', '?assignee=me'],
	['assignee unassigned', '?assignee=unassigned'],
	['assignee a user', '?assignee=U004'],
	['overdue', '?overdue=true'],
	['overdue other value', '?overdue=yes'],
	['sort and dir', '?sort=dueAt&dir=asc'],
	['dir alone', '?dir=asc'],
	['dir desc written out', '?dir=desc'],
	['dir not asc or desc (taken as written)', '?dir=sideways'],
	['sort empty', '?sort='],
	['dir empty', '?dir='],
	['page 3', '?page=3'],
	['page 0', '?page=0'],
	['page negative', '?page=-1'],
	['page fraction', '?page=2.5'],
	['page not a number', '?page=abc'],
	['page empty', '?page='],
	['page with spaces', '?page=%204%20'],
	['page in hex', '?page=0x10'],
	['pageSize 50', '?pageSize=50'],
	['pageSize 0', '?pageSize=0'],
	['pageSize not a number', '?pageSize=abc'],
	['pageSize 1e2', '?pageSize=1e2'],
	['board view', '?view=board'],
	['board view with a status, page and size (board sends active, 1, 200)', '?view=board&status=closed&page=4&pageSize=10'],
	['board view with status all', '?view=board&status=all'],
	['board view with every filter', '?q=fraud&view=board&priority=critical&type=fraud&assignee=me&overdue=true&sort=priority&dir=asc'],
	['table view written out', '?view=table'],
	['view in capitals (not board)', '?view=BOARD'],
	['view unknown', '?view=list'],
	['q with a space (%20)', '?q=a%20b'],
	['q with a space (+ in the address)', '?q=a+b'],
	['q with a plus (%2B)', '?q=a%2Bb'],
	['q with an ampersand', '?q=a%26b'],
	['q with an equals sign', '?q=a%3Db'],
	['q with a raw equals sign', '?q=a=b'],
	['q with an at sign', '?q=a@b'],
	['q with a colon', '?q=a:b'],
	['q with a slash and a question mark', '?q=a/b?c'],
	['q with a comma and a semicolon', '?q=a,b;c'],
	['q with a dollar sign', '?q=%24100'],
	['q with a percent sign', '?q=100%25'],
	['q with a hash', '?q=a%23b'],
	['q with unicode', '?q=M%C3%BCller%20%E6%97%A5%E6%9C%AC'],
	['q with an emoji', '?q=%F0%9F%94%8D'],
	['q only spaces', '?q=%20%20'],
	['q empty', '?q='],
	['unknown parameter ignored', '?foo=bar&q=x'],
	['every filter', '?q=CS-0&status=investigating&priority=high&type=aml&assignee=unassigned&overdue=true&sort=totalAmount&dir=asc&page=2&pageSize=50'],
	['every filter in another order', '?pageSize=50&page=2&dir=asc&sort=totalAmount&overdue=true&assignee=unassigned&type=aml&priority=high&status=investigating&q=CS-0']
];

// [name, from address, patch | 'clear']: the patches the old template makes (view buttons, search submit and the
// search event, the Status, Case type, Priority and Assignee selects, the Overdue box, the sort headers, the
// pagination's page and page size), and "Clear filters".
const FILTERED = '?q=CS-0&status=investigating&priority=high&type=aml&assignee=unassigned&overdue=true&sort=totalAmount&dir=asc&page=3&pageSize=50';
const BOARD = '?q=fraud&view=board&priority=critical&type=fraud&assignee=me&overdue=true';
const CHANGES = [
	['view board from defaults', '', { view: 'board' }],
	['view table from the board', '?view=board', { view: 'table' }],
	['view board keeps filters, page back to 1', FILTERED, { view: 'board' }],
	['view table from a filtered board', BOARD, { view: 'table' }],
	['view board when already on the board', '?view=board', { view: 'board' }],
	['search a case ID', '', { q: 'CS-02051' }],
	['search with a space', '', { q: 'a b' }],
	['search with a plus', '', { q: 'a+b' }],
	['search with a plus and a space', '', { q: 'a+ b' }],
	['search with an ampersand and an equals sign', '', { q: 'a&b=c' }],
	['search with an at sign and a colon', '', { q: 'x@y:z' }],
	['search with a comma, a semicolon and a dollar sign', '', { q: 'a,b;c$d' }],
	['search with a slash, question mark and hash', '', { q: 'a/b?c#d' }],
	['search with a percent sign', '', { q: '100%' }],
	['search with unicode', '', { q: 'Müller 日本' }],
	['search with only spaces', '', { q: '  ' }],
	['search cleared', '?q=CS-02051&page=2', { q: '' }],
	['search from page 3 goes to page 1', '?page=3', { q: 'fraud' }],
	['search on the board', '?view=board', { q: 'fraud' }],
	['status open', '', { status: 'open' }],
	['status investigating', '', { status: 'investigating' }],
	['status pending_review', '', { status: 'pending_review' }],
	['status escalated', '', { status: 'escalated' }],
	['status sar_filed', '', { status: 'sar_filed' }],
	['status closed', '', { status: 'closed' }],
	['status all', '', { status: 'all' }],
	['status back to active', '?status=closed', { status: 'active' }],
	['status from an empty status', '?status=', { status: 'open' }],
	['type aml', '', { type: 'aml' }],
	['type fraud', '', { type: 'fraud' }],
	['type sanctions', '', { type: 'sanctions' }],
	['type kyc', '', { type: 'kyc' }],
	['type back to all', '?type=kyc', { type: '' }],
	['priority critical', '', { priority: 'critical' }],
	['priority high', '', { priority: 'high' }],
	['priority medium', '', { priority: 'medium' }],
	['priority low', '', { priority: 'low' }],
	['priority back to any', '?priority=low', { priority: '' }],
	['assignee me', '', { assignee: 'me' }],
	['assignee unassigned', '', { assignee: 'unassigned' }],
	['assignee a user', '', { assignee: 'U004' }],
	['assignee back to anyone', '?assignee=me', { assignee: '' }],
	['overdue on', '', { overdue: 'true' }],
	['overdue off', '?overdue=true', { overdue: '' }],
	['overdue on from another value', '?overdue=yes', { overdue: 'true' }],
	['sort a new column (desc first)', '', { sort: 'id', dir: 'desc' }],
	['sort the active column again (asc)', '', { sort: 'updatedAt', dir: 'asc' }],
	['sort back to the defaults', '?sort=dueAt&dir=asc', { sort: 'updatedAt', dir: 'desc' }],
	['sort keeps other filters, page back to 1', FILTERED, { sort: 'priority', dir: 'desc' }],
	['sort with a dir not asc or desc in the address', '?dir=sideways', { sort: 'customerName', dir: 'desc' }],
	['next page', '', { page: 2 }],
	['previous page back to 1', '?page=2', { page: 1 }],
	['next page from 3 with filters', FILTERED, { page: 4 }],
	['next page keeps a dir not asc or desc', '?dir=sideways&page=2', { page: 3 }],
	['page size 50', '', { pageSize: 50 }],
	['page size 10 from page 3 goes to page 1', '?page=3', { pageSize: 10 }],
	['page size back to 20', '?pageSize=50', { pageSize: 20 }],
	['an update that changes nothing', '', { page: 1 }],
	['clear filters in the table view', FILTERED, 'clear'],
	['clear filters in the board view', BOARD, 'clear'],
	['clear filters on the defaults', '', 'clear'],
	['clear filters on the board alone', '?view=board', 'clear'],
	['clear filters with status all', '?status=all&q=zzz', 'clear']
];

const addresses = [];
for (const [name, search] of ADDRESSES) {
	const { comp, filters, request } = await open(search);
	comp.ngOnDestroy();
	addresses.push({ name, search, filters, request });
}

const changes = [];
for (const [name, from, patch] of CHANGES) {
	const { comp, filters: before } = await open(from);
	if (patch === 'clear') comp.clearFilters();
	else comp.update(patch);
	await settle();
	const live = listRequests(); // what the live component sent after the router moved (none when the address did not change)
	comp.ngOnDestroy();
	const address = split(router.url);
	if (address.path !== '/cases') throw new Error(`${name}: the router left /cases (${router.url})`);
	const search = address.raw ? `?${address.raw}` : '';
	const after = await open(search);
	after.comp.ngOnDestroy();
	if (live.length > 1) throw new Error(`${name}: ${live.length} live requests`);
	if (live.length === 1 && live[0].raw !== after.request.raw) throw new Error(`${name}: live request ${live[0].raw} differs from ${after.request.raw}`);
	if (live.length === 0 && search !== from) throw new Error(`${name}: the address changed but no request was sent`);
	changes.push({
		name,
		from,
		before,
		...(patch === 'clear' ? { action: 'clearFilters' } : { action: 'update', patch }),
		address: { raw: address.raw, params: address.params },
		filters: after.filters,
		request: after.request
	});
}

// --- AC4 -------------------------------------------------------------------------------------------------
const seed = buildSeed(NOW);
const { comp } = await open('');
comp.ngOnDestroy();
const realNow = Date.now;
Date.now = () => NOW;
const overdueOf = (c) => comp.isOverdue(c);
const STATUSES = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed', 'closed'];
const DUES = [
	['a day before now', new Date(NOW - 86_400_000).toISOString()],
	['a millisecond before now', new Date(NOW - 1).toISOString()],
	['now', new Date(NOW).toISOString()],
	['a millisecond after now', new Date(NOW + 1).toISOString()],
	['a day after now', new Date(NOW + 86_400_000).toISOString()],
	['not a date', 'not a date']
];
const overdueTable = STATUSES.flatMap((status) => DUES.map(([when, dueAt]) => ({ name: `${status}, due ${when}`, input: { status, dueAt }, overdue: overdueOf({ status, dueAt }) })));
const overdueSeed = seed.cases.map((c) => ({ id: c.id, input: { status: c.status, dueAt: c.dueAt }, overdue: overdueOf(c) }));
Date.now = realNow;

comp.result = { items: seed.cases, total: seed.cases.length, page: 1, pageSize: 200 };
const columns = Object.fromEntries([...comp.boardColumns, 'sar_filed', 'closed', 'unknown'].map((s) => [s, comp.column(s).map((c) => c.id)]));
comp.result = null;
const emptyColumn = comp.column('open').map((c) => c.id);

async function assigneeChoices(users) {
	const refData = new ReferenceDataService(http);
	const c = new CaseListComponent(router.routerState.root.firstChild, router, caseService, refData);
	let got;
	c.users$.subscribe((u) => (got = u));
	const [req] = backend.match((r) => r.url === '/api/users');
	if (!req) throw new Error('users$ did not ask GET /api/users');
	req.flush(users);
	if (!got) throw new Error('users$ gave nothing');
	return got.map((u) => u.id);
}
const ROLES = ['analyst', 'investigator', 'compliance_officer', 'admin'];
const roleTable = ROLES.flatMap((role) => [true, false].map((active) => ({ id: `${role}-${active ? 'active' : 'inactive'}`, name: `${role} ${active}`, email: `${role}.${active}@example.test`, role, active })));

const html = readFileSync(join(app, 'features/cases/case-list.component.html'), 'utf8');
const newCase = /<a \*appHasRole="\[([^\]]*)\]"[^>]*routerLink="new"[^>]*>[\s\S]*?New case<\/a>/.exec(html);
if (!newCase) throw new Error('no "New case" link with *appHasRole in the old html');
const newCaseRoles = [...newCase[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

const golden = {
	source: 'risc-lab cba2465, src/app/features/cases/case-list.component.{ts,html}, run by docs/cards/RISC-51-sbs/build-golden.mjs',
	angular: { core: version('@angular/core'), common: version('@angular/common'), router: version('@angular/router'), rxjs: version('rxjs') },
	now: NOW,
	addresses,
	changes,
	rules: {
		boardColumns: [...comp.boardColumns],
		newCaseRoles,
		overdue: { table: overdueTable, seed: overdueSeed },
		columns: { items: seed.cases.map((c) => ({ id: c.id, status: c.status })), byStatus: columns, empty: emptyColumn },
		users: seed.users.map((u) => ({ id: u.id, role: u.role, active: u.active })),
		assigneeOptions: await assigneeChoices(seed.users),
		roleTable,
		roleTableOptions: await assigneeChoices(roleTable)
	}
};
backend.verify();
mkdirSync(dirname(goldenPath), { recursive: true });
writeFileSync(goldenPath, `${JSON.stringify(golden, null, '\t')}\n`);
console.log(`${addresses.length} addresses, ${changes.length} changes, ${overdueTable.length + overdueSeed.length} overdue inputs, ${seed.users.length} users -> ${goldenPath}`);
