// Tess, RISC-28 Verify: old against new, per zone and per output. Prints a short summary.
import { readFileSync, existsSync } from 'node:fs';
const [, , outDir, tag] = process.argv;
const zones = ['UTC', 'Pacific_Kiritimati', 'America_New_York', 'Australia_Adelaide', 'Asia_Kolkata', 'America_St_Johns', 'Europe_London'];
function parse(file) {
	const txt = readFileSync(file, 'utf8');
	const parts = {};
	for (const m of txt.matchAll(/SBS\|([^|]+)\|(\d+)\|(\d+)\|([A-Za-z0-9+/=]+)/g)) {
		(parts[m[1]] ??= { n: +m[3], c: {} }).c[+m[2]] = m[4];
	}
	const out = {};
	for (const [k, v] of Object.entries(parts)) {
		const b64 = Array.from({ length: v.n }, (_, i) => v.c[i]).join('');
		out[k] = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
	}
	return out;
}
// Mask: empty text nodes (Svelte's block anchors; Angular uses comments, already dropped). They draw nothing.
let emptyText = 0;
// With ACCEPTED=1, also the groups the person accepted as markup only (RISC-Q58 item 2) and whitespace-only text
// between elements (checked separately to draw nothing under the app's stylesheet), counted per group.
const acc = { wsText: 0, ngClass: 0, novalidate: 0, iconName: 0, emptyStateAttrs: 0, buttonTrim: 0 };
process.on('exit', () => (process.argv[4] === "accepted") && console.log(`accepted masks applied: ${JSON.stringify(acc)}`));
function accepted(v, parent) {
	if (Array.isArray(v)) return v.filter((x) => !(x && x.x !== undefined && /^\s+$/.test(x.x) && parent !== 'textarea' && ++acc.wsText)).map((x) => accepted(x, parent));
	if (v && typeof v === 'object' && v.t) {
		const a = { ...v.a };
		if (a.class) { const k = a.class.split(' ').filter((c) => !/^ng-(pristine|dirty|valid|invalid|touched|untouched)$/.test(c) || !++acc.ngClass); a.class = k.join(' '); }
		if (v.t === 'form' && 'novalidate' in a) { delete a.novalidate; acc.novalidate++; }
		if (v.t === 'app-icon' && 'name' in a) { delete a.name; acc.iconName++; }
		if (v.t === 'app-empty-state') for (const k of ['icon', 'title', 'message']) if (k in a) { delete a[k]; acc.emptyStateAttrs++; }
		let c = accepted(v.c, v.t);
		if (v.t === 'button') c = c.map((x) => (x.x !== undefined && x.x !== x.x.trimEnd() ? (acc.buttonTrim++, { x: x.x.trimEnd() }) : x));
		return { ...v, a, c };
	}
	if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, accepted(x, parent)]));
	return v;
}
function dropEmpty(v) {
	if ((process.argv[4] === "accepted") && !dropEmpty.inner) { dropEmpty.inner = true; const r = accepted(dropEmpty(v)); dropEmpty.inner = false; return r; }
	if (Array.isArray(v)) return v.filter((x) => !(x && typeof x === 'object' && x.x === '' && Object.keys(x).length === 1 && ++emptyText)).map(dropEmpty);
	if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dropEmpty(x)]));
	return v;
}
process.on('exit', () => console.log(`masked empty text nodes: ${emptyText}`));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function firstDiff(a, b, path = '') {
	if (eq(a, b)) return null;
	if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return `${path}: old ${JSON.stringify(a)?.slice(0, 160)} | new ${JSON.stringify(b)?.slice(0, 160)}`;
	const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
	for (const k of keys) {
		const d = firstDiff(a[k], b[k], `${path}/${k}`);
		if (d) return d;
	}
	return `${path}: shape`;
}
// Every difference, not only the first, for one pair of DOM trees.
function allDiffs(a, b, path = '', acc = []) {
	if (eq(a, b)) return acc;
	if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) {
		acc.push(`${path}: old ${JSON.stringify(a)?.slice(0, 120)} | new ${JSON.stringify(b)?.slice(0, 120)}`);
		return acc;
	}
	if (Array.isArray(a) && a.length !== b.length) {
		acc.push(`${path}: length old ${a.length} new ${b.length}: old ${JSON.stringify(a).slice(0, 200)} | new ${JSON.stringify(b).slice(0, 200)}`);
		return acc;
	}
	for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) allDiffs(a[k], b[k], `${path}/${k}`, acc);
	return acc;
}
const summary = {};
for (const z of zones) {
	const of = `${outDir}/old-${z}.log`, nf = `${outDir}/new-${tag}-${z}.log`;
	if (!existsSync(of) || !existsSync(nf)) { console.log(`${z}: missing log`); continue; }
	const o = parse(of), n = parse(nf);
	console.log(`== ${z}: old env ${JSON.stringify(o.env)} new env ${JSON.stringify(n.env)}; keys old ${Object.keys(o).length} new ${Object.keys(n).length}`);
	const report = (k, oldv, newv) => {
		if (oldv === undefined || newv === undefined) { console.log(`  ${k}: MISSING old=${oldv !== undefined} new=${newv !== undefined}`); return; }
		const ds = allDiffs(dropEmpty(oldv), dropEmpty(newv), k);
		summary[`${z}|${k}`] = ds.length;
		console.log(`  ${k}: ${ds.length ? ds.length + ' differences' : 'same'}`);
		for (const d of ds.slice(0, Number(process.argv[5] ?? 6))) console.log(`    ${d}`);
	};
	report('country', o.country, n.country);
	report('dateTime', o.dateTime, n.dateTime);
	report('badge', o.badge, n.badge);
	if (n.badgeHosts) {
		const odd = n.badgeHosts.filter(([attrs, count]) => attrs === 'no host' || attrs.length || count !== 1).length;
		console.log(`  badge host: ${odd} cases with no host, host attributes or more than one root`);
	}
	if (o.timeline && n.timeline) {
		report('timeline', Object.fromEntries(Object.entries(o.timeline).map(([k, v]) => [k, v])), Object.fromEntries(Object.entries(n.timeline).map(([k, v]) => [k, { dom: v.dom, inputKept: v.inputKept }])));
	}
	report('notesLists', o.notesLists, n.notesLists);
	report('notesForm', o.notesForm, n.notesForm);
	if (n.notesNavigated) console.log('  notes: the page navigated on submit');
	report('hasRole', o.hasRole, n.hasRole);
	report('loadState', o.loadState, n.loadState);
	if (n.masked) console.log(`  masked svelte classes: ${JSON.stringify(n.masked)}`);
	if (z === 'UTC') console.log(`  counts: countries ${o.country?.length}, dates ${Object.keys(o.dateTime ?? {}).length}, badges ${o.badge?.length}, timelines ${Object.keys(o.timeline ?? {}).length}, note views ${Object.keys(o.notesLists ?? {}).length}, form steps ${o.notesForm?.length}, role cases ${Object.keys(o.hasRole ?? {}).length}, load states ${o.loadState?.length}`);
}
