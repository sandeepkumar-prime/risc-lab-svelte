// Tess's mutants of RISC-48 (each undoes or loosens one old rule), run one at a time against the card's unit specs.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const ROOT = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/mut';
const LOG = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/mutants.log';
const PAGE = 'src/routes/(app)/cases/[id]/+page.svelte';
const RULES = 'src/routes/(app)/cases/[id]/case-detail.ts';
const M = [
	['M1 10 MB limit loosened to refuse at the limit', RULES, 'file.size > MAX_UPLOAD', 'file.size >= MAX_UPLOAD'],
	['M2 close transitions not marked danger', RULES, "danger: t.to === 'closed'", 'danger: false'],
	['M3 comment never required', RULES, 'commentRequired: t.requiresComment,', 'commentRequired: false,'],
	['M4 transitions ignore busy', PAGE, 'disabled={!t.allowed || busy}', 'disabled={!t.allowed}'],
	['M5 Draft SAR does not set busy', PAGE, '\t\tbusy = true;', '\t\t'],
	['M6 Team queue sends "" instead of null', PAGE, '{ assigneeId: assigneeId || null }', '{ assigneeId: assigneeId }'],
	['M7 upload sends the file type too', PAGE, '{ name: f.name, size: f.size }', '{ name: f.name, size: f.size, type: f.type }'],
	['M8 notes writable on a closed case', PAGE, 'readonly={!isActive}', 'readonly={false}'],
	['M9 summary Edit on a closed case', PAGE, '{#if isActive && !editingSummary}', '{#if !editingSummary}'],
	['M10 Draft SAR enabled on a closed case', PAGE, 'disabled={!isActive || busy} onclick={draftSar}', 'disabled={busy} onclick={draftSar}'],
	['M11 investigator select enabled on a closed case', PAGE, "value={data.assigneeId || ''} disabled={!isActive}", "value={data.assigneeId || ''} disabled={false}"],
	['M12 failed Draft SAR leaves busy set', PAGE, '() => (busy = false)', '() => {}'],
	['M13 every role allowed every transition', RULES, 'allowed: canTransition(t, role)', 'allowed: true'],
	['M14 note busy never set', PAGE, '\t\tnoteBusy = true;', '\t\t'],
	['M15 failed note leaves busy set', PAGE, '() => (noteBusy = false)', '() => {}'],
	['M16 priority select enabled on a closed case', PAGE, 'value={data.priority} disabled={!isActive}', 'value={data.priority} disabled={false}']
];
const only = process.argv[2];
for (const [name, file, search, replace] of M) {
	if (only && !name.startsWith(only + ' ')) continue;
	const path = `${ROOT}/${file}`;
	const orig = readFileSync(path, 'utf8');
	const n = orig.split(search).length - 1;
	if (n !== 1) {
		appendFileSync(LOG, `${name}: INCONCLUSIVE, search found ${n} times\n`);
		continue;
	}
	writeFileSync(path, orig.replace(search, replace));
	const r = spawnSync('npx', ['vitest', '--run', 'src/acceptance/risc-48'], { cwd: ROOT, encoding: 'utf8', timeout: 600000 });
	writeFileSync(path, orig);
	const outp = (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*m/g, '');
	const failed = [...new Set([...outp.matchAll(/FAIL .*?> ([^\n]*AC\d[^\n]*)/g)].map((m) => m[1].split(' > ').pop()))];
	const tests = /Tests\s+([^\n]+)/.exec(outp)?.[1];
	appendFileSync(LOG, `${name}: ${failed.length ? 'KILLED' : 'SURVIVED'} (${tests})\n${failed.map((f) => '    ' + f).join('\n')}\n`);
}
