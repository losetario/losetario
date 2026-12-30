// Geometría mínima sobre los trazos del propio dibujo. No sale del paquete.
//
//   leer      flatten: un trazo como puntos, para preguntar qué hay en un lugar
//             (tools/survey.ts mide con eso dónde va cada meeple, y drawn.ts responde
//             qué se ve en un punto).
//   mover     turnPath y shiftPath: el mismo trazo girado con la loseta o
//             corrido. TileArt entrega el dibujo ya girado, sin `transform`.
//   recorrer  outline: un contorno cerrado hecho de esquinas y de caminos
//             (fields.ts: la forma de cada campo sigue la curva del camino).
//
// Solo entiende lo que usa tiles.ts: M, L, H, V, Q, C y Z, en mayúsculas.
// Cualquier otra orden es un error, no algo que se salte, y un número que
// falta también (ver pathReader, que también le arma su lector a raster.ts).
import { toTurn, type Turn } from "./turn";

export type Pt = [number, number];

/** Un tramo con sus puntos absolutos: M y L traen uno, Q dos, C tres y Z ninguno. */
export type Step = { cmd: "M" | "L" | "Q" | "C" | "Z"; pts: Pt[] };

const PAIRS = { M: 1, L: 1, Q: 2, C: 3 } as const;

/** Un número como los escribe SVG: con signo, con punto, con exponente. */
const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?`;

/**
 * Quien lee trazos en este paquete. Hay dos lectores y los dos se arman aquí,
 * para que entiendan los números igual y fallen igual:
 *
 *     paths.ts          M L H V Q C Z, en mayúscula       girar, correr, recorrer
 *     tools/raster.ts   esas, sus minúsculas y el arco    pintar en la grilla al medir
 *
 * `orders` son las órdenes que ese lector entiende (una letra cada una),
 * `name` es cómo se llama en sus errores y `verb` lo que no supo hacer.
 *
 * No hay una lista de letras prohibidas: se sacan las órdenes y los números, y
 * lo que sobre tiene que ser solo espacio o comas. Saltarse algo en silencio
 * giraría o mediría un trazo distinto del que se dibuja, y nadie se enteraría.
 *
 *     "M0 50L100 50"      → ["M", "0", "50", "L", "100", "50"]
 *     "M0 50L+1e2 50"     → ["M", "0", "50", "L", "+1e2", "50"]
 *     "M0 50S10 0 20 5"   → error: aquí nadie lee la S
 *     "M0 50L1e 50"       → error: esa "e" no es parte de ningún número
 */
export function pathReader(orders: string, name: string, verb: string) {
  const PIECE = new RegExp(`[${orders}]|${NUMBER}`, "g");
  const ORDER = new RegExp(`^[${orders}]$`);

  /** ¿Es una orden este pedazo? (y no un número ni el final del trazo) */
  const isOrder = (piece: string | undefined): piece is string => piece !== undefined && ORDER.test(piece);

  /** El trazo en pedazos: sus órdenes y sus números. */
  function tokens(d: string): string[] {
    const unknown = /[^\s,]+/.exec(d.replace(PIECE, " "));
    if (unknown) {
      const what = /^[A-Za-z]$/.test(unknown[0]) ? `la orden "${unknown[0]}"` : `"${unknown[0]}"`;
      throw new Error(`${name} no sabe ${verb} ${what} de este trazo: ${d.slice(0, 80)}`);
    }
    return d.match(PIECE) ?? [];
  }

  /**
   * El número que tiene que venir en este pedazo. Si el trazo se acabó, si lo
   * que viene es una orden o si el número no cabe (1e400 es infinito), falla:
   * leerlo igual dejaría un NaN o un infinito en el dibujo, y se comería la
   * orden siguiente.
   *
   *     "M0 50L100"       → error: a la L le falta su segundo número
   *     "M0 50 10L100 50" → error: ese 10 quedó sin pareja y la L llegó antes
   *     "M0 50L1e400 50"  → error: eso no es un lugar de la loseta
   */
  function need(piece: string | undefined, d: string): number {
    const value = piece === undefined || isOrder(piece) ? NaN : Number(piece);
    if (!Number.isFinite(value)) {
      const found = piece === undefined ? "el final" : isOrder(piece) ? `la orden "${piece}"` : `"${piece}", que no cabe en un número`;
      throw new Error(`${name} esperaba un número y encontró ${found} en este trazo: ${d.slice(0, 80)}`);
    }
    return value;
  }

  return { isOrder, tokens, need };
}

const { isOrder, tokens, need } = pathReader("MLHVQCZ", "paths.ts", "leer");

/** Un trazo como tramos. H y V pasan a L: girados dejan de ser horizontales. */
export function steps(d: string): Step[] {
  const tok = tokens(d);
  const out: Step[] = [];
  let i = 0;
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  let cmd = "";
  const num = () => need(tok[i++], d);
  while (i < tok.length) {
    if (isOrder(tok[i])) cmd = tok[i++];
    if (cmd === "Z") {
      out.push({ cmd: "Z", pts: [] });
      cur = start;
      cmd = "";
    } else if (cmd === "H" || cmd === "V") {
      cur = cmd === "H" ? [num(), cur[1]] : [cur[0], num()];
      out.push({ cmd: "L", pts: [cur] });
    } else if (cmd === "M" || cmd === "L" || cmd === "Q" || cmd === "C") {
      const pts: Pt[] = [];
      for (let k = 0; k < PAIRS[cmd]; k++) pts.push([num(), num()]);
      cur = pts[pts.length - 1];
      out.push({ cmd, pts });
      if (cmd === "M") {
        start = cur;
        cmd = "L"; // tras un M, los pares que siguen son líneas
      }
    } else throw new Error(`paths.ts encontró el número ${tok[i]} sin una orden que lo reciba en este trazo: ${d.slice(0, 80)}`);
  }
  return out;
}

const short = (value: number) => String(Math.round(value * 10) / 10);

/** Los tramos como trazo compacto: un decimal, y H o V donde la línea es recta. */
export function trace(list: readonly Step[]): string {
  let d = "";
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  const add = (values: number[]) => {
    values.forEach((value, index) => {
      const text = short(value);
      d += index && !text.startsWith("-") ? ` ${text}` : text;
    });
  };
  for (const { cmd, pts } of list) {
    if (cmd === "Z") {
      d += "Z";
      cur = start;
      continue;
    }
    const end = pts[pts.length - 1];
    if (cmd === "L" && short(end[1]) === short(cur[1])) {
      d += "H";
      add([end[0]]);
    } else if (cmd === "L" && short(end[0]) === short(cur[0])) {
      d += "V";
      add([end[1]]);
    } else {
      d += cmd;
      add(pts.flat());
    }
    cur = end;
    if (cmd === "M") start = end;
  }
  return d;
}

// Los trazos ya girados, por "giro trazo". Casi todos salen del catálogo (las
// 24 losetas en sus cuatro giros llenan unos 230), pero el trazo viene del
// objeto loseta, y quien usa el paquete puede pasarle a TileArt una loseta
// armada a mano, con sus propios caminos. Sin tope, cada loseta inventada
// dejaría sus trazos guardados para siempre.
//
// Por eso tiene un tope: al llegar a TURNED_MAX se bota el más antiguo (un Map
// recuerda el orden en que entraron). Botar uno solo cuesta volver a girarlo
// si se pide otra vez; el resultado es el mismo.
//
//   entra "90 M0 0…"  ──►  [ más antiguo │ … │ más nuevo ]  ──►  sobra uno: se bota el de la izquierda
const TURNED = new Map<string, string>();
/** Cuántos trazos girados se guardan como mucho: más de cuatro veces lo que llena el catálogo. */
export const TURNED_MAX = 1024;

/** El trazo girado con la loseta: `turn` grados en sentido horario, en torno a su centro. */
export function turnPath(d: string, anyTurn: Turn): string {
  // El giro se limpia antes de armar la clave: un "90" de texto no debe dejar guardado un trazo sin girar.
  const turn = toTurn(anyTurn);
  const key = `${turn} ${d}`;
  let out = TURNED.get(key);
  if (out === undefined) {
    const spin = ([x, y]: Pt): Pt => (turn === 90 ? [100 - y, x] : turn === 180 ? [100 - x, 100 - y] : turn === 270 ? [y, 100 - x] : [x, y]);
    out = trace(steps(d).map(({ cmd, pts }) => ({ cmd, pts: pts.map(spin) })));
    if (TURNED.size >= TURNED_MAX) TURNED.delete(TURNED.keys().next().value as string);
    TURNED.set(key, out);
  }
  return out;
}

/**
 * Cuántos trazos girados hay guardados. Solo para la prueba del tope: no sale
 * por ninguna puerta del paquete.
 */
export const turnedPathsCached = (): number => TURNED.size;

/** El trazo corrido (dx, dy). */
export const shiftPath = (d: string, dx: number, dy: number): string => trace(steps(d).map(({ cmd, pts }) => ({ cmd, pts: pts.map(([x, y]): Pt => [x + dx, y + dy]) })));

const same = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;

/**
 * Un contorno cerrado. Cada parte es una esquina (se llega en línea recta) o
 * un camino, que se recorre desde donde esté el lápiz: hacia adelante si el
 * lápiz está en su comienzo, hacia atrás si está en su final.
 *
 *     outline([0, 0], [100, 0], [100, 50], camino)      el campo sobre el camino
 *
 *     (0,0) ──────────── (100,0)
 *       │                   │
 *       ╰─╮  ← camino ╭─────╯ (100,50)
 *         ╰───────────╯
 */
export function outline(...parts: readonly (Pt | string)[]): string {
  const out: Step[] = [];
  let cur: Pt | null = null;
  for (const part of parts) {
    if (typeof part !== "string") {
      out.push({ cmd: cur ? "L" : "M", pts: [part] });
      cur = part;
      continue;
    }
    const road = steps(part);
    const from = road[0].pts[0];
    const to = road[road.length - 1].pts.slice(-1)[0];
    if (!cur) throw new Error("un contorno empieza por una esquina");
    if (same(cur, from)) out.push(...road.slice(1));
    else if (same(cur, to)) {
      // Hacia atrás: cada tramo termina donde empezaba, con sus puntos de control al revés
      for (let k = road.length - 1; k >= 1; k--) {
        const begin = road[k - 1].pts.slice(-1)[0];
        out.push({ cmd: road[k].cmd, pts: [...road[k].pts.slice(0, -1).reverse(), begin] });
      }
    } else throw new Error(`el camino ${part} no pasa por ${cur}`);
    cur = same(cur, from) ? to : from;
  }
  out.push({ cmd: "Z", pts: [] });
  return trace(out);
}

/** Un trazo SVG simple (M, L, H, V, Q, C, Z) como polilínea. */
export function flatten(d: string): Pt[] {
  const tok = tokens(d);
  const out: Pt[] = [];
  let i = 0;
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  let cmd = "";
  const num = () => need(tok[i++], d);
  while (i < tok.length) {
    if (isOrder(tok[i])) cmd = tok[i++];
    if (cmd === "M") {
      cur = [num(), num()];
      start = cur;
      out.push(cur);
      cmd = "L";
    } else if (cmd === "L") {
      cur = [num(), num()];
      out.push(cur);
    } else if (cmd === "H") {
      cur = [num(), cur[1]];
      out.push(cur);
    } else if (cmd === "V") {
      cur = [cur[0], num()];
      out.push(cur);
    } else if (cmd === "Q") {
      const c: Pt = [num(), num()];
      const e: Pt = [num(), num()];
      for (let k = 1; k <= 16; k++) {
        const t = k / 16;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        out.push([a * cur[0] + b * c[0] + t * t * e[0], a * cur[1] + b * c[1] + t * t * e[1]]);
      }
      cur = e;
    } else if (cmd === "C") {
      const c1: Pt = [num(), num()];
      const c2: Pt = [num(), num()];
      const e: Pt = [num(), num()];
      for (let k = 1; k <= 16; k++) {
        const t = k / 16;
        const u = 1 - t;
        out.push([
          u * u * u * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0],
          u * u * u * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1],
        ]);
      }
      cur = e;
    } else if (cmd === "Z") {
      out.push(start);
      cur = start;
      cmd = "";
    } else throw new Error(`paths.ts encontró el número ${tok[i]} sin una orden que lo reciba en este trazo: ${d.slice(0, 80)}`);
  }
  return out;
}

/** ¿Está el punto dentro del polígono? */
export function inside(p: Pt, poly: Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
