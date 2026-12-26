import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

/**
 * Every endpoint reads its body through src/server/body.ts, which stops at a limit. This asks the type checker, not the
 * variable names, so a handler that reads a request on its own fails here whatever it calls it.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readers = new Set(['json', 'text', 'formData', 'arrayBuffer', 'blob', 'bytes', 'body', 'clone']);
const reader = 'src/server/body.ts';

function program(extra: Record<string, string> = {}) {
  const config = ts.getParsedCommandLineOfConfigFile(
    join(root, 'tsconfig.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => {
        throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'));
      },
    },
  );
  if (!config) throw new Error('tsconfig.json not read');
  const own = config.fileNames.filter(
    (f) => /\/src\//.test(f) && !/\.test\.tsx?$|\/__tests__\/|\/test\//.test(f),
  );
  const host = ts.createCompilerHost(config.options);
  const added = new Map(Object.entries(extra).map(([f, text]) => [join(root, f), text]));
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (f) => added.has(f) || fileExists(f);
  host.readFile = (f) => added.get(f) ?? readFile(f);
  host.getSourceFile = (f, o, ...rest) => {
    const text = added.get(f);
    return text === undefined ? getSourceFile(f, o, ...rest) : ts.createSourceFile(f, text, o);
  };
  return ts.createProgram(
    [...own, ...added.keys()],
    { ...config.options, noEmit: true, incremental: false },
    host,
  );
}

/** `file: member` for every use of a body member on a value whose type is Request or NextRequest. */
function directReads(p: ts.Program): string[] {
  const checker = p.getTypeChecker();
  const isRequest = (node: ts.Node) => {
    const type = checker.getTypeAtLocation(node);
    const parts = type.isUnionOrIntersection() ? type.types : [type];
    return parts.some((t) => {
      const symbols = [
        t.getSymbol(),
        ...(t.isClassOrInterface() ? checker.getBaseTypes(t).map((b) => b.getSymbol()) : []),
      ];
      return symbols.some((s) => s?.name === 'Request' || s?.name === 'NextRequest');
    });
  };
  const found: string[] = [];
  for (const file of p.getSourceFiles()) {
    const name = relative(root, file.fileName);
    if (!name.startsWith('src/') || name === reader) continue;
    const visit = (node: ts.Node): void => {
      if (ts.isPropertyAccessExpression(node) && readers.has(node.name.text) && isRequest(node.expression))
        found.push(`${name}: ${node.name.text}`);
      if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression))
        if (readers.has(node.argumentExpression.text) && isRequest(node.expression))
          found.push(`${name}: ${node.argumentExpression.text}`);
      if (ts.isObjectBindingPattern(node) && isRequest(node))
        for (const e of node.elements) {
          const key = (e.propertyName ?? e.name).getText(file);
          if (readers.has(key)) found.push(`${name}: ${key}`);
        }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return found;
}

it('no server file reads a request body except server/body.ts', { timeout: 180_000 }, () => {
  const probe = 'src/app/api/v1/deneme/route.ts';
  const found = directReads(
    program({
      [probe]: `import type { NextRequest } from 'next/server';
export const POST = async (gelen: Request) => Response.json(await gelen.json());
export const PUT = async (n: NextRequest) => new Response(await n.text());
export const PATCH = async ({ body }: Request) => new Response(body);
export const DELETE = async (r: Request) => new Response(r['body']);
export const other = async (r: Response) => r.json();
`,
    }),
  );
  // The probe shows that the check sees a new endpoint; nothing else may be on the list.
  expect(found.filter((f) => f.startsWith(probe)).map((f) => f.split(': ')[1])).toEqual([
    'json',
    'text',
    'body',
    'body',
  ]);
  expect(found.filter((f) => !f.startsWith(probe))).toEqual([
    // Asks whether there is a body at all; readForm reads it.
    'src/app/yazma/_sunucu/uclar.ts: body',
  ]);
});
