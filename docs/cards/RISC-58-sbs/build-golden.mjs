// RISC-58 AC3: record what the old SAR filings list does, by running the old component itself (as RISC-51's
// docs/cards/RISC-51-sbs/build-golden.mjs does for the case list).
//
// Usage: node build-golden.mjs <risc-lab checkout at cba2465> <node_modules dir> <out dir> <golden.json>
//
// <node_modules dir> holds the reference's own versions (its package-lock.json): @angular/core, common, router,
// compiler and platform-browser 15.2.10, rxjs 7.8.2, zone.js 0.12.0 and typescript 4.9.5. Nothing is installed in
// the reference or in this repository; the card's scratch folder is the place for it:
//   npm i @angular/core@15.2.10 @angular/common@15.2.10 @angular/router@15.2.10 @angular/compiler@15.2.10 \
//     @angular/platform-browser@15.2.10 rxjs@7.8.2 zone.js@0.12.0 typescript@4.9.5
//
// It transpiles the reference's sar-list.component.ts, compliance.service.ts, seed.ts and everything they import
// (TypeScript's transpileModule, legacy decorators, no type metadata) into <out dir> as ES modules, with every
// @angular/* and rxjs import pointing at the REAL installed packages. No Angular code is stubbed. It builds a real
// Angular injector (Router with the router's location mocks, HttpClient with its testing backend, so a request is
// recorded and never sent) and creates the old SarListComponent by hand (new SarListComponent(route, router,
// sarService), with the real old SarService). For each input:
//   - an address: the router navigates to /sar<search>; ngOnInit runs; the golden records the old component's
//     `filters` (its `parse`), the count request (the first GET /api/sars) and the list request (the second), each
//     as the raw query string of `urlWithParams` (the old toParams over Angular's HttpParams) and its decoded
//     parameters in order.
//   - a filter change: from an address as above, it calls the old `update(patch)` (the patches the old template
//     makes: search submit and the search event, the Jurisdiction select, the status strip's toggle
//     `{ status: filters.status === s ? '' : s }`, the sort headers, the pagination) or `clear()`, waits for the
//     router, and records the address the router wrote; then the filters and list request on that address.
//   - the status counts: the old ngOnInit's count subscriber, fed a list of SARs through the testing backend
//     (the old seed's SARs and hand-made lists), and the component's `counts` read back.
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
const real = (spec) => pathToFileURL(require.resolve(spec)).href;
const version = (pkg) => JSON.parse(readFileSync(join(depsDir, pkg, 'package.json'), 'utf8')).version;
const app = join(refRoot, 'src/app');
const entries = ['features/sar/sar-list.component.ts', 'core/services/compliance.service.ts', 'core/mock/seed.ts', 'core/utils/workflow.ts'];
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0); // the clock RISC-47's and RISC-51's goldens used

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
await import(real('@angular/compiler'));
const core = await import(real('@angular/core'));
const { provideRouter, Router } = await import(real('@angular/router'));
const { DOCUMENT } = await import(real('@angular/common'));
const { provideLocationMocks } = await import(real('@angular/common/testing'));
const { provideHttpClient, HttpClient } = await import(real('@angular/common/http'));
const { provideHttpClientTesting, HttpTestingController } = await import(real('@angular/common/http/testing'));
const imp = (rel) => import(pathToFileURL(outFor(join(app, rel))).href);
const { SarListComponent, JURISDICTIONS } = await imp('features/sar/sar-list.component.ts');
const { SarService } = await imp('core/services/compliance.service.ts');
const { buildSeed } = await imp('core/mock/seed.ts');
const { SAR_STATUS_LABEL } = await imp('core/utils/workflow.ts');

const injector = core.createEnvironmentInjector(
	[
		{ provide: core.ɵINJECTOR_SCOPE, useValue: 'root' },
		{ provide: core.NgZone, useValue: new core.ɵNoopNgZone() },
		{ provide: DOCUMENT, useValue: { title: '' } },
		provideRouter([{ path: 'sar', children: [] }]),
		provideLocationMocks(),
		provideHttpClient(),
		provideHttpClientTesting()
	],
	core.platformCore().injector
);
const router = injector.get(Router);
const http = injector.get(HttpClient);
const backend = injector.get(HttpTestingController);
const sarService = new SarService(http);
const settle = async () => {
	for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
	if (router.getCurrentNavigation()) throw new Error('the router is still navigating');
};
const split = (url) => {
	const at = url.indexOf('?');
	const raw = at < 0 ? '' : url.slice(at + 1);
	return { path: at < 0 ? url : url.slice(0, at), raw, params: [...new URLSearchParams(raw)] };
};
/** The GET /api/sars requests sent and not cancelled, in order (with their test handles). */
function sent() {
	const reqs = backend.match(() => true);
	for (const r of reqs) {
		if (r.request.method !== 'GET' || r.request.url !== '/api/sars') throw new Error(`unexpected request ${r.request.method} ${r.request.url}`);
	}
	return reqs.filter((r) => !r.cancelled).map((r) => ({ req: r, ...split(r.request.urlWithParams) }));
}
const shape = (s) => ({ raw: s.raw, params: s.params });

/** The old component on /sar<search>: its filters, the count request and the list request ngOnInit sends. */
async function open(search) {
	await router.navigateByUrl(`/sar${search}`);
	await settle();
	backend.match(() => true);
	const comp = new SarListComponent(router.routerState.root.firstChild, router, sarService);
	comp.ngOnInit();
	const reqs = sent();
	if (reqs.length !== 2) throw new Error(`${search}: ${reqs.length} requests`);
	return { comp, reqs, filters: { ...comp.filters }, count: shape(reqs[0]), request: shape(reqs[1]) };
}

// --- inputs ----------------------------------------------------------------------------------------------
const ADDRESSES = [
	['defaults', ''],
	['search a SAR id', '?q=SAR-00501'],
	['search with a space (%20)', '?q=a%20b'],
	['search with a space (+ in the address)', '?q=a+b'],
	['search with a plus (%2B)', '?q=a%2Bb'],
	['search with an ampersand', '?q=a%26b'],
	['search with an equals sign', '?q=a%3Db'],
	['search with an at sign, a colon, a comma and a semicolon', '?q=a@b:c,d;e'],
	['search with unicode', '?q=M%C3%BCller'],
	['search empty', '?q='],
	...Object.keys(SAR_STATUS_LABEL).map((s) => [`status ${s}`, `?status=${s}`]),
	['status two at once (sent as written)', '?status=draft,in_review'],
	['status unknown (sent as written)', '?status=bogus'],
	['status empty', '?status='],
	['status repeated (first wins)', '?status=draft&status=filed'],
	...JURISDICTIONS.map((j) => [`jurisdiction ${j}`, `?jurisdiction=${encodeURIComponent(j)}`]),
	['sort amount', '?sort=amount'],
	['sort empty', '?sort='],
	['dir asc', '?dir=asc'],
	['dir ASC (not asc, so desc)', '?dir=ASC'],
	['dir desc written out', '?dir=desc'],
	['dir sideways (desc)', '?dir=sideways'],
	['dir empty (desc)', '?dir='],
	['page 3', '?page=3'],
	['page 0 (default)', '?page=0'],
	['page abc (default)', '?page=abc'],
	['page negative', '?page=-1'],
	['page fraction', '?page=2.5'],
	['page empty (default)', '?page='],
	['page with spaces', '?page=%204%20'],
	['page in hex', '?page=0x10'],
	['pageSize 50', '?pageSize=50'],
	['pageSize 10', '?pageSize=10'],
	['pageSize 0 (default)', '?pageSize=0'],
	['pageSize abc (default)', '?pageSize=abc'],
	['pageSize 1e2', '?pageSize=1e2'],
	['each default written out', '?q=&status=&jurisdiction=&sort=updatedAt&dir=desc&page=1&pageSize=20'],
	['an unknown key (ignored)', '?foo=bar'],
	['an unknown key beside a filter', '?foo=bar&status=draft'],
	['every filter', '?q=Acme&status=in_review&jurisdiction=NCA%20(UK)&sort=amount&dir=asc&page=2&pageSize=50'],
	['every filter in another order', '?pageSize=50&page=2&dir=asc&sort=amount&jurisdiction=NCA%20(UK)&status=in_review&q=Acme']
];

const FILTERED = '?q=Acme&status=in_review&jurisdiction=NCA%20(UK)&sort=amount&dir=asc&page=3&pageSize=50';
// [name, from address, patch | 'clear' | { toggle: status }]
const CHANGES = [
	['search a SAR id', '', { q: 'SAR-00501' }],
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
	['search cleared', '?q=SAR-00501&page=2', { q: '' }],
	['search from page 3 goes to page 1', '?page=3', { q: 'Acme' }],
	['search keeps the other filters', FILTERED, { q: 'Beta' }],
	...Object.keys(SAR_STATUS_LABEL).map((s) => [`status strip ${s} from the defaults`, '', { toggle: s }]),
	['status strip draft again clears it', '?status=draft', { toggle: 'draft' }],
	['status strip filed while draft is on', '?status=draft', { toggle: 'filed' }],
	['status strip from page 3 goes to page 1', '?status=draft&page=3', { toggle: 'approved' }],
	['status strip keeps the other filters', FILTERED, { toggle: 'in_review' }],
	...JURISDICTIONS.map((j) => [`jurisdiction ${j}`, '', { jurisdiction: j }]),
	['jurisdiction back to all', '?jurisdiction=NCA%20(UK)', { jurisdiction: '' }],
	['jurisdiction keeps the other filters, page back to 1', FILTERED, { jurisdiction: 'AUSTRAC (AU)' }],
	['sort a new column (desc first)', '', { sort: 'id', dir: 'desc' }],
	['sort the active column again (asc)', '', { sort: 'updatedAt', dir: 'asc' }],
	['sort back to the defaults', '?sort=amount&dir=asc', { sort: 'updatedAt', dir: 'desc' }],
	['sort keeps the other filters, page back to 1', FILTERED, { sort: 'customerName', dir: 'desc' }],
	['next page', '', { page: 2 }],
	['previous page back to 1', '?page=2', { page: 1 }],
	['next page from 3 with filters', FILTERED, { page: 4 }],
	['page size 50', '', { pageSize: 50 }],
	['page size 10 from page 3 goes to page 1', '?page=3', { pageSize: 10 }],
	['page size back to 20', '?pageSize=50', { pageSize: 20 }],
	['page size with dir ASC in the address (written back as the default, so left out)', '?dir=ASC&pageSize=50', { pageSize: 10 }],
	['an update that changes nothing', '', { page: 1 }],
	['an update drops an unknown key', '?foo=bar&status=draft', { page: 2 }],
	['clear every filter', FILTERED, 'clear'],
	['clear on the defaults', '', 'clear'],
	['clear drops page size and sort too', '?sort=amount&dir=asc&pageSize=50&page=2', 'clear'],
	['clear drops an unknown key', '?foo=bar&q=x', 'clear']
];

const addresses = [];
for (const [name, search] of ADDRESSES) {
	const { comp, filters, count, request } = await open(search);
	comp.ngOnDestroy();
	addresses.push({ name, search, filters, count, request });
}

const changes = [];
for (const [name, from, change] of CHANGES) {
	const { comp, filters: before } = await open(from);
	let action;
	let patch;
	if (change === 'clear') {
		action = 'clear';
		comp.clear();
	} else if (change.toggle) {
		action = 'toggle';
		// The status strip's (click) in the old template, word for word.
		patch = { status: comp.filters.status === change.toggle ? '' : change.toggle };
		comp.update(patch);
	} else {
		action = 'update';
		patch = change;
		comp.update(patch);
	}
	await settle();
	const live = sent().slice(); // the live component's own list request on the new address (none if unchanged)
	comp.ngOnDestroy();
	const address = split(router.url);
	if (address.path !== '/sar') throw new Error(`${name}: the router left /sar (${router.url})`);
	const search = address.raw ? `?${address.raw}` : '';
	const after = await open(search);
	after.comp.ngOnDestroy();
	if (live.length > 1) throw new Error(`${name}: ${live.length} live requests`);
	if (live.length === 1 && live[0].raw !== after.request.raw) throw new Error(`${name}: live request ${live[0].raw} differs from ${after.request.raw}`);
	changes.push({
		name,
		from,
		before,
		action,
		...(change.toggle ? { status: change.toggle } : {}),
		...(patch ? { patch } : {}),
		address: { raw: address.raw, params: address.params },
		filters: after.filters,
		request: after.request
	});
}

// --- the status counts ------------------------------------------------------------------------------------
const seed = buildSeed(NOW);
const mini = (status, n) => Array.from({ length: n }, (_, i) => ({ id: `SAR-${status}-${i}`, status }));
const COUNT_INPUTS = [
	['no SARs', []],
	['one draft', mini('draft', 1)],
	['three filed and one returned', [...mini('filed', 3), ...mini('rejected', 1)]],
	['every status once', Object.keys(SAR_STATUS_LABEL).flatMap((s) => mini(s, 1))],
	['an unknown status is counted too', [...mini('draft', 2), ...mini('bogus', 1)]],
	["the old seed's SARs", seed.sars.map((s) => ({ id: s.id, status: s.status }))]
];
const counts = [];
for (const [name, items] of COUNT_INPUTS) {
	const { comp, reqs } = await open('');
	const before = comp.counts;
	reqs[0].req.flush({ items, total: items.length, page: 1, pageSize: 1000 });
	reqs[1].req.flush({ items: [], total: 0, page: 1, pageSize: 20 });
	comp.ngOnDestroy();
	counts.push({ name, items: items.map((s) => ({ id: s.id, status: s.status })), before, counts: comp.counts });
}

const golden = {
	source: 'risc-lab cba2465, src/app/features/sar/sar-list.component.ts, run by docs/cards/RISC-58-sbs/build-golden.mjs',
	angular: { core: version('@angular/core'), common: version('@angular/common'), router: version('@angular/router'), rxjs: version('rxjs') },
	now: NOW,
	statuses: Object.keys(SAR_STATUS_LABEL),
	jurisdictions: [...JURISDICTIONS],
	addresses,
	changes,
	counts
};
backend.verify();
mkdirSync(dirname(goldenPath), { recursive: true });
writeFileSync(goldenPath, `${JSON.stringify(golden, null, '\t')}\n`);
console.log(`${addresses.length} addresses, ${changes.length} changes, ${counts.length} count inputs -> ${goldenPath}`);
