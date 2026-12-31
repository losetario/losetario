// Los bloques de código escritos a mano en las páginas, compilados.
//
// Casi todo el código del sitio es un archivo real de src/examples/, que se
// dibuja y se prueba. Quedan unos pocos bloques escritos dentro del .mdx:
// una línea suelta, un fragmento. Nadie los corría, así que podían quedar
// viejos sin que nada fallara.
//
//   .mdx ──► bloques ts y tsx ──► un archivo virtual por bloque ──► TypeScript
//             (menos los "dist/…", que ya compara reference-api.test.ts)
//
// Un fragmento no trae sus imports ni sus variables. La prueba le presta lo
// que le falta (PREAMBLE) y nada más: si el bloque nombra algo que la
// librería no exporta, o lo usa mal, la compilación falla con su página y
// su línea.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const DOCS = new URL("..", import.meta.url).pathname;
const PAGES = join(DOCS, "src/content/docs");

/** Lo que un fragmento puede dar por sabido: nombres de la librería y tres variables. */
const LENT = ["TileSvg", "TileArt", "detailFor", "cssVariables", "DAY", "NIGHT", "tileById", "tileUid"];
const DECLARED = ["declare const t: import('losetario').BaseTile;", "declare const turn: import('losetario').Turn;", "declare const uid: string;"];

type Fence = { page: string; line: number; lang: "ts" | "tsx"; code: string };

function pagesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pagesIn(path);
    return entry.name.endsWith(".mdx") ? [path] : [];
  });
}

/** Los bloques ts y tsx de una página, con la línea donde empiezan. */
export function fencesOf(page: string, text: string): Fence[] {
  const fences: Fence[] = [];
  const pattern = /^`{3}(tsx?)([^\n]*)\n([\s\S]*?)^`{3}/gm;
  for (const match of text.matchAll(pattern)) {
    if (match[2].includes('title="dist/')) continue;
    fences.push({ page, line: text.slice(0, match.index).split("\n").length, lang: match[1] as "ts" | "tsx", code: match[3] });
  }
  return fences;
}

/** El bloque hecho módulo: con lo que le falta prestado y, si es JSX suelto, envuelto. */
export function moduleOf(code: string): string {
  const imported = new Set([...code.matchAll(/import\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(",").map((name) => name.replace(/^\s*type\s+/, "").trim())));
  const missing = LENT.filter((name) => !imported.has(name));
  const body = code.trimStart().startsWith("<") ? `export const fragment = (\n${code}\n);` : code;
  return [`import { ${missing.join(", ")} } from "losetario";`, ...DECLARED, `void [${missing.join(", ")}, t, turn, uid];`, body, "export {};"].join("\n");
}

const fences = pagesIn(PAGES).flatMap((path) => fencesOf(relative(PAGES, path), readFileSync(path, "utf8")));

/** Compila todos los bloques de una vez y devuelve los errores, por archivo virtual. */
function compile(): Map<string, string[]> {
  const virtual = new Map<string, string>();
  fences.forEach((fence, i) => virtual.set(join(DOCS, `vallas/${i}.${fence.lang === "tsx" ? "tsx" : "ts"}`), moduleOf(fence.code)));
  // El «./App» que importa el main.tsx de la guía de Vite.
  virtual.set(join(DOCS, "vallas/App.tsx"), "export default function App() { return null; }");

  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const onDisk = { fileExists: host.fileExists, readFile: host.readFile, getSourceFile: host.getSourceFile, directoryExists: host.directoryExists };
  // La carpeta vallas/ no existe en disco: sin esto, TypeScript no busca «./App» ahí.
  host.directoryExists = (name) => name === join(DOCS, "vallas") || (onDisk.directoryExists?.(name) ?? true);
  host.fileExists = (name) => virtual.has(name) || onDisk.fileExists(name);
  host.readFile = (name) => virtual.get(name) ?? onDisk.readFile(name);
  host.getSourceFile = (name, version, ...rest) => (virtual.has(name) ? ts.createSourceFile(name, virtual.get(name)!, version, true) : onDisk.getSourceFile(name, version, ...rest));

  const program = ts.createProgram([...virtual.keys()], options, host);
  const errors = new Map<string, string[]>();
  for (const diagnostic of ts.getPreEmitDiagnostics(program)) {
    const name = diagnostic.file?.fileName ?? "(sin archivo)";
    errors.set(name, [...(errors.get(name) ?? []), ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")]);
  }
  return errors;
}

describe("los bloques de código escritos a mano compilan", () => {
  const errors = compile();

  it("hay bloques que revisar, y ninguno queda sin revisar", () => {
    // Si este número baja a 0, la búsqueda dejó de encontrar los bloques.
    expect(fences.length).toBeGreaterThanOrEqual(9);
    expect([...errors.keys()].filter((name) => !name.includes("/vallas/"))).toEqual([]);
  });

  fences.forEach((fence, i) => {
    it(`${fence.page}:${fence.line}`, () => {
      const name = join(DOCS, `vallas/${i}.${fence.lang === "tsx" ? "tsx" : "ts"}`);
      expect(errors.get(name) ?? [], fence.code).toEqual([]);
    });
  });

  it("un bloque que usa mal la librería sí falla", () => {
    // La prueba de la prueba: el mismo camino, con un error a propósito.
    const bad = moduleOf('<TileSvg t={t} uid="d" size="grande" />');
    const name = join(DOCS, "vallas/mal.tsx");
    const options: ts.CompilerOptions = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, strict: true, noEmit: true, skipLibCheck: true, types: [] };
    const host = ts.createCompilerHost(options);
    const read = host.getSourceFile;
    const exists = host.fileExists;
    host.fileExists = (file) => file === name || exists(file);
    host.getSourceFile = (file, version, ...rest) => (file === name ? ts.createSourceFile(file, bad, version, true) : read(file, version, ...rest));
    const found = ts.getPreEmitDiagnostics(ts.createProgram([name], options, host)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
    expect(found.join("\n")).toMatch(/not assignable to type 'number'/);
  });
});
