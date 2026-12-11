// Turn the reference's LoadingService into a plain module, changing nothing but the Angular decorator.
// Usage: node build-ref.mjs <path to risc-lab> <output folder>
// Writes <output>/loading.service.ref.ts: the reference file minus `import { Injectable }` and `@Injectable(...)`.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [ref, out] = process.argv.slice(2);
if (!ref || !out) {
  console.error('usage: node build-ref.mjs <path to risc-lab> <output folder>');
  process.exit(2);
}
const src = readFileSync(join(ref, 'src/app/core/services/loading.service.ts'), 'utf8');
const kept = src
  .split(/\r?\n/)
  .filter(line => !/^import \{ Injectable \} from '@angular\/core';$/.test(line) && !/^@Injectable\(/.test(line));
if (kept.length !== src.split(/\r?\n/).length - 2) throw new Error('reference file is not the expected shape');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'loading.service.ref.ts'), kept.join('\n'));
console.log('reference sha256', createHash('sha256').update(src).digest('hex'));
