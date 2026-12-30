// La Referencia está amarrada al paquete compilado.
//
//   losetario (dist) ──► nombres que exporta cada entrada ──► ¿cada uno aparece
//                        (en ejecución y en los .d.ts)        en su página?
//   dist/*.d.ts ──► las firmas ──► ¿lo que la página copia sigue igual?
//   src/examples/reference ──► ¿cada ejemplo corre y dibuja sin null ni NaN?
//
// Si el paquete agrega, quita o cambia un nombre, esta prueba dice qué página
// quedó atrás. Los nombres se buscan escritos como código (`nombre` o
// `nombre(…)` o <code>nombre</code>), no sueltos en la prosa.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as root from "losetario";
import * as tileArt from "losetario/TileArt";
import * as tileBack from "losetario/TileBack";
import * as tiles from "losetario/tiles";
import * as spots from "losetario/spots";
import * as fields from "losetario/fields";
import * as palette from "losetario/palette";

const DOCS = new URL("../src/content/docs/reference/", import.meta.url).pathname;
const DIST = new URL("../node_modules/losetario/dist/", import.meta.url).pathname;

/** Cada entrada del paquete: su módulo en ejecución, su .d.ts y su página. */
const ENTRIES = [
  { entry: "losetario", module: root, dts: "index.d.ts", page: "root.mdx" },
  { entry: "losetario/TileArt", module: tileArt, dts: "entries/TileArt.d.ts", page: "tileart.mdx" },
  { entry: "losetario/TileBack", module: tileBack, dts: "entries/TileBack.d.ts", page: "tileback.mdx" },
  { entry: "losetario/tiles", module: tiles, dts: "entries/tiles.d.ts", page: "tiles.mdx" },
  { entry: "losetario/spots", module: spots, dts: "entries/spots.d.ts", page: "spots.mdx" },
  { entry: "losetario/fields", module: fields, dts: "entries/fields.d.ts", page: "fields.mdx" },
  { entry: "losetario/palette", module: palette, dts: "entries/palette.d.ts", page: "palette.mdx" },
] as const;

/** Los nombres de los `export { … }` de un .d.ts, separados en valores y tipos. */
function declared(dts: string): { values: string[]; types: string[] } {
  const values: string[] = [];
  const types: string[] = [];
  for (const [, list] of dts.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const raw of list!.split(",")) {
      const item = raw.trim();
      if (!item) continue;
      const isType = item.startsWith("type ");
      // «a as b» exporta b
      const name = item.replace(/^type\s+/, "").split(/\s+as\s+/).pop()!.trim();
      (isType ? types : values).push(name);
    }
  }
  return { values: values.sort(), types: types.sort() };
}

const read = (path: string) => readFileSync(path, "utf8");

/** ¿La página nombra `name` como código? Sirve `name`, `name(…)` o <code>name</code>. */
const mentions = (page: string, name: string) => page.includes(`\`${name}\``) || page.includes(`\`${name}(`) || page.includes(`<code>${name}</code>`);

describe("la Referencia nombra cada export del paquete", () => {
  for (const { entry, module, dts, page } of ENTRIES) {
    describe(entry, () => {
      const types = declared(read(join(DIST, dts)));
      const runtime = Object.keys(module).sort();
      const text = read(join(DOCS, page));

      it("los valores de su .d.ts son los que exporta en ejecución", () => {
        expect(types.values).toEqual(runtime);
      });

      it(`cada valor aparece en reference/${page}`, () => {
        expect(runtime.filter((name) => !mentions(text, name))).toEqual([]);
      });

      it(`cada tipo aparece en reference/${page}`, () => {
        expect(types.types.length + runtime.length).toBeGreaterThan(0);
        expect(types.types.filter((name) => !mentions(text, name))).toEqual([]);
      });
    });
  }
});

// ─── Las firmas copiadas ─────────────────────────────────────────────────────

/** Un .d.ts sin comentarios y con los espacios juntados, para comparar texto. */
const flatten = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();

/** Las páginas .mdx de la Referencia, con su ruta relativa. */
function pages(dir = DOCS, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? pages(join(dir, d.name), `${prefix}${d.name}/`) : d.name.endsWith(".mdx") ? [`${prefix}${d.name}`] : [],
  );
}

describe("las firmas que copia la Referencia siguen iguales en dist/*.d.ts", () => {
  const blocks = pages().flatMap((page) =>
    [...read(join(DOCS, page)).matchAll(/```ts title="dist\/([\w/.-]+\.d\.ts)"\n([\s\S]*?)```/g)].map(([, file, body]) => ({ page, file: file!, body: body! })),
  );

  it("hay firmas copiadas", () => {
    expect(blocks.length).toBeGreaterThan(20);
  });

  for (const { page, file, body } of blocks) {
    it(`${page}: ${file}`, () => {
      const dts = flatten(read(join(DIST, file)));
      // Cada declaración por separado: en la página pueden ir en otro orden
      const chunks = body.split(/\n(?=export |type )/).map(flatten).filter(Boolean);
      expect(chunks.filter((chunk) => !dts.includes(chunk))).toEqual([]);
    });
  }
});

// ─── Los ejemplos ────────────────────────────────────────────────────────────

/** Dónde hay un NaN o un undefined dentro de lo que devuelve un ejemplo. */
function broken(value: unknown, at = "valor"): string[] {
  if (value === undefined || (typeof value === "number" && Number.isNaN(value))) return [at];
  if (value instanceof Set) return broken([...value], at);
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => broken(v, `${at}.${k}`));
  return [];
}

const examples = import.meta.glob<{ default: unknown }>("../src/examples/reference/**/*.{ts,tsx}", { eager: true });

describe("los ejemplos de la Referencia corren contra el paquete compilado", () => {
  it("hay ejemplos", () => {
    expect(Object.keys(examples).length).toBeGreaterThan(20);
  });

  for (const [path, mod] of Object.entries(examples)) {
    it(path.replace("../src/examples/reference/", ""), () => {
      if (path.endsWith(".tsx")) {
        const html = renderToStaticMarkup(createElement(mod.default as ComponentType));
        expect(html).toMatch(/<svg[^>]*\swidth="[\d.]+"[^>]*\sheight="[\d.]+"/);
        expect(html).not.toMatch(/>(null|undefined|NaN)</);
        expect(html).not.toMatch(/="(NaN|undefined|null)"/);
      } else {
        expect(mod.default).not.toBeUndefined();
        expect(broken(mod.default)).toEqual([]);
      }
    });
  }
});
