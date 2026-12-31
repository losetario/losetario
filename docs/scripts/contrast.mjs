// El contraste de cada par de colores que el sitio usa, de día y de noche.
//
//   node scripts/contrast.mjs        imprime la tabla y sale con 1 si algo falla
//
// Lee los colores de donde de verdad salen, sin copiarlos:
//
//   Starlight (props.css)  ─┐
//   src/styles/lamina.css  ─┼─► un mapa de variables por tema ─► cada par ─► razón
//   ec.config.mjs          ─┘   (se resuelven los var() en cadena)
//
// Los bloques de código llevan un tema propio y oscuro en los dos modos: sus
// colores se miden contra el fondo del bloque.
//
// El texto pide 4,5:1. Los controles, el foco y los bordes que dicen «aquí
// hay algo que se toca» piden 3:1 (WCAG 1.4.11). La línea decorativa no entra:
// es solo adorno.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DOCS = join(dirname(fileURLToPath(import.meta.url)), "..");
// Starlight no exporta su package.json: se llega por node_modules de docs/.
const STARLIGHT = join(DOCS, "node_modules/@astrojs/starlight");

export const TEXT = 4.5;
export const UI = 3;

// ── Colores ────────────────────────────────────────────────────────────

/** "#rgb", "#rrggbb", "hsl(h, s%, l%)" o "rgb(r, g, b)" → [r, g, b] de 0 a 255. */
export function parseColor(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  m = v.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/);
  if (m) {
    const [h, s, l] = [Number(m[1]) / 360, Number(m[2]) / 100, Number(m[3]) / 100];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue = (t) => {
      const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      if (x < 1 / 6) return p + (q - p) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
      return p;
    };
    return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((c) => Math.round(c * 255));
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (m) return [m[1], m[2], m[3]].map(Number);
  throw new Error(`contraste: no sé leer el color «${value}»`);
}

function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** La razón de contraste WCAG entre dos colores. */
export function ratio(a, b) {
  const [la, lb] = [luminance(parseColor(a)), luminance(parseColor(b))];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ── Variables por tema ─────────────────────────────────────────────────

/** Las declaraciones `--x: valor` de cada bloque, con su selector. */
function blocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1].split(",").map((s) => s.trim().replace(/'/g, '"')),
    decls: [...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]),
  }));
}

/** Suma al mapa lo que el bloque declara para ese tema. */
function apply(map, css, theme) {
  for (const b of blocks(css)) {
    const night = b.selectors.includes(":root");
    const day = b.selectors.some((s) => s === ':root[data-theme="light"]');
    if ((theme === "night" && night) || (theme === "day" && (night || day))) {
      for (const [k, v] of b.decls) map.set(k, v.replace(/\s*!important$/, ""));
    }
  }
}

/** El mapa de variables de un tema: primero Starlight, encima la lámina. */
export function themeVars(theme) {
  const map = new Map();
  // Starlight trae el de noche en :root y encima el de día; la lámina, igual.
  const props = readFileSync(join(STARLIGHT, "dist/style/props.css"), "utf8");
  const lamina = readFileSync(join(DOCS, "src/styles/lamina.css"), "utf8");
  // El orden importa: la lámina va fuera de capas y gana a Starlight siempre.
  apply(map, props, "night");
  if (theme === "day") apply(map, props, "day");
  apply(map, lamina, "night");
  if (theme === "day") apply(map, lamina, "day");
  return map;
}

/** Resuelve `var(--x)` en cadena hasta llegar a un color. */
export function resolve(map, value, seen = []) {
  const v = value.trim();
  const m = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (!m) return v.replace(/var\(--sl-hue-(\w+)\)/g, (_, hue) => resolve(map, map.get(`--sl-hue-${hue}`) ?? "0"));
  if (seen.includes(m[1])) throw new Error(`contraste: ciclo en ${[...seen, m[1]].join(" → ")}`);
  const next = map.get(m[1]) ?? m[2];
  if (next === undefined) throw new Error(`contraste: ${m[1]} no está definida`);
  return resolve(map, next, [...seen, m[1]]);
}

// ── Los pares ──────────────────────────────────────────────────────────

// [qué es, color de adelante, color de fondo, mínimo]. Los nombres son
// variables CSS; cada uno se mide en los dos temas.
const FONDOS = [
  ["fondo", "--sl-color-bg"],
  ["superficie", "--sl-color-bg-sidebar"],
];

/** Texto sobre los dos fondos de la página. */
const onBoth = (what, fg, min = TEXT) => FONDOS.map(([name, bg]) => [`${what} / ${name}`, fg, bg, min]);

export const PAIRS = [
  ...onBoth("tinta", "--sl-color-text"),
  ...onBoth("tinta suave (leyendas, logro, pie)", "--lamina-tinta-suave"),
  ...onBoth("títulos h1–h6", "--sl-color-white"),
  ...onBoth("enlace", "--sl-color-text-accent"),
  ...onBoth("enlace al pasar el puntero", "--lamina-titulo"),
  ...onBoth("gris 1 (barra lateral, buscador)", "--sl-color-gray-1"),
  ...onBoth("gris 2 (barra lateral, paginación)", "--sl-color-gray-2"),
  ...onBoth("gris 3 (índice de la página, ayudas)", "--sl-color-gray-3"),
  ["tinta / código en línea", "--sl-color-text", "--sl-color-bg-inline-code", TEXT],
  ["título del sitio / cabecera", "--lamina-titulo", "--sl-color-bg-nav", TEXT],
  ["rótulo del botón primario", "--sl-color-black", "--lamina-accion", TEXT],
  ["página actual en la barra lateral", "--sl-color-text-invert", "--sl-color-text-accent", TEXT],
  ["botón de Probar al pasar el puntero", "--lamina-fondo", "--lamina-accion-alta", TEXT],
  ["buscador: texto / fondo del diálogo", "--sl-color-gray-2", "--sl-color-black", TEXT],
  ["buscador: título de resultado / fondo", "--sl-color-white", "--sl-color-black", TEXT],
  ["buscador: ayuda del campo / fondo", "--sl-color-gray-3", "--sl-color-black", TEXT],
  ["buscador: resultado con foco", "--sl-color-white", "--sl-color-accent-low", TEXT],
  ["aviso «sin traducir»", "--sl-color-orange-high", "--sl-color-orange-low", TEXT],
  ["advertencia: texto", "--sl-color-white", "--sl-color-orange-low", TEXT],
  ["advertencia: título", "--sl-color-orange-high", "--sl-color-orange-low", TEXT],
  ["advertencia: enlace", "--sl-color-orange-high", "--sl-color-orange-low", TEXT],

  ...onBoth("foco (2 px)", "--lamina-foco", UI),
  ...onBoth("borde de control", "--lamina-borde-control", UI),
  ...onBoth("botón primario contra la página", "--lamina-accion", UI),
  ["borde del campo del buscador", "--pagefind-ui-border", "--sl-color-black", UI],
  ["buscador: borde con foco", "--sl-color-accent", "--sl-color-black", UI],
  ["paginación: borde al pasar el puntero", "--sl-color-gray-2", "--sl-color-bg", UI],
  ["casilla marcada de Probar (accent-color)", "--lamina-accion", "--lamina-superficie", UI],
  ["borde de la advertencia", "--sl-color-orange", "--sl-color-orange-low", 1], // adorno: la caja se lee por su fondo
];

/**
 * Los colores del tema de los bloques de código. El tema es uno solo (Monokai,
 * oscuro) y se ve igual de día y de noche, así que cada color se mide contra
 * el fondo del bloque, que es donde de verdad se pinta, y no contra la página.
 */
async function codePairs() {
  const { default: ec } = await import(pathToFileURL(join(DOCS, "ec.config.mjs")).href);
  return ec.themes.flatMap((t) => {
    const bg = t.colors["editor.background"];
    const bar = t.colors["titleBar.activeBackground"];
    const fgs = new Map([["texto", t.colors["editor.foreground"]], ["número de línea", t.colors["editorLineNumber.foreground"]]]);
    for (const tok of t.tokenColors) fgs.set(`sintaxis ${tok.scope[0]}`, tok.settings.foreground);
    const rows = [...fgs].map(([what, fg]) => ({ what: `código: ${what} / bloque`, fg, bg, min: TEXT }));
    rows.push({ what: "código: título / barra", fg: t.colors["titleBar.activeForeground"], bg: bar, min: TEXT });
    rows.push({ what: "código: título / pestaña", fg: t.colors["tab.activeForeground"], bg: t.colors["tab.activeBackground"], min: TEXT });
    rows.push({ what: "código: borde del botón de copiar", fg: ec.styleOverrides.frames.inlineButtonBorder, bg, min: UI });
    rows.push({ what: "código: foco", fg: t.colors.focusBorder, bg, min: UI });
    rows.push({ what: "código: aviso de copiado", fg: ec.styleOverrides.frames.tooltipSuccessForeground, bg: ec.styleOverrides.frames.tooltipSuccessBackground, min: TEXT });
    return ["day", "night"].flatMap((theme) => rows.map((r) => ({ theme, ...r })));
  });
}

/** El borde del campo del buscador que fija lamina.css, si lo fija. */
function searchBorder() {
  const lamina = readFileSync(join(DOCS, "src/styles/lamina.css"), "utf8");
  const b = blocks(lamina).find((x) => x.selectors.includes("#starlight__search"));
  return b?.decls.find(([k]) => k === "--pagefind-ui-border")?.[1];
}

/** Todas las medidas: una fila por par y por tema. */
export async function measureAll() {
  const rows = [];
  for (const theme of ["day", "night"]) {
    const vars = themeVars(theme);
    // El buscador define su borde dentro de #starlight__search: Starlight
    // pone el gris 5; si la lámina lo cambia, manda la lámina.
    vars.set("--pagefind-ui-border", searchBorder() ?? "var(--sl-color-gray-5)");
    for (const [what, fg, bg, min] of PAIRS) {
      rows.push({ theme, what, fg: resolve(vars, `var(${fg})`), bg: resolve(vars, `var(${bg})`), min });
    }
  }
  rows.push(...(await codePairs()));
  return rows.map((r) => ({ ...r, ratio: ratio(r.fg, r.bg) }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const rows = await measureAll();
  const bad = rows.filter((r) => r.ratio < r.min);
  for (const r of rows) {
    const mark = r.ratio < r.min ? "FALLA" : "ok   ";
    console.log(`${mark} ${r.theme.padEnd(5)} ${r.ratio.toFixed(2).padStart(5)}:1 (≥${r.min})  ${r.fg} sobre ${r.bg}  ${r.what}`);
  }
  console.log(`\n${rows.length} pares, ${bad.length} bajo el mínimo`);
  process.exit(bad.length ? 1 : 0);
}
