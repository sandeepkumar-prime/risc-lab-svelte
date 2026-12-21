// My own mutants of the change, each applied alone to the copy, then the card's unit specs run. node mutants.mjs [id]
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

const R = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/mut';
const CD = 'src/routes/(app)/cases/[id]/case-detail.ts';
const PG = 'src/routes/(app)/cases/[id]/+page.svelte';
const CS = 'src/lib/core/services/cases.ts';
const M = [
	{ id: 'M2', what: '10 MB check loosened by one byte (> to >=)', file: CD, s: 'file.size > MAX_UPLOAD', r: 'file.size >= MAX_UPLOAD' },
	{ id: 'M3', what: 'close dialogs lose danger', file: CD, s: "danger: t.to === 'closed'", r: 'danger: false' },
	{ id: 'M4', what: 'comment never required', file: CD, s: 'commentRequired: t.requiresComment,', r: 'commentRequired: false,' },
	{ id: 'M5', what: 'Team queue sends "" not null', file: PG, s: 'assigneeId: assigneeId || null', r: 'assigneeId: assigneeId' },
	{ id: 'M6', what: 'Investigator select enabled on closed cases', file: PG, s: "value={data.assigneeId || ''} disabled={!isActive}", r: "value={data.assigneeId || ''} disabled={false}" },
	{ id: 'M7', what: 'Draft SAR enabled on closed cases', file: PG, s: 'disabled={!isActive || busy} onclick={draftSar}', r: 'disabled={busy} onclick={draftSar}' },
	{ id: 'M8', what: 'locked transitions enabled', file: PG, s: 'disabled={!t.allowed || busy}', r: 'disabled={busy}' },
	{ id: 'M9', what: 'upload sends an extra field', file: CS, s: '`/api/cases/${id}/documents`, file)', r: '`/api/cases/${id}/documents`, { ...file, type: "x" })' },
	{ id: 'M10', what: 'Draft SAR does not set busy', file: PG, s: '		busy = true;', r: '		busy = false;' },
	{ id: 'M11', what: 'removal dialog not danger', file: CD, s: "confirmLabel: 'Remove', danger: true", r: "confirmLabel: 'Remove', danger: false" },
	{ id: 'M12', what: 'transition message keeps the underscore', file: CD, s: "t.to.replace('_', ' ')", r: 't.to' }
];
const only = process.argv[2];
const results = [];
for (const m of M) {
	if (only && m.id !== only) continue;
	const p = `${R}/${m.file}`;
	const orig = readFileSync(p, 'utf8');
	const n = orig.split(m.s).length - 1;
	if (n !== 1) {
		results.push({ ...m, verdict: `INCONCLUSIVE (pattern found ${n} times)` });
		continue;
	}
	writeFileSync(p, orig.replace(m.s, m.r));
	const run = spawnSync('npx', ['vitest', '--run', 'src/acceptance/risc-48'], { cwd: R, encoding: 'utf8', timeout: 600000 });
	writeFileSync(p, orig);
	const outp = (run.stdout || '') + (run.stderr || '');
	writeFileSync(`${R}/../mutant-${m.id}.log`, outp);
	const failed = [...new Set([...outp.matchAll(/(?:×|✗|FAIL)\s+.*?(AC\d [^\n]*?)(?:\s+\d+ms)?$/gm)].map((x) => x[1].replace(/\x1b\[[0-9;]*m/g, '').trim()))];
	const summary = (outp.match(/Tests\s+.*$/m) || [''])[0].replace(/\x1b\[[0-9;]*m/g, '');
	results.push({ id: m.id, what: m.what, file: m.file, search: m.s, replace: m.r, exit: run.status, summary, verdict: run.status === 0 ? 'SURVIVED' : failed.length ? 'KILLED' : 'FAILED-OTHER', failed: failed.slice(0, 6) });
	console.log(m.id, results.at(-1).verdict, summary);
}
execFileSync('git', ['-C', R, 'diff', '--exit-code']);
writeFileSync(`${R}/../mutants${only ? '-' + only : ''}.json`, JSON.stringify(results, null, 1));
