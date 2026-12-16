// Transpile the reference's ui components, pipes and the data they use to plain ES modules, Angular stubbed
// (RISC-27's way). Nothing but the Angular decorators, the model imports and the animation import changes.
// Usage, from the repository root after npm ci: node docs/cards/RISC-28-sbs/build-ref.mjs <path to risc-lab>
// It reads the reference read-only and writes to docs/cards/RISC-28-sbs/out/ (git-ignored).
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);
const reference = process.argv[2];
if (!reference) throw new Error('give the path of the risc-lab working copy');
const ANGULAR = [
	'const Component = () => (c) => c; const Pipe = () => (c) => c; const Directive = () => (c) => c;',
	'const Input = () => () => {}; const Output = () => () => {}; const HostBinding = () => () => {}; const HostListener = () => () => {};',
	'const ChangeDetectionStrategy = { OnPush: 0 };',
	'class EventEmitter { constructor() { this.emitted = []; } emit(v) { this.emitted.push(v); } }'
].join(' ');
const files = ['shared/components/ui.components.ts', 'shared/pipes/pipes.ts', 'core/mock/reference-data.ts', 'core/utils/workflow.ts'];
for (const f of files) {
	const original = readFileSync(join(reference, 'src/app', f), 'utf8');
	let src = original.replace(/^import .*from '@angular\/core';$/m, ANGULAR);
	src = src.replace(/^import \{[^}]*\} from '(\.\.\/)+(core\/)?models';$/m, '');
	src = src.replace(/^import \{ fade \} from '\.\.\/animations';$/m, 'const fade = null;');
	src = src.replace(/from '(\.\.?\/[^']+)'/g, "from '$1.mjs'");
	const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, experimentalDecorators: true, useDefineForClassFields: false } });
	const dest = join(root, 'out', f.replace(/\.ts$/, '.mjs'));
	mkdirSync(dirname(dest), { recursive: true });
	writeFileSync(dest, out.outputText);
	console.log(f, 'sha256', createHash('sha256').update(original).digest('hex'));
}
console.log('built', files.length);
