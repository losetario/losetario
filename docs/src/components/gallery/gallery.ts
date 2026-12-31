// Los datos de la Galería y de cada ficha, leídos de la librería.
//
// Nada de lo que muestra una ficha se escribe a mano: los lados, cuántas hay,
// el escudo y el monasterio salen de BASE_TILES; las anclas, de anchorOf; el
// nombre, de describeTile. Si la librería cambia, la ficha cambia con ella.
//
//   factsOf("D")        la frase y la línea de datos de la cabecera
//   anchorRows("D")     las filas de la tabla de anclas (giro 0)
//   jsxFor("D")         el JSX de esa loseta, listo para copiar
//   downloadSvg("D", "day")   el .svg suelto: colores escritos y xmlns
//
// Los textos van en español por defecto; con lang "en" salen en inglés,
// para las fichas de /en/gallery/. Los lados de la librería («ciudad»,
// «camino», «campo») son datos: se traducen solo al mostrarlos.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { anchorOf, BASE_TILES, DAY, layoutOf, NIGHT, TileSvg, tileById, type Edge, type TileId } from "losetario";
import { describeTile, type Lang } from "../../lib/describe";
import { standalone } from "../../lib/standalone";

export type SheetTheme = "day" | "night";

/** La inicial de cada lado, la misma letra que usa la grilla: C ciudad, R camino, F campo. */
const EDGE_LETTER: Record<Edge, string> = { ciudad: "C", camino: "R", campo: "F" };

/** N, E, S, O: el orden en que la librería da los lados. En inglés el oeste es W. */
const SIDE_LETTER: Record<Lang, readonly string[]> = { es: ["N", "E", "S", "O"], en: ["N", "E", "S", "W"] };

/** Cómo se dice cada lado al mostrarlo. */
const EDGE_WORD: Record<Lang, Record<Edge, string>> = {
  es: { ciudad: "ciudad", camino: "camino", campo: "campo" },
  en: { ciudad: "city", camino: "road", campo: "field" },
};

/** Qué es cada etiqueta de la grilla, por su letra. */
const CLASS_NAME: Record<Lang, Record<string, string>> = {
  es: { C: "ciudad", R: "camino", F: "campo", M: "monasterio", X: "cruce" },
  en: { C: "city", R: "road", F: "field", M: "monastery", X: "crossroads" },
};

export const classOf = (label: string, lang: Lang = "es"): string => CLASS_NAME[lang][label[0] ?? ""] ?? label[0] ?? "";

/** El idioma de una página por su ruta: «/losetario/en/gallery/d/» es inglés. */
export function langOf(pathname: string, base: string = import.meta.env.BASE_URL): Lang {
  const root = base.endsWith("/") ? base : `${base}/`;
  return pathname.startsWith(`${root}en/`) ? "en" : "es";
}

/** Los lados en corto, de norte a oeste: «C R F R» para la D. */
export const sidesShort = (id: TileId): string => tileById(id).edges.map((e) => EDGE_LETTER[e]).join(" ");

/** Los lados en palabras, de norte a oeste: «ciudad, camino, campo, camino». */
export const sidesWords = (id: TileId, lang: Lang = "es"): string =>
  tileById(id)
    .edges.map((e) => EDGE_WORD[lang][e])
    .join(", ");

/** Los lados con su punto cardinal: «N ciudad · E camino · S campo · O camino». */
export const sidesLong = (id: TileId, lang: Lang = "es"): string =>
  tileById(id)
    .edges.map((e, i) => `${SIDE_LETTER[lang][i]} ${EDGE_WORD[lang][e]}`)
    .join(" · ");

export type Facts = {
  /** describeTile a 0°, sin punto final. */
  description: string;
  count: number;
  shield: boolean;
  monastery: boolean;
  city: boolean;
  /** La línea en mono de la cabecera: «×4 en el juego base · N ciudad · …». */
  line: string;
};

const FACT_WORDS: Record<Lang, { base: string; shield: string; monastery: string }> = {
  es: { base: "en el juego base", shield: "con escudo", monastery: "con monasterio" },
  en: { base: "in the base game", shield: "with a shield", monastery: "with a monastery" },
};

export function factsOf(id: TileId, lang: Lang = "es"): Facts {
  const t = tileById(id);
  const w = FACT_WORDS[lang];
  const extra = [t.hasShield ? w.shield : null, t.monastery ? w.monastery : null].filter(Boolean);
  return {
    description: describeTile(t, 0, lang),
    count: t.count,
    shield: t.hasShield,
    monastery: Boolean(t.monastery),
    city: t.hasCity,
    line: [`×${t.count} ${w.base}`, sidesLong(id, lang), ...extra].join(" · "),
  };
}

export type AnchorRow = { label: string; cls: string; x: number; y: number };

/** Las etiquetas de la grilla a 0°, sin repetir, en orden de lectura. */
export const gridLabels = (id: TileId): string[] => [...new Set(layoutOf(id, 0).flat())];

/** Las anclas de la loseta sin girar, en el orden de la grilla. */
export function anchorRows(id: TileId, lang: Lang = "es"): AnchorRow[] {
  return gridLabels(id).flatMap((label) => {
    const a = anchorOf(id, 0, label);
    return a ? [{ label, cls: classOf(label, lang), x: a.cx, y: a.cy }] : [];
  });
}

/** Las etiquetas de la grilla que no tienen ancla (el caserío X0 de los cruces). */
export const labelsWithoutAnchor = (id: TileId): string[] => gridLabels(id).filter((l) => anchorOf(id, 0, l) === null);

/** La loseta anterior y la siguiente, en el orden de BASE_TILES. */
export function neighbors(id: TileId): { prev: TileId | null; next: TileId | null } {
  const i = BASE_TILES.findIndex((t) => t.id === id);
  return { prev: BASE_TILES[i - 1]?.id ?? null, next: BASE_TILES[i + 1]?.id ?? null };
}

/** La ruta de la ficha, relativa a la Galería: «d/». */
export const slugOf = (id: TileId): string => id.toLowerCase();

/** El nombre del .svg que se descarga: «losetario-d-day». Sin la extensión. */
export const downloadName = (id: TileId, theme: SheetTheme): string => `losetario-${slugOf(id)}-${theme}`;

/** Dónde queda el .svg, con la base del sitio: «/losetario/gallery/d/losetario-d-day.svg». */
export function downloadHref(id: TileId, theme: SheetTheme, base: string = import.meta.env.BASE_URL): string {
  const root = base.endsWith("/") ? base : `${base}/`;
  return `${root}gallery/${slugOf(id)}/${downloadName(id, theme)}.svg`;
}

/**
 * El .svg suelto de una loseta, de 320 px. TileSvg escribe los colores como
 * var(--tg-*) y no pone xmlns: fuera de una página saldría sin color o no
 * abriría. Aquí van los colores escritos (inlineColors) y el xmlns.
 */
export function downloadSvg(id: TileId, theme: SheetTheme): string {
  const t = tileById(id);
  const markup = renderToStaticMarkup(h(TileSvg, { t, uid: downloadName(id, theme), size: 320, detail: "full", label: describeTile(t, 0, "es") }));
  return standalone(markup, theme === "day" ? DAY : NIGHT, `${downloadName(id, theme)}.svg`);
}

/**
 * El JSX de esa loseta: el primer ejemplo del sitio, con su letra y su nombre.
 * En inglés cambian el nombre de la función y el label; el resto es código.
 */
export function jsxFor(id: TileId, lang: Lang = "es"): string {
  const label = describeTile(tileById(id), 0, lang);
  const fn = lang === "en" ? "Tile" : "Loseta";
  return [
    `import { TileSvg, tileById, cssVariables, DAY } from "losetario";`,
    ``,
    `export default function ${fn}${id}() {`,
    `  return (`,
    `    <>`,
    "      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>",
    `      <TileSvg t={tileById("${id}")} uid="${slugOf(id)}" size={160} label="${label}" />`,
    `    </>`,
    `  );`,
    `}`,
    ``,
  ].join("\n");
}
