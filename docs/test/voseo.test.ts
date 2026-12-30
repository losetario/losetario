// El sitio se escribe en español de Chile, con «tú». Esta prueba busca voseo
// (podés, tenés, hacé, mirá…) y las dos palabras que el sitio no usa
// («simplemente», «fácil»).
//
//   fuentes  src/**/*.{md,mdx,ts,tsx,astro} y scripts/gallery.mjs
//   dist     el texto de cada página en español ya armada (sin <pre> ni
//            <code>): ahí entran también los archivos de la raíz que
//            muestran las páginas de Proyecto
//
// Va con una lista cerrada y no con un patrón: «-ás» o «-á» al final darían
// cientos de falsos positivos (más, está, será, inglés, además…).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = new URL("../", import.meta.url).pathname;
const DIST = join(ROOT, "dist");

// Presente de vos (-ás, -és, -ís) y su imperativo (-á, -é, -í), los que
// podrían aparecer en una documentación.
const VOSEO = [
  "podés", "tenés", "querés", "sabés", "sos", "venís", "decís", "hacés", "ponés", "usás", "elegís",
  "necesitás", "buscás", "mirás", "escribís", "dibujás", "importás", "instalás", "corrés", "ves vos",
  "hacé", "mirá", "usá", "poné", "elegí", "escribí", "fijate", "fijáte", "decí", "andá", "vení",
  "probá", "copiá", "pegá", "instalá", "agregá", "creá", "guardá", "abrí", "cerrá", "pedile",
  "contactá", "reportá", "buscá", "leé", "mové", "girá", "cambiá", "importá", "dibujá", "pasá",
  "llamá", "corré", "revisá", "tocá", "seguí", "sumá", "contá", "esperá", "acordate", "imaginate",
  "vos", "a vos", "con vos", "para vos",
];
const BANNED = ["simplemente", "fácil", "fáciles", "fácilmente"];

const words = [...VOSEO, ...BANNED];
// \b no sirve con tildes: el borde es «ni letra ni número» a cada lado.
const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${words.join("|")})(?![\\p{L}\\p{N}])`, "giu");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** Las palabras prohibidas del texto, con un poco de contexto. */
export function findVoseo(text: string): string[] {
  // Una sigla en mayúsculas (SOS) no es voseo.
  return [...text.matchAll(pattern)].filter((m) => m[0] !== m[0].toUpperCase()).map((m) => {
    const at = m.index ?? 0;
    return `«${m[0]}» en «…${text.slice(Math.max(0, at - 30), at + m[0].length + 30).replace(/\s+/g, " ")}…»`;
  });
}

/** El texto de una página: sin código, sin etiquetas. */
function pageText(html: string): string {
  return html
    .replace(/<(script|style|pre|code|svg)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ");
}

describe("voseo y palabras que el sitio no usa", () => {
  it("la búsqueda encuentra lo que tiene que encontrar, y nada más", () => {
    expect(findVoseo("Si podés, mirá la galería. Es simplemente fácil.")).toHaveLength(4);
    expect(findVoseo("Puedes mirar la galería; está más abajo y además es útil. SOS no.")).toHaveLength(0);
    expect(findVoseo("Pedile a otro admin")).toHaveLength(1);
  });

  const sources = [
    ...walk(join(ROOT, "src")).filter((f) => /\.(mdx?|tsx?|astro)$/.test(f)),
    join(ROOT, "scripts/gallery.mjs"),
    join(ROOT, "src/middleware.ts"),
  ];

  it("ninguna fuente del sitio vosea", () => {
    const bad = sources
      // Los ejemplos en inglés y las páginas en /en/ van en inglés: «vos» no es palabra ahí, pero
      // tampoco hace falta revisarlos.
      .filter((f) => !/\.en\.tsx$|\/content\/docs\/en\//.test(f))
      .flatMap((f) => findVoseo(readFileSync(f, "utf8")).map((hit) => `${relative(ROOT, f)}: ${hit}`));
    expect(bad).toEqual([]);
  });

  it.skipIf(!existsSync(DIST))("ninguna página en español de dist vosea", () => {
    const pages = walk(DIST).filter((f) => f.endsWith(".html") && !relative(DIST, f).startsWith("en/"));
    expect(pages.length).toBeGreaterThan(30);
    const bad = pages.flatMap((f) => findVoseo(pageText(readFileSync(f, "utf8"))).map((hit) => `${relative(DIST, f)}: ${hit}`));
    expect(bad).toEqual([]);
  });
});
