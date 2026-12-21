// node apply.mjs M7|M23 : apply one blind mutant in the mut clone (restore with git checkout HEAD -- src)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/mut';
const PAGE = 'src/routes/(app)/cases/[id]/+page.svelte';
const M = { M7: [PAGE, /size:\s*([\w.]+)\.size/g, 'size: 0'], M23: [PAGE, /noteBusy\s*=\s*true/g, 'noteBusy = false'] };
const [f, re, rep] = M[process.argv[2]];
const p = join(ROOT, f);
const src = readFileSync(p, 'utf8');
console.log('hits', (src.match(re) || []).length);
writeFileSync(p, src.replace(re, rep));
