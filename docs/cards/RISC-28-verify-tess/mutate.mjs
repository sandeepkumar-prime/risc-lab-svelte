// Tess, RISC-28 Verify: sensitivity check on a reference port. Runs inside the container in /work.
// node mutate.mjs <port dir> <out file>
import { readFileSync, writeFileSync, copyFileSync, rmSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const [, , portDir, outFile] = process.argv;
const L = 'src/lib/';
const files = {
	badge: `${L}components/Badge.svelte`, timeline: `${L}components/Timeline.svelte`, notes: `${L}components/Notes.svelte`,
	hasRole: `${L}components/HasRole.svelte`, load: `${L}load-state.svelte.ts`, format: `${L}format.ts`
};
const log = (s) => { appendFileSync(outFile, s + '\n'); console.log(s); };
function run(cmd) {
	try { return { ok: true, out: execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }) }; }
	catch (e) { return { ok: false, out: String(e.stdout) + String(e.stderr) }; }
}
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
function failedTests(out) {
	const names = new Set();
	for (const line of strip(out).split('\n')) {
		const m = line.match(/^\s*(?:×|✗|FAIL)\s+(.*)$/);
		if (m) names.add(m[1].replace(/\s+\d+ms$/, '').trim().slice(0, 140));
	}
	return [...names];
}
const TESTS = 'npx vitest --run src/acceptance/risc-28';
// The port.
const mainFormat = readFileSync('/main-format.ts', 'utf8');
const portFormat = mainFormat + readFileSync(`${portDir}/format-tail.ts`, 'utf8');
function installPort() {
	for (const k of ['badge', 'timeline', 'notes', 'hasRole']) copyFileSync(`${portDir}/${files[k].split('/').pop()}`, files[k]);
	copyFileSync(`${portDir}/load-state.svelte.ts`, files.load);
	writeFileSync(files.format, portFormat);
}
installPort();
const base = run(TESTS);
log(`BASELINE port: ${base.ok ? 'all pass' : 'FAILED ' + JSON.stringify(failedTests(base.out))}`);
if (!base.ok) writeFileSync(outFile + '.baseline.log', strip(base.out));
const mutants = [
	['AC1 dash for empty input', 'format', "if (!code) return '—'; /*M:dash*/", "if (!code) return ''; /*M:dash*/"],
	['AC1 unknown code gives a dash, not the code', 'format', '?.name ?? code; /*M:fallback*/', "?.name ?? '—'; /*M:fallback*/"],
	['AC1 code matched case-blind', 'format', 'c.code === code)', 'c.code === code.toUpperCase())'],
	['AC2 toneOverride ignored', 'badge', 'toneOverride || TONES', 'TONES'],
	['AC2 unknown value tone info', 'badge', "|| 'neutral'); /*M:tone*/", "|| 'info'); /*M:tone*/"],
	['AC2 dot always drawn', 'badge', '{#if dot /*M:dot*/}', '{#if true /*M:dot*/}'],
	['AC2 label ignored', 'badge', '{label || statusLabel(value, kind) /*M:label*/}', '{statusLabel(value, kind) /*M:label*/}'],
	['AC3 oldest first', 'timeline', 'b.at.localeCompare(a.at)', 'a.at.localeCompare(b.at)'],
	['AC3 unknown type icon alert', 'timeline', "?? 'info'; /*M:icon*/", "?? 'alert'; /*M:icon*/"],
	['AC3 date in UTC, not local', 'format', 'd.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}', 'd.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}'],
	['AC3 minutes from UTC (half-hour zones)', 'format', 'p(d.getMinutes())', 'p(d.getUTCMinutes())'],
	['AC3 12-hour clock', 'format', 'p(d.getHours())', 'p(d.getHours() % 12 || 12)'],
	['AC3 meta separator', 'timeline', '{e.actor} · {dateTime(e.at)}', '{e.actor} - {dateTime(e.at)}'],
	['AC4 oldest first', 'notes', 'b.createdAt.localeCompare(a.createdAt)', 'a.createdAt.localeCompare(b.createdAt)'],
	['AC4 text not trimmed', 'notes', 'onadd?.(draft.trim()); /*M:trim*/', 'onadd?.(draft); /*M:trim*/'],
	['AC4 box not cleared', 'notes', "draft = ''; /*M:clear*/", '/*M:clear*/'],
	['AC4 form shown when read-only', 'notes', '{#if !readonly /*M:ro*/}', '{#if true /*M:ro*/}'],
	['AC4 busy does not disable', 'notes', '|| busy /*M:busy*/', '/*M:busy*/'],
	['AC4 limit 200', 'notes', 'maxlength="2000"', 'maxlength="200"'],
	['AC4 saving text', 'notes', "'Saving…'", "'Saving...'"],
	['AC4 empty message', 'notes', 'title="No notes yet"', 'title="No notes"'],
	['AC4 blank text enables', 'notes', 'disabled={!draft.trim() ||', 'disabled={!draft ||'],
	['AC4 counter counts trimmed text', 'notes', '{draft.length}/2000', '{draft.trim().length}/2000'],
	['AC5 does not follow sign-in', 'hasRole', 'const user = $derived(auth.user); /*M:react*/', 'const user = auth.user; /*M:react*/'],
	['AC5 alternative never shown', 'hasRole', '{:else if fallback /*M:else*/}', '{:else if false /*M:else*/}'],
	['AC5 signed-out sees content', 'hasRole', '!!user && roles.includes(user.role)', '!user || roles.includes(user.role)'],
	['AC5 empty list shows content', 'hasRole', '!!user && roles.includes(user.role)', '!!user && (roles.length === 0 || roles.includes(user.role))'],
	['AC6 starts not loading', 'load', '({ loading: true }); /*M:init*/', '({ loading: false }); /*M:init*/'],
	['AC6 raw error message', 'load', 'error: errorMessage(err) }) /*M:err*/', 'error: String((err as any)?.message ?? err) }) /*M:err*/'],
	['AC6 data dropped when falsy', 'load', '(data) => (current = { loading: false, data })', '(data) => (current = data ? { loading: false, data } : { loading: false })']
];
for (const [name, key, from, to] of mutants.filter((m) => !process.argv[4] || m[0].includes(process.argv[4]))) {
	if (process.argv[4] && false) break;
	const f = files[key];
	const orig = readFileSync(f, 'utf8');
	if (!orig.includes(from)) { log(`INCONCLUSIVE ${name}: recipe did not apply`); continue; }
	writeFileSync(f, orig.split(from).join(to));
	const r = run(TESTS);
	const failed = failedTests(r.out);
	const crit = name.split(' ')[0];
	const own = failed.filter((t) => t.includes(crit));
	log(`${r.ok ? 'SURVIVED' : own.length ? 'KILLED' : 'FAILED-OTHER'} ${name}${failed.length ? ' :: ' + failed.slice(0, 4).join(' | ') + (failed.length > 4 ? ` (+${failed.length - 4})` : '') : ''}`);
	writeFileSync(f, orig);
}
// Undo the change: the new modules gone.
for (const k of ['badge', 'timeline', 'notes', 'hasRole', 'load']) rmSync(files[k]);
writeFileSync(files.format, mainFormat);
const undo = run(TESTS);
log(`${undo.ok ? 'SURVIVED' : 'KILLED'} undo the change (new modules removed, format.ts as on main): ${failedTests(undo.out).length} failing lines`);
installPort();
// AC7: npm run check.
const chk0 = run('npm run check'); writeFileSync(outFile + '.check0.log', strip(chk0.out));
log(`AC7 check on the port: ${chk0.ok ? 'pass' : 'FAIL'} ${strip(chk0.out).match(/svelte-check found [^\n]*/)?.[0] ?? ''}`);
const b = readFileSync(files.badge, 'utf8');
writeFileSync(files.badge, b.replace('</script>', "\tconst wrong: number = 'x';\n</script>"));
const chk1 = run('npm run check');
log(`${chk1.ok ? 'SURVIVED' : 'KILLED'} AC7 a type error in Badge: ${strip(chk1.out).match(/svelte-check found [^\n]*/)?.[0] ?? ''}`);
writeFileSync(files.badge, b + '\n<img src="x.png">\n');
const chk2 = run('npm run check');
log(`${chk2.ok ? 'SURVIVED' : 'KILLED'} AC7 a warning only (img without alt) in Badge: ${strip(chk2.out).match(/svelte-check found [^\n]*/)?.[0] ?? ''}`);
writeFileSync(files.badge, b);
// AC8: an existing test changed, a recorded side-by-side file changed.
const ac8 = 'node --test tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs';
const a0 = run(ac8);
log(`AC8 baseline: ${a0.ok ? 'pass' : 'FAIL'}`);
for (const [name, f] of [['an existing unit test changed', 'src/lib/format.spec.ts'], ['an existing e2e test changed', 'e2e/home.spec.ts'], ['the RISC-14 record changed', 'docs/cards/RISC-14-sbs/golden-ref.json'], ['the RISC-28 badge record changed', 'docs/cards/RISC-28-sbs/golden-ref.json']]) {
	const o = readFileSync(f, 'utf8');
	writeFileSync(f, f.endsWith('.json') ? o.replace(/"[^"]*"\s*:\s*"([^"]*)"/, (m) => m.replace(/:\s*"/, ': "X')) : o + '\n// tess\n');
	const r = run(ac8);
	log(`${r.ok ? 'SURVIVED' : 'KILLED'} AC8 ${name}`);
	writeFileSync(f, o);
}
log('END');
