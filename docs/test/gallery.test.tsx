// La Galería: las 24 fichas, sus piezas y lo que deja el build.
//
//   - Las 24 fichas existen y están al día con scripts/gallery.mjs.
//   - El JSX que muestra cada ficha compila y dibuja contra el paquete.
//   - Los .svg que se descargan traen los colores escritos y xmlns.
//   - En docs/dist: las 24 páginas, sus 48 .svg, y ninguna página con dos
//     role="img" del mismo nombre (axe no lo ve).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import * as losetario from "losetario";
import { BASE_TILES, tileById, type TileId } from "losetario";
import * as jsxRuntime from "react/jsx-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { sheets, stale } from "../scripts/gallery.mjs";
import AnchorTable from "../src/components/gallery/AnchorTable";
import LabelGrid from "../src/components/gallery/LabelGrid";
import { anchorRows, classOf, downloadHref, downloadName, downloadSvg, factsOf, jsxFor, labelsWithoutAnchor, langOf, neighbors, sidesLong, sidesShort, sidesWords } from "../src/components/gallery/gallery";
import { spotLabels } from "../src/components/Spots";
import { describeTile } from "../src/lib/describe";

const IDS = BASE_TILES.map((t) => t.id);

const clean = (html: string) => {
  expect(html).not.toMatch(/>(null|undefined|NaN)</);
  expect(html).not.toMatch(/="(NaN|undefined|null)"/);
};

/** Compila el JSX de una ficha y lo dibuja, con «losetario» y React de verdad. */
function renderSnippet(code: string): string {
  const out = ts.transpileModule(code, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const modules: Record<string, unknown> = { losetario, "react/jsx-runtime": jsxRuntime };
  const module = { exports: {} as { default?: () => unknown } };
  const require = (name: string) => {
    if (!(name in modules)) throw new Error(`el JSX importa algo que no es losetario: ${name}`);
    return modules[name];
  };
  new Function("require", "module", "exports", out)(require, module, module.exports);
  return renderToStaticMarkup(createElement(module.exports.default as () => null));
}

describe("galería: las fichas", () => {
  it("hay una ficha por loseta, y están al día con scripts/gallery.mjs", () => {
    expect(sheets().map((s) => s.file)).toEqual(IDS.map((id) => `${id.toLowerCase()}.mdx`));
    expect(stale().map((s) => s.file)).toEqual([]);
  });

  it("la ficha lleva la descripción de describeTile y su orden", () => {
    const d = sheets().find((s) => s.file === "d.mdx")!.content;
    expect(d).toContain('title: "Loseta D"');
    expect(d).toContain('description: "Ciudad al norte, camino de este a oeste. 4 en el juego base."');
    expect(d).toContain("order: 4");
    expect(d).toContain("Qué vas a lograr");
    expect(d).toMatch(/Sigue con /);
  });

  it("ninguna ficha usa voseo ni enlaces absolutos", () => {
    for (const { content } of sheets()) {
      expect(content).not.toMatch(/\b(podés|tenés|querés|sos|hacé|mirá|usá|pedí|corré)\b/);
      expect(content).not.toMatch(/\]\(\//);
    }
  });
});

describe("galería: los datos salen de la librería", () => {
  it("la cabecera de la D", () => {
    const f = factsOf("D");
    expect(f.description).toBe("Ciudad al norte, camino de este a oeste");
    expect(f.line).toBe("×4 en el juego base · N ciudad · E camino · S campo · O camino");
    expect(sidesShort("D")).toBe("C R F R");
    expect(sidesWords("D")).toBe("ciudad, camino, campo, camino");
  });

  it("escudo y monasterio aparecen solo donde la librería los marca", () => {
    for (const t of BASE_TILES) {
      const line = factsOf(t.id).line;
      expect(line.includes("con escudo")).toBe(t.hasShield);
      expect(line.includes("con monasterio")).toBe(Boolean(t.monastery));
      expect(line.startsWith(`×${t.count} `)).toBe(true);
      expect(line).toContain(sidesLong(t.id));
    }
  });

  it("la tabla de anclas trae las mismas etiquetas que Spots, con números", () => {
    for (const id of IDS) {
      const rows = anchorRows(id);
      expect(rows.map((r) => r.label).sort()).toEqual([...spotLabels(id, 0)].sort());
      for (const r of rows) {
        expect(Number.isFinite(r.x) && Number.isFinite(r.y)).toBe(true);
        expect(r.cls).toMatch(/^(ciudad|camino|campo|monasterio)$/);
      }
      const html = renderToStaticMarkup(<AnchorTable id={id} />);
      expect(html.match(/<tr>/g)).toHaveLength(rows.length + 1);
      clean(html);
    }
  });

  it("solo el caserío de los cruces queda sin ancla", () => {
    const bare = Object.fromEntries(IDS.map((id) => [id, labelsWithoutAnchor(id)]).filter(([, l]) => l.length > 0));
    expect(bare).toEqual({ L: ["X0"], W: ["X0"], X: ["X0"] });
  });

  it("anterior y siguiente, sin salirse de la A ni de la X", () => {
    expect(neighbors("A")).toEqual({ prev: null, next: "B" });
    expect(neighbors("D")).toEqual({ prev: "C", next: "E" });
    expect(neighbors("X")).toEqual({ prev: "W", next: null });
  });
});

describe("galería: las piezas", () => {
  it("la grilla 5×5: 25 celdas, decorativa, sin ids repetidos", () => {
    const html = renderToStaticMarkup(
      <>
        <LabelGrid id="L" />
        <LabelGrid id="L" />
      </>,
    );
    expect(html.match(/class="galeria-grilla-celda"/g)).toHaveLength(50);
    expect(html).not.toContain('role="img"');
    expect(html).toContain(">X0</text>");
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    clean(html);
  });

  it("el JSX de cada ficha compila y dibuja la loseta con color y nombre", () => {
    for (const id of IDS) {
      const html = renderSnippet(jsxFor(id));
      expect(html).toContain(`aria-label="${describeTile(tileById(id), 0, "es")}"`);
      expect(html).toContain('role="img"');
      expect(html).toContain("--tg-grass");
      expect(html).toMatch(/width="160" height="160"/);
      clean(html);
    }
  });

  it("los .svg de descarga: colores escritos, xmlns y el nombre de la loseta", () => {
    for (const id of IDS) {
      for (const theme of ["day", "night"] as const) {
        const svg = downloadSvg(id, theme);
        expect(svg).not.toContain("var(");
        expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
        expect(svg).toContain('width="320" height="320"');
        clean(svg);
      }
      expect(downloadSvg(id, "day")).not.toBe(downloadSvg(id, "night"));
    }
  });

  it("el enlace de descarga pasa por la base del sitio", () => {
    expect(downloadHref("D", "day", "/losetario/")).toBe("/losetario/gallery/d/losetario-d-day.svg");
    expect(downloadHref("D", "night", "/losetario")).toBe("/losetario/gallery/d/losetario-d-night.svg");
    expect(downloadName("X" as TileId, "night")).toBe("losetario-x-night");
  });
});

describe("galería en inglés", () => {
  it("hay una ficha en inglés por loseta, al día, con el mismo orden", () => {
    const en = sheets("en");
    expect(en.map((s) => s.file)).toEqual(IDS.map((id) => `${id.toLowerCase()}.mdx`));
    expect(stale("en").map((s) => s.file)).toEqual([]);
    const order = (c: string) => /order: (\d+)/.exec(c)![1];
    expect(en.map((s) => order(s.content))).toEqual(sheets().map((s) => order(s.content)));
  });

  it("la ficha de la D en inglés: título, descripción y piezas en inglés", () => {
    const d = sheets("en").find((s) => s.file === "d.mdx")!.content;
    expect(d).toContain('title: "Tile D"');
    expect(d).toContain('description: "City to the north, road from east to west. 4 in the base game."');
    expect(d).toContain("What you will get");
    expect(d).toContain('<AnchorTable id="D" lang="en" />');
    expect(d).toContain('jsxFor("D", "en")');
    expect(d).toContain("../../../../components/gallery/TileSheet.astro");
    expect(d).toMatch(/Next: /);
    expect(d).not.toMatch(/Loseta|Qué vas|Sigue con/);
  });

  it("las fichas en inglés no traen enlaces absolutos", () => {
    for (const { content } of sheets("en")) expect(content).not.toMatch(/\]\(\//);
  });

  it("los datos en inglés traducen los lados sin tocar los datos", () => {
    const f = factsOf("D", "en");
    expect(f.description).toBe("City to the north, road from east to west");
    expect(f.line).toBe("×4 in the base game · N city · E road · S field · W road");
    expect(sidesWords("D", "en")).toBe("city, road, field, road");
    expect(sidesWords("D")).toBe("ciudad, camino, campo, camino");
    expect(tileById("D").edges).toEqual(["ciudad", "camino", "campo", "camino"]);
    for (const t of BASE_TILES) {
      const line = factsOf(t.id, "en").line;
      expect(line.includes("with a shield")).toBe(t.hasShield);
      expect(line.includes("with a monastery")).toBe(Boolean(t.monastery));
    }
    expect(classOf("X0", "en")).toBe("crossroads");
    expect(classOf("M1", "en")).toBe("monastery");
  });

  it("la tabla de anclas en inglés", () => {
    for (const id of IDS) {
      for (const r of anchorRows(id, "en")) expect(r.cls).toMatch(/^(city|road|field|monastery)$/);
      const html = renderToStaticMarkup(<AnchorTable id={id} lang="en" />);
      expect(html).toContain(`<caption>The anchors of tile ${id} at 0°, in tile units (0 to 100).</caption>`);
      expect(html).toContain(">Label<");
      expect(html).toContain(">Class<");
      expect(html).not.toMatch(/Etiqueta|Clase|ciudad|camino|campo/);
      clean(html);
    }
  });

  it("en español la tabla de anclas no cambia", () => {
    const html = renderToStaticMarkup(<AnchorTable id="D" />);
    expect(html).toContain("<caption>Las anclas de la D a 0°, en unidades de la loseta (de 0 a 100).</caption>");
    expect(html).toBe(renderToStaticMarkup(<AnchorTable id="D" lang="es" />));
  });

  it("el JSX en inglés compila y lleva el nombre en inglés", () => {
    for (const id of IDS) {
      const code = jsxFor(id, "en");
      expect(code).toContain(`export default function Tile${id}()`);
      const html = renderSnippet(code);
      expect(html).toContain(`aria-label="${describeTile(tileById(id), 0, "en")}"`);
      clean(html);
    }
  });

  it("langOf reconoce /en/ con y sin la barra final en la base", () => {
    expect(langOf("/losetario/en/gallery/d/", "/losetario/")).toBe("en");
    expect(langOf("/losetario/en/gallery/d/", "/losetario")).toBe("en");
    expect(langOf("/losetario/gallery/d/", "/losetario/")).toBe("es");
    expect(langOf("/losetario/english/", "/losetario/")).toBe("es");
  });
});

// ── Lo que deja el build ───────────────────────────────────────────────
const DIST = new URL("../dist/", import.meta.url).pathname;
const built = existsSync(DIST);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** Los nombres de los role="img" de una página, repetidos incluidos. */
function imageNames(html: string): string[] {
  return [...html.matchAll(/<[a-zA-Z][^>]*\srole="img"[^>]*>/g)].map((m) => {
    const label = /\saria-label="([^"]*)"/.exec(m[0]);
    return label ? label[1]! : "(sin aria-label)";
  });
}

describe("galería: docs/dist", () => {
  it("existe: corre antes `pnpm --filter losetario-docs build`", () => {
    expect(built).toBe(true);
  });

  it("las 24 fichas y la Galería están construidas", () => {
    const missing = ["gallery/index.html", ...IDS.map((id) => `gallery/${id.toLowerCase()}/index.html`)].filter((p) => !existsSync(join(DIST, p)));
    expect(missing).toEqual([]);
  });

  it("los 48 .svg de descarga existen, con xmlns y sin var(", () => {
    const files = IDS.flatMap((id) => (["day", "night"] as const).map((theme) => `gallery/${id.toLowerCase()}/${downloadName(id, theme)}.svg`));
    expect(files).toHaveLength(48);
    const bad = files.flatMap((f) => {
      const path = join(DIST, f);
      if (!existsSync(path)) return [`${f}: no existe`];
      const svg = readFileSync(path, "utf8");
      return [svg.includes("var(") ? `${f}: trae var(` : null, svg.includes('xmlns="http://www.w3.org/2000/svg"') ? null : `${f}: le falta xmlns`].filter(Boolean);
    });
    expect(bad).toEqual([]);
  });

  it("cada ficha enlaza sus dos .svg y solo la loseta grande lleva nombre", () => {
    for (const id of IDS) {
      const html = readFileSync(join(DIST, `gallery/${id.toLowerCase()}/index.html`), "utf8");
      expect(html).toContain(`href="/losetario/gallery/${id.toLowerCase()}/${downloadName(id, "day")}.svg"`);
      expect(html).toContain(`href="/losetario/gallery/${id.toLowerCase()}/${downloadName(id, "night")}.svg"`);
      const names = imageNames(html);
      expect(names).toContain(describeTile(tileById(id), 0, "es"));
    }
  });

  it("ninguna página trae dos role=\"img\" con el mismo nombre", () => {
    const pages = built ? walk(DIST).filter((f) => f.endsWith(".html")) : [];
    const bad = pages.flatMap((f) => {
      const names = imageNames(readFileSync(f, "utf8"));
      const twice = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
      return twice.map((n) => `${relative(DIST, f)}: «${n}»`);
    });
    expect(bad).toEqual([]);
  });
});
