import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = new URL('.', import.meta.url);
const require = createRequire(import.meta.url);
const ts = require('../work/node_modules/typescript');

const STUBS = {
  '@angular/core': new URL('./stubs/angular-core.ts', here).href,
  '@angular/common/http': new URL('./stubs/angular-http.ts', here).href,
};

export async function resolve(specifier, context, next) {
  if (STUBS[specifier]) return { url: STUBS[specifier], shortCircuit: true };
  if ((specifier.startsWith('.') || specifier.startsWith('/')) && context.parentURL && !/\.(m?js|json|ts)$/.test(specifier)) {
    const base = new URL(specifier, context.parentURL);
    for (const cand of [base.href + '.ts', base.href + '/index.ts']) {
      if (existsSync(fileURLToPath(cand))) return { url: cand, shortCircuit: true };
    }
  }
  if (specifier === 'rxjs' || specifier.startsWith('rxjs/')) {
    return next(specifier, { ...context, parentURL: pathToFileURL(fileURLToPath(new URL('./package.json', here))).href });
  }
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url.endsWith('.ts')) {
    const src = readFileSync(fileURLToPath(url), 'utf8');
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        experimentalDecorators: true,
        useDefineForClassFields: false,
        verbatimModuleSyntax: false,
      },
      fileName: fileURLToPath(url),
    });
    return { format: 'module', source: out.outputText, shortCircuit: true };
  }
  return next(url, context);
}
