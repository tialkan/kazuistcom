/**
 * Lets plain `node` run Kazu's own source. The gateway's error classes use constructor parameter properties, which
 * Node's type stripping refuses, so TypeScript files are turned into JavaScript by the `typescript` package that the
 * repository already has. Import this file first; import the sources with `await import(...)` after it.
 */
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

registerHooks({
  load(url, context, nextLoad) {
    if (!/^file:.*\/(?:packages|apps)\/.*\.ts$/.test(url)) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2023,
        verbatimModuleSyntax: true,
      },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
