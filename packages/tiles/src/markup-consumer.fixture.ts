// Solo para las pruebas (markup-contract.test.ts): copias congeladas del código
// de un consumidor que lee el SVG de las losetas como texto, sin DOM.
//
// Ese consumidor recibe un cuadro (un SVG con muchas losetas puestas en una
// mesa), lo revisa etiqueta por etiqueta, busca con expresiones regulares los
// campos pintados y las losetas, renombra ids y separa el cuadro en piezas:
//
//   cuadro (SVG) ──► checkSafe     ¿solo etiquetas de la lista? ¿pesa menos del tope?
//                ──► TINT          los campos pintados, y cuál es el de la jugada
//                ──► TILE          dónde quedó cada loseta
//                ──► renamed       los ids bt-… pasan a otro prefijo
//                ──► readFrame     el cuadro en piezas: losetas, marcos y meeples
//
//   TileArt ──► markup  su propio renderizador: el elemento a texto, sin react-dom
//
// Si el marcado de TileArt cambia de forma, a ese consumidor se le rompe todo
// esto sin que nada le avise. Por eso las copias viven aquí, tal cual, y la
// prueba les pasa la salida real de TileArt.
//
// Ojo: son copias, no código nuestro. No las arregles ni las "mejores" aquí: si
// una deja de calzar con el dibujo, el que se rompe es el consumidor, y eso es
// justo lo que la prueba tiene que gritar. Solo se cambian si el consumidor
// cambió primero.
import { createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { inlineColors } from "./palette";
import { TileArt, type FieldTint, type TileDetail } from "./TileArt";
import type { BaseTile, Turn } from "./tiles";

// ─── El revisor de etiquetas y el lector del cuadro (copia congelada) ───────

export type FilmPiece = { key: string; svg: string; in: number; out: number | null; x: number; y: number; lying: boolean };
type Film = { tiles: { x: number; y: number; svg: string }[] };

export const TAGS = new Set(["g", "defs", "clipPath", "rect", "path", "pattern", "image", "use", "circle", "ellipse", "line", "polygon", "polyline", "metadata"]);
export const MAX_SVG = 1024 * 1024;

// Una etiqueta completa, con sus atributos entre comillas y sin < ni > adentro:
// así lo que se revisa aquí es lo mismo que va a leer el navegador.
export const TAG = /<\/?([a-zA-Z]+)((?:\s+[\w:-]+=(?:"[^"<>]*"|'[^'<>]*'))*)\s*\/?>/g;

export function checkSafe(svg: string): void {
  if (svg.length > MAX_SVG) throw new Error("cuadro demasiado grande");
  if (/<[!?]/.test(svg)) throw new Error("cuadro con declaraciones");
  if (/[<>]/.test(svg.replace(TAG, ""))) throw new Error("cuadro mal formado");
  for (const m of svg.matchAll(TAG)) {
    if (m[1] !== "svg" && !TAGS.has(m[1])) throw new Error(`etiqueta no permitida: ${m[1].slice(0, 20)}`);
    // Un carácter escapado podría esconder una dirección
    if (m[2].includes("&#")) throw new Error("cuadro con caracteres escapados");
    if (/(^|[\s"'/])on[a-z]+\s*=/i.test(m[2])) throw new Error("cuadro con eventos");
    for (const h of m[2].matchAll(/href\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+)/gi)) {
      const to = h[2] ?? h[3] ?? h[1];
      if (!/^#[\w-]+$/.test(to) && !/^data:image\/(png|webp|jpeg|svg\+xml)[;,]/.test(to)) throw new Error("cuadro con enlaces externos");
    }
    if (/url\((?!["']?#)/i.test(m[2]) || /@import/i.test(m[2])) throw new Error("cuadro con recursos externos");
  }
}

/** Los elementos de primer nivel del SVG, en orden de dibujo. */
function topLevel(svg: string): string[] {
  const open = svg.indexOf(">");
  const close = svg.lastIndexOf("</svg>");
  if (!svg.startsWith("<svg") || open < 0 || close < 0) throw new Error("el cuadro no es un SVG");
  const body = svg.slice(open + 1, close);
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (const m of body.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    const at = m.index;
    if (m[1]) depth--;
    else {
      if (depth === 0) start = at;
      if (!m[3]) depth++;
    }
    if (depth < 0) throw new Error("cuadro mal cerrado");
    if (depth === 0) out.push(body.slice(start, at + m[0].length));
  }
  if (depth !== 0) throw new Error("cuadro mal cerrado");
  return out;
}

const cell = (n: number) => Math.floor(n / 100);
const attr = (el: string, name: string) => Number(new RegExp(`\\s${name}="(-?[\\d.]+)"`).exec(el)?.[1] ?? NaN);

export type Frame = { defs: string; tiles: Film["tiles"]; glow: [number, number][]; pieces: Omit<FilmPiece, "in" | "out">[] };

/** El lector del cuadro: qué hace el consumidor con cada elemento de primer nivel (no dibuja nada, separa). */
export function readFrame(svg: string): Frame {
  checkSafe(svg);
  const f: Frame = { defs: "", tiles: [], glow: [], pieces: [] };
  for (const el of topLevel(svg)) {
    if (el.startsWith("<metadata")) continue;
    if (el.startsWith("<defs")) {
      f.defs += el;
      continue;
    }
    const tile = /^<g transform="translate\((-?\d+) (-?\d+)\)">/.exec(el);
    if (tile) {
      f.tiles.push({ x: Number(tile[1]) / 100, y: Number(tile[2]) / 100, svg: el.slice(tile[0].length, -"</g>".length) });
      continue;
    }
    if (el.startsWith("<rect")) {
      // El marco de 96 es la loseta recién puesta; los de 92, el elemento
      if (attr(el, "width") < 95) f.glow.push([cell(attr(el, "x")), cell(attr(el, "y"))]);
      continue;
    }
    const use = /<use href="#(standing|lying)-([a-z]+)" transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)"/.exec(el);
    if (!use) throw new Error("cuadro con un dibujo que no se reconoce");
    const [w, h] = use[1] === "lying" ? [100, 100] : [76, 96];
    const x = cell(Number(use[3]) + (w * Number(use[5])) / 2);
    const y = cell(Number(use[4]) + (h * Number(use[5])) / 2);
    f.pieces.push({ key: `${use[2]}:${x},${y}`, svg: el, x, y, lying: use[1] === "lying" });
  }
  if (!f.tiles.length) throw new Error("cuadro sin losetas");
  return f;
}

/** Los ids del desenlace no pueden chocar con los de las losetas ya puestas. */
export const renamed = (svg: string) => svg.replace(/(id="|url\(#)bt-/g, "$1fin-");

// Los campos con dueño vienen pintados: un relleno aparte sobre el pasto.
export const TINT = /<rect x="0" y="0" width="100" height="100" fill="([^"]+)" clip-path="url\(#bt-\d+-F\d\)"( data-play="1")?><\/rect>/g;

// ─── Dónde está cada loseta en el cuadro (copia congelada, otro archivo del consumidor) ───

export const TILE = /<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)[^"]*"><g[^>]*><clipPath id="bt-\d+"/g;

export const tilesOf = (svg: string) => [...svg.matchAll(TILE)].map((t) => [Number(t[1]), Number(t[2])] as const);

// ─── Su propio renderizador (copia congelada, otro archivo del consumidor) ──
//
// Ese consumidor no puede usar react-dom/server donde dibuja (su framework no
// lo deja importar desde una ruta), así que convierte TileArt en texto a mano:
// llama a cada componente como función, recorre el árbol y pasa los props de
// camelCase a guiones (salvo viewBox). Por eso TileArt no puede traer un prop
// con valor true, un xlinkHref ni nada que React escriba distinto: este
// renderizador lo escribiría a su manera y el SVG saldría otro.

export const escaped = (value: unknown) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
/** Los únicos atributos de SVG que conservan su mayúscula; el resto va con guion (strokeWidth → stroke-width). */
export const CAMEL = new Set(["viewBox"]);

/**
 * El SVG de un componente sin estado, como texto. Next no deja importar
 * react-dom/server desde una ruta, y para trazos planos basta con esto.
 */
export function markup(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(markup).join("");
  if (typeof node === "string" || typeof node === "number") return escaped(node);
  if (!isValidElement<Record<string, unknown>>(node)) return "";
  const { type, props } = node;
  const children = props.children as ReactNode;
  if (type === Fragment) return markup(children);
  if (typeof type === "function") return markup((type as (p: typeof props) => ReactNode)(props));
  const attributes = Object.entries(props)
    .filter(([name, value]) => name !== "children" && value !== undefined && value !== null && value !== false)
    .map(([name, value]) => ` ${CAMEL.has(name) ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${escaped(value)}"`)
    .join("");
  return `<${type}${attributes}>${markup(children)}</${type}>`;
}

// ─── Cómo arma hoy el cuadro quien lo genera (la forma, sin la partida) ─────
//
// Del lado que genera los cuadros solo importa la forma del SVG: cada loseta
// va dentro de un <g transform="translate(x y)"> sin nada más, con uid igual
// a su número de jugada, y el cuadro entero pasa por inlineColors. El resto
// (marcos, meeples, el patrón del empate) se copia con lo justo para que el
// lector del cuadro tenga lo que encuentra de verdad.
//
// El detalle lo elige el encuadre: quien genera los cuadros pide
// detailFor(350 · 100 / ancho de la caja), así que un tablero de más de unas
// 4 columnas sale en mini o en micro, no en full. Por eso boardFrame recibe el
// detalle y la prueba lee los tres.

const UNIT = 100;
const MARGIN = 12;
const RATIO = 4 / 3;
/** Los rellenos de los campos con dueño y el patrón del empate. */
export const FIELD_TINT = { red: "#eba08c", blue: "#8db8ea", yellow: "#efd46a", green: "#5fae6b", pink: "#e88fcf" } as const;
const TIE_STRIPE = UNIT / 3;
const GLOW = "#e8b93a";
/** Una imagen mínima: el revisor solo mira que sea data:image. */
const PIXEL = "data:image/png;base64,iVBORw0KGgo=";

/** La caja en unidades, ensanchada hasta 4:3 sin cortar ninguna loseta. */
function frameBox(cells: readonly { x: number; y: number }[]) {
  const xs = cells.map(({ x }) => x);
  const ys = cells.map(({ y }) => y);
  const boardWidth = (Math.max(...xs) - Math.min(...xs) + 1) * UNIT + 2 * MARGIN;
  const boardHeight = (Math.max(...ys) - Math.min(...ys) + 1) * UNIT + 2 * MARGIN;
  const height = Math.ceil(Math.max(boardHeight, boardWidth / RATIO) / 3) * 3;
  const width = height * RATIO;
  return {
    x: Math.min(...xs) * UNIT - MARGIN - (width - boardWidth) / 2,
    y: Math.min(...ys) * UNIT - MARGIN - (height - boardHeight) / 2,
    width,
    height,
  };
}

/** Una loseta puesta en la mesa: en qué casilla, con qué giro y qué campos lleva pintados. */
export type Placed = { t: BaseTile; turn: Turn; x: number; y: number; tints: readonly FieldTint[] };

/**
 * Un cuadro como el que lee el consumidor: las losetas, un marco sobre el
 * elemento (`glow`), el de la loseta recién puesta (la última) y un meeple
 * parado en ella. Devuelve el SVG ya con los colores escritos.
 */
export function boardFrame(placed: readonly Placed[], glow: { x: number; y: number }, detail: TileDetail = "full"): string {
  const box = frameBox(placed);
  const newest = placed[placed.length - 1];
  const h = createElement;
  const frame: ReactElement = h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", viewBox: `${box.x} ${box.y} ${box.width} ${box.height}`, width: 1200, height: 900 },
    h("metadata", null, "Cuadro de prueba."),
    h(
      "defs",
      null,
      h(
        "pattern",
        { id: "tie", width: TIE_STRIPE, height: TIE_STRIPE, patternUnits: "userSpaceOnUse" },
        h("rect", { width: TIE_STRIPE, height: TIE_STRIPE, fill: FIELD_TINT.red }),
        h("path", { d: `M0 0 L${TIE_STRIPE / 2} 0 L0 ${TIE_STRIPE / 2}Z`, fill: FIELD_TINT.blue }),
      ),
      ...["red", "blue"].map((seat) => h("g", { key: seat }, h("image", { id: `standing-${seat}`, href: PIXEL, width: 76, height: 96 }), h("image", { id: `lying-${seat}`, href: PIXEL, width: 100, height: 100 }))),
    ),
    ...placed.map((tile, index) => h("g", { key: index, transform: `translate(${tile.x * UNIT} ${tile.y * UNIT})` }, h(TileArt, { t: tile.t, turn: tile.turn, detail, uid: String(index), tints: tile.tints }))),
    h("rect", { x: glow.x * UNIT + 4, y: glow.y * UNIT + 4, width: "92", height: "92", rx: "5", fill: "none", stroke: GLOW, strokeWidth: "6" }),
    h("rect", { x: newest.x * UNIT + 2, y: newest.y * UNIT + 2, width: "96", height: "96", rx: "6", fill: "none", stroke: "#c93a9a", strokeWidth: "8" }),
    h("use", { href: "#standing-red", transform: `translate(${newest.x * UNIT + 12} ${newest.y * UNIT + 2}) scale(1)` }),
  );
  return inlineColors(renderToStaticMarkup(frame));
}
