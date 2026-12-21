// Blind mutants: each is a regex edit on a changed file, applied in the mut clone; the card's unit specs run; the
// file is restored with git. Only the match count and the test verdict are printed, never the source lines.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/mut';
const LOG = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/mutants.log';
const PAGE = 'src/routes/(app)/cases/[id]/+page.svelte';
const CD = 'src/routes/(app)/cases/[id]/case-detail.ts';
const CASES = 'src/lib/core/services/cases.ts';
const SARS = 'src/lib/core/services/sars.ts';

const M = [
	['M1 upload limit raised by one byte', [CD, PAGE], /10 \* 1024 \* 1024/g, '(10 * 1024 * 1024 + 1)'],
	['M2 upload check > becomes >=', [CD, PAGE], />(\s*)MAX_UPLOAD/g, '>=$1MAX_UPLOAD'],
	['M3 comment never required', [CD, PAGE], /commentRequired:\s*[^,}\n]+/g, 'commentRequired: false'],
	['M4 no danger style on confirm', [CD, PAGE], /danger:\s*[^,}\n]+/g, 'danger: false'],
	['M5 busy never set', [CD, PAGE], /busy\s*=\s*true/g, 'busy = false'],
	['M6 team queue sends empty string', [CD, PAGE], /\|\|\s*null/g, "|| ''"],
	['M7 upload sends size 0', [CD, PAGE, CASES], /size:\s*([\w.]+)\.size/g, 'size: 0'],
	['M8 closed check swapped to sar_filed', [CD, PAGE], /!==\s*'closed'/g, "!== 'sar_filed'"],
	['M9 optional comment label', [CD, PAGE], /'Comment \(optional\)'/g, "'Comment'"],
	['M10 Case updated toast text', [CD, PAGE], /'Case updated'/g, "'Case saved'"],
	['M11 transition title not the label', [CD, PAGE], /title:\s*t\.label/g, "title: 'Confirm'"],
	['M12 first quote mark in transition message', [CD, PAGE], /“/g, '"'],
	['M13 Investigator updated toast', [CD, PAGE], /'Investigator updated'/g, "'Assigned'"],
	['M14 Summary saved toast', [CD, PAGE], /'Summary saved'/g, "'Saved'"],
	['M15 Evidence uploaded toast', [CD, PAGE], /'Evidence uploaded'/g, "'Uploaded'"],
	['M16 SAR draft toast', [CD, PAGE], /'SAR draft created'/g, "'SAR created'"],
	['M17 remove dialog confirm label', [CD, PAGE], /confirmLabel:\s*'Remove'/g, "confirmLabel: 'Delete'"],
	['M18 cases service: method PATCH to PUT', [CASES], /'PATCH'/g, "'PUT'"],
	['M19 cases service: method POST to PUT', [CASES], /'POST'/g, "'PUT'"],
	['M20 sars service: method POST to PUT', [SARS], /'POST'/g, "'PUT'"],
	['M21 cases service: DELETE to POST', [CASES], /'DELETE'/g, "'POST'"],
	['M22 file too large toast', [CD, PAGE], /'File too large'/g, "'Too large'"],
	['M23 noteBusy never set', [CD, PAGE], /noteBusy\s*=\s*true/g, 'noteBusy = false']
];

const only = process.argv.slice(2);
for (const [name, files, re, rep] of M) {
	if (only.length && !only.some((o) => name.startsWith(o + ' '))) continue;
	let hits = 0;
	for (const f of files) {
		const p = join(ROOT, f);
		const src = readFileSync(p, 'utf8');
		const n = (src.match(re) || []).length;
		if (n) { writeFileSync(p, src.replace(re, rep)); hits += n; }
	}
	let verdict, failed = '';
	if (!hits) verdict = 'NOT-APPLIED';
	else {
		const r = spawnSync('node', [join(ROOT, 'node_modules/vitest/vitest.mjs'), '--run', '--root', ROOT, 'src/acceptance/risc-48'], { encoding: 'utf8', timeout: 600000 });
		const outp = (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*m/g, '');
		const m = outp.match(/Tests\s+(.*)/);
		failed = [...new Set([...outp.matchAll(/(?:×|FAIL)\s+.*?(AC\d[^\n]{0,110})/g)].map((x) => x[1].trim()))].slice(0, 4).join(' | ');
		verdict = r.status === 0 ? 'SURVIVED' : 'KILLED';
		verdict += ' (' + (m ? m[1].trim() : 'no summary') + ')';
	}
	execFileSync('git', ['-C', ROOT, 'checkout', 'HEAD', '--', 'src']);
	const line = `${name}\thits=${hits}\t${verdict}\t${failed}`;
	console.log(line);
	appendFileSync(LOG, line + '\n');
}
