// Cada código de TilesError tiene su página, y la dirección que trae el
// mensaje del error lleva a ella.
//
//   dist/errors.d.ts ──► los códigos ──► ¿reference/errors/<código>.mdx existe?
//   el error de verdad ──► su mensaje ──► ¿termina en la dirección de su página?
//                                    └──► ¿esa dirección la construye el sitio?
//
// La dirección va bajo /en/ porque el mensaje está en inglés. Si no hay página
// en inglés, Starlight construye ahí la española con un aviso (el respaldo de
// idioma), así que basta con que exista una de las dos.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fieldPath, inlineColors, tileById, TilesError, type TileId } from "losetario";

const DOCS = new URL("../src/content/docs/", import.meta.url).pathname;
const DIST = new URL("../node_modules/losetario/dist/", import.meta.url).pathname;
const CONFIG = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8");

const SITE = CONFIG.match(/export const SITE = "([^"]+)"/)?.[1];
const BASE = CONFIG.match(/export const BASE = "([^"]+)"/)?.[1];

/** Los códigos, leídos del tipo TilesErrorCode del paquete compilado. */
const CODES = [...(readFileSync(join(DIST, "errors.d.ts"), "utf8").match(/type TilesErrorCode = ([^;]+);/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]!);

/** El error que lanza la función, o null si no lanzó. */
function thrown(run: () => unknown): TilesError | null {
  try {
    run();
  } catch (error) {
    if (error instanceof TilesError) return error;
    throw error;
  }
  return null;
}

/** Un error de verdad por código, provocado con el paquete compilado. */
const REAL: Record<string, TilesError | null> = {
  "unknown-tile": thrown(() => tileById("Z" as TileId)),
  "unknown-field": thrown(() => fieldPath("D", "F9")),
  "missing-color": thrown(() => inlineColors('<path fill="var(--no-existe)"/>')),
};

/** El archivo de una página, en .mdx o .md, o null. */
const pageFile = (slug: string) => [".mdx", ".md"].map((ext) => join(DOCS, slug + ext)).find((path) => existsSync(path)) ?? null;

const provoked = import.meta.glob<{ default: { code: string; message: string } | null }>("../src/examples/reference/errors/*.provoke.ts", { eager: true });

describe("los errores de la Referencia", () => {
  it("se leyeron los códigos del paquete y la dirección del sitio", () => {
    expect(CODES.length).toBeGreaterThan(0);
    expect(SITE).toBe("https://losetario.github.io");
    expect(BASE).toBe("/losetario");
  });

  it("la prueba provoca un error de verdad por cada código, ni más ni menos", () => {
    expect(Object.keys(REAL).sort()).toEqual([...CODES].sort());
  });

  for (const code of CODES) {
    describe(code, () => {
      const url = `${SITE}${BASE}/en/reference/errors/${code}/`;

      it("tiene su página en reference/errors/", () => {
        expect(pageFile(`reference/errors/${code}`)).not.toBeNull();
      });

      it("el índice de errores lo enlaza", () => {
        expect(readFileSync(pageFile("reference/errors/index")!, "utf8")).toContain(`](${code}/)`);
      });

      it("el error de verdad trae ese código y termina en la dirección de su página", () => {
        const error = REAL[code];
        expect(error).toBeInstanceOf(TilesError);
        expect(error!.code).toBe(code);
        expect(error!.message.endsWith(` ${url}`)).toBe(true);
      });

      it("el sitio construye esa dirección (la página en inglés o su respaldo en español)", () => {
        const path = url.slice(`${SITE}${BASE}/`.length).replace(/\/$/, "");
        expect(path).toBe(`en/reference/errors/${code}`);
        const english = pageFile(path);
        const fallback = pageFile(path.replace(/^en\//, ""));
        expect(english ?? fallback).not.toBeNull();
      });

      it("su página muestra un ejemplo que lo provoca y otro que lo evita", () => {
        const page = readFileSync(pageFile(`reference/errors/${code}`)!, "utf8");
        expect(page).toContain(`errors/${code}.provoke.ts`);
        expect(page).toContain(`errors/${code}.avoid.ts`);
        const example = provoked[`../src/examples/reference/errors/${code}.provoke.ts`]?.default;
        expect(example?.code).toBe(code);
        expect(example?.message.endsWith(` ${url}`)).toBe(true);
      });
    });
  }
});
