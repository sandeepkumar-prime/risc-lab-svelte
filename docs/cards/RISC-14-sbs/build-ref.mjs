// Transpile the reference's pipes (and their two data files) to plain ES modules, with Angular's @Pipe stubbed.
// Usage, from the repository root after npm ci: node docs/cards/RISC-14-sbs/build-ref.mjs <path to risc-lab>
// It reads the reference read-only and writes to docs/cards/RISC-14-sbs/out/ (git-ignored by .gitignore beside it).
import ts from 'typescript';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);
const reference = process.argv[2];
if (!reference) throw new Error('give the path of the risc-lab working copy');
const files = ['shared/pipes/pipes.ts', 'core/mock/reference-data.ts', 'core/utils/workflow.ts'];
for (const f of files) {
  let src = readFileSync(join(reference, 'src/app', f), 'utf8');
  src = src.replace(/^import .*from '@angular\/core';$/m, "const Pipe = () => (c) => c;");
  src = src.replace(/^import \{[^}]*\} from '\.\.\/models';$/m, '');
  src = src.replace(/from '(\.\.?\/[^']+)'/g, "from '$1.mjs'");
  const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, experimentalDecorators: true } });
  const dest = join(root, 'out', f.replace(/\.ts$/, '.mjs'));
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, out.outputText);
}
console.log('built', files.length);
