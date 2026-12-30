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
import { ogSource } from "../integrations/lamina.mjs";

const DIST = new URL("../dist/", import.meta.url).pathname;
const ASSETS = new URL("../src/assets/", import.meta.url).pathname;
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
    expect(names).toEqual(expect.arrayContaining(["readme/strip-day.svg", "readme/strip-night.svg", "favicon.svg", "logo.svg"]));
  });

  it("logo.svg y favicon.svg son los dos tamaños del logo, tal cual están en src/assets/", () => {
    // El README apunta a /losetario/logo.svg: tiene que estar y ser el logo grande.
    expect(readFileSync(join(DIST, "logo.svg"), "utf8")).toBe(readFileSync(join(ASSETS, "logo.svg"), "utf8"));
    // El favicon es el logo chico (sin casa), no una loseta de la librería con var(.
    const favicon = readFileSync(join(DIST, "favicon.svg"), "utf8");
    expect(favicon).toBe(readFileSync(join(ASSETS, "logo-small.svg"), "utf8"));
    expect(favicon).not.toContain("var(");
    expect(favicon).not.toContain("tile-glyph");
  });

  it("el Inicio enlaza el favicon y muestra el logo junto al nombre en la cabecera", () => {
    const home = readFileSync(join(DIST, "index.html"), "utf8");
    expect(home).toMatch(new RegExp(`<link rel="shortcut icon" href="${BASE}/favicon\\.svg" type="image/svg\\+xml"\\s*/?>`));
    // Starlight pone el logo en un <img> dentro del enlace del título, con
    // alt vacío (Astro lo escribe como «alt» a secas): al lado va el nombre.
    const title = home.match(/<a[^>]*class="site-title[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? "";
    expect(title).toMatch(/<img\b[^>]*\salt(?:="")?[\s>]/);
    expect(title).not.toMatch(/\salt="[^"]/);
    expect(title.replace(/<[^>]+>/g, "").trim()).toBe("losetario");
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

  it("ningún título h1–h3 trae un identificador fuera de <code>: en Fraunces se leería como palabra", () => {
    // camelCase (fromLab, TileArt) o «uid» sueltos saldrían en Fraunces, la
    // letra de los títulos, y se leerían como una palabra más. Dentro de
    // <code> van en Geist Mono, que dice «esto es código» y distingue cada
    // letra; igual una medida en .lamina-mono («23 kB»).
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

  it("la imagen social lleva el logo y «losetario» en trazos, sin <text>", () => {
    // sharp dibuja <text> con las fuentes de la máquina, y ahí no hay
    // Fraunces: la palabra tiene que llegar ya en trazos.
    // Es el mismo SVG que drawAssets le pasa a sharp, con la franja de verdad.
    const svg = ogSource(new URL("../", import.meta.url));
    expect(svg).not.toMatch(/<text\b/);
    expect(svg).toContain('aria-label="losetario"'); // el logo
    expect(svg).toContain('fill="#1e3a5f" d="M'); // la palabra
    expect(svg).toContain("tile-glyph"); // la franja, con sus losetas
    expect(svg).not.toContain("var("); // sharp no resuelve variables de CSS
    expect(svg).not.toContain("<!--");
    // Todo cabe en los 1200 × 630.
    for (const m of svg.matchAll(/<svg x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="(\d+)"/g)) {
      const [x, y, w, h] = m.slice(1).map(Number) as [number, number, number, number];
      expect(x + w).toBeLessThanOrEqual(1200);
      expect(y + h).toBeLessThanOrEqual(630);
    }
  });

  it("og.png es un PNG", () => {
    const png = readFileSync(join(DIST, "og.png"));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    // Ancho y alto van en la cabecera IHDR, en los bytes 16 a 23.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
