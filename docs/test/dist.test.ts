// Revisa el sitio ya construido (docs/dist). Corre después de `astro build`.
//
//   - Un .svg suelto no puede traer «var(»: fuera de una página no hay hoja
//     de estilos que defina las variables, y la loseta sale sin color.
//   - Un .svg suelto necesita xmlns: sin él no abre como archivo.
//   - Ningún HTML puede traer href="/…" sin la base: el sitio vive en
//     /losetario/ y ese enlace iría a la raíz del dominio.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const DIST = new URL("../dist/", import.meta.url).pathname;
const BASE = "/losetario";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const built = existsSync(DIST);
const files = built ? walk(DIST) : [];
const svgs = files.filter((f) => f.endsWith(".svg"));
const pages = files.filter((f) => f.endsWith(".html"));

describe("docs/dist", () => {
  it("existe: corre antes `pnpm --filter losetario-docs build`", () => {
    expect(built).toBe(true);
    expect(pages.length).toBeGreaterThan(0);
  });

  it("trae los SVG que dibuja el build", () => {
    const names = svgs.map((f) => relative(DIST, f));
    expect(names).toEqual(expect.arrayContaining(["readme/strip-day.svg", "readme/strip-night.svg", "favicon.svg"]));
  });

  it("ningún .svg trae var( y todos traen xmlns", () => {
    const bad = svgs.flatMap((f) => {
      const svg = readFileSync(f, "utf8");
      const problems: string[] = [];
      if (svg.includes("var(")) problems.push("trae var(");
      if (!/<svg[^>]*\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) problems.push("le falta xmlns");
      return problems.map((p) => `${relative(DIST, f)}: ${p}`);
    });
    expect(bad).toEqual([]);
  });

  it("ningún HTML trae href=\"/…\" sin la base", () => {
    const bad = pages.flatMap((f) => {
      const html = readFileSync(f, "utf8");
      return [...html.matchAll(/\shref="(\/[^"]*)"/g)]
        .map((m) => m[1]!)
        .filter((href) => !href.startsWith("//") && href !== BASE && !href.startsWith(`${BASE}/`))
        .map((href) => `${relative(DIST, f)}: ${href}`);
    });
    expect(bad).toEqual([]);
  });

  it("ningún <code> trae comillas tipográficas: el código copiado no compilaría", () => {
    // El MDX cambia " por “ ” en el texto, también dentro de un <code> escrito
    // como HTML. Ahí el texto va como expresión: <code>{'…"…"'}</code>.
    const bad = pages.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/<code\b[^>]*>([^<]*[“”‘’][^<]*)<\/code>/g)].map((m) => `${relative(DIST, f)}: ${m[1]}`),
    );
    expect(bad).toEqual([]);
  });

  it("ningún título h1–h3 trae un identificador fuera de <code>: Cinzel no tiene minúsculas", () => {
    // camelCase (fromLab, TileArt) o «uid» sueltos saldrían en Cinzel, en
    // mayúsculas, y se leerían como otra palabra. Dentro de <code> van en
    // Geist Mono, con su caja; igual una medida en .lamina-mono («23 kB»).
    const ident = /\b(?:[a-z]+[A-Z][A-Za-z0-9]*|[A-Z][a-z]+[A-Z][A-Za-z0-9]*|uid)\b/;
    const bad = pages.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/g)]
        .map((m) =>
          m[2]!
            .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, "")
            .replace(/<span class="lamina-mono"[^>]*>[^<]*<\/span>/g, "")
            .replace(/<[^>]+>/g, ""),
        )
        .filter((text) => ident.test(text))
        .map((text) => `${relative(DIST, f)}: ${text.trim()}`),
    );
    expect(bad).toEqual([]);
  });

  it("og.png es un PNG", () => {
    const png = readFileSync(join(DIST, "og.png"));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    // Ancho y alto van en la cabecera IHDR, en los bytes 16 a 23.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
