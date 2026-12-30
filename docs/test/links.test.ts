// Los enlaces internos del sitio ya construido (docs/dist).
//
//   href="d/"                  relativo a la página ──┐
//   href="/losetario/start/"   con la base ───────────┼─► un archivo de dist
//   href="#ancla"              en la misma página ────┘   (y el id, si trae #)
//
// Falla si un enlace lleva a una página que no existe (un 404 en Pages), si
// su ancla no está en la página de destino, o si un enlace absoluto no lleva
// la base /losetario.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const DIST = new URL("../dist/", import.meta.url).pathname;
const SITE = "https://losetario.github.io";
const BASE = "/losetario/";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const built = existsSync(DIST);
const pages = built ? walk(DIST).filter((f) => f.endsWith(".html")) : [];

/** La URL pública de un archivo de dist: dist/start/index.html → /losetario/start/. */
function urlOf(file: string): URL {
  const rel = relative(DIST, file).replace(/index\.html$/, "");
  return new URL(BASE + rel, SITE);
}

/** El archivo de dist que sirve una ruta, o null si Pages daría 404. */
function fileFor(pathname: string): string | null {
  const rel = decodeURIComponent(pathname.slice(BASE.length));
  const candidates = rel === "" || rel.endsWith("/") ? [join(DIST, rel, "index.html")] : [join(DIST, rel), join(DIST, rel, "index.html")];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

const idsCache = new Map<string, Set<string>>();
function idsOf(file: string): Set<string> {
  let ids = idsCache.get(file);
  if (!ids) {
    const html = readFileSync(file, "utf8");
    ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
    idsCache.set(file, ids);
  }
  return ids;
}

/** Los href de una página, sin los de <head> (Starlight pone ahí los alternos y el canónico). */
function hrefs(html: string): string[] {
  const body = html.slice(html.indexOf("<body"));
  return [...body.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]!.replace(/&amp;/g, "&"));
}

describe("enlaces internos de dist", () => {
  it("hay páginas que revisar", () => {
    expect(built, "corre antes `pnpm --filter losetario-docs build`").toBe(true);
    expect(pages.length).toBeGreaterThan(100);
  });

  it("ninguno lleva a una página que no existe ni a un ancla que falta", () => {
    const bad: string[] = [];
    let checked = 0;
    for (const page of pages) {
      const from = urlOf(page);
      for (const href of hrefs(readFileSync(page, "utf8"))) {
        if (/^(mailto:|tel:|javascript:|data:)/.test(href)) continue;
        const to = new URL(href, from);
        if (to.origin !== SITE) continue; // fuera del sitio
        checked++;
        const where = `${relative(DIST, page)}: ${href}`;
        if (!to.pathname.startsWith(BASE)) {
          bad.push(`${where} (sale de la base /losetario)`);
          continue;
        }
        const target = fileFor(to.pathname);
        if (!target) {
          bad.push(`${where} (404)`);
          continue;
        }
        const hash = decodeURIComponent(to.hash.slice(1));
        if (hash && hash !== "_top" && target.endsWith(".html") && !idsOf(target).has(hash)) {
          bad.push(`${where} (no hay id="${hash}" en ${relative(DIST, target)})`);
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  });

  it("los enlaces absolutos llevan la base; los src de imágenes y scripts también", () => {
    const bad = pages.flatMap((page) => {
      const html = readFileSync(page, "utf8");
      return [...html.matchAll(/\s(?:href|src|srcset|action)="(\/[^"]*)"/g)]
        .map((m) => m[1]!)
        .filter((v) => !v.startsWith("//") && !v.startsWith(BASE))
        .map((v) => `${relative(DIST, page)}: ${v}`);
    });
    expect(bad).toEqual([]);
  });
});
