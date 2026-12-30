// Una grilla para medir sobre el dibujo. Solo la usa survey.ts (al rehacer la
// tabla de baked.ts) y las pruebas: nada de esto corre al mostrar una loseta.
//
// La loseta de 100×100 se cuadricula en celdas de media unidad (200×200):
//
//   pintar     un trazo SVG de los que arma shapes.ts → las celdas que tapa
//   distancia  de cada celda a la celda marcada más cercana (exacta)
//   sumar      cuánto hay bajo una caja, o bajo la silueta de un meeple, sin
//              recorrerla celda por celda
import { inside, pathReader, type Pt } from "../src/paths";

/**
 * El largo de (dx, dy). Con Math.sqrt y no Math.hypot: la raíz redondea igual
 * en todas las máquinas, y la tabla tiene que salir idéntica en todas.
 */
export const far = (dx: number, dy: number): number => Math.sqrt(dx * dx + dy * dy);

/** Celdas por unidad y por lado de la loseta. */
export const RES = 2;
export const N = 100 * RES;

// El mismo lector de paths.ts, con más órdenes: aquí también llegan los trazos
// de shapes.ts, que escribe en relativo (minúsculas) y usa arcos.
const SVG = pathReader("MmLlHhVvQqCcAaZz", "raster.ts", "medir");

/**
 * Un trazo SVG como polígonos cerrados, uno por cada "M … z". Entiende lo que
 * escriben shapes.ts y tiles.ts: M L H V Q C Z en mayúscula (absoluto) o en
 * minúscula (relativo), y los arcos (A, a), que toma como una recta hasta su
 * final: los que hay van dentro de otra figura o se pintan aparte como óvalos.
 * Con cualquier otra orden falla, a propósito, y con un número que falta
 * también: así nadie dibuja algo que el levantamiento no ve.
 */
export function polygonsOf(d: string): Pt[][] {
  // Una orden que no conoce (S, T…) no se salta en silencio: mediría otra cosa que lo que se dibuja
  const tokens = SVG.tokens(d);
  const out: Pt[][] = [];
  let poly: Pt[] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  let cmd = "";
  // Un número que falta tampoco se inventa: quedaría un NaN pintando la grilla
  const num = () => SVG.need(tokens[i++], d);
  const close = () => {
    if (poly.length > 1) out.push(poly);
    poly = [];
  };
  const curve = (points: Pt[]) => {
    // Bézier de 2 o 3 puntos de control desde (x, y), en 16 tramos (una muralla entera se desvía menos de 0,15)
    const all: Pt[] = [[x, y], ...points];
    for (let k = 1; k <= 16; k++) {
      const t = k / 16;
      let level = all;
      while (level.length > 1) level = level.slice(1).map((point, j): Pt => [level[j][0] + (point[0] - level[j][0]) * t, level[j][1] + (point[1] - level[j][1]) * t]);
      poly.push(level[0]);
    }
    [x, y] = points[points.length - 1];
  };
  while (i < tokens.length) {
    if (SVG.isOrder(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0;
    const by = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case "M":
        close();
        [x, y] = [bx + num(), by + num()];
        poly.push([x, y]);
        cmd = rel ? "l" : "L"; // tras un M, los pares que siguen son líneas
        break;
      case "L":
        [x, y] = [bx + num(), by + num()];
        poly.push([x, y]);
        break;
      case "H":
        x = bx + num();
        poly.push([x, y]);
        break;
      case "V":
        y = by + num();
        poly.push([x, y]);
        break;
      case "Q":
        curve([[bx + num(), by + num()], [bx + num(), by + num()]]);
        break;
      case "C":
        curve([[bx + num(), by + num()], [bx + num(), by + num()], [bx + num(), by + num()]]);
        break;
      case "A":
        for (let skipped = 0; skipped < 5; skipped++) num(); // radios, giro y las dos banderas: no se usan, pero tienen que estar
        [x, y] = [bx + num(), by + num()];
        poly.push([x, y]);
        break;
      case "Z":
        if (poly.length) [x, y] = poly[0];
        close();
        cmd = "";
        break;
      default:
        throw new Error(`un trazo no puede traer números sueltos sin una orden antes: ${d.slice(0, 80)}`);
    }
  }
  close();
  return out;
}

/** Pinta `value` en las celdas cuyo centro cae dentro del polígono. */
export function fillPolygon(grid: Uint8Array, points: readonly Pt[], value: number): void {
  let top = Infinity;
  let bottom = -Infinity;
  let left = Infinity;
  let right = -Infinity;
  for (const [px, py] of points) {
    if (px < left) left = px;
    if (px > right) right = px;
    if (py < top) top = py;
    if (py > bottom) bottom = py;
  }
  const poly = points as Pt[];
  for (let j = Math.max(0, Math.floor(top * RES)); j <= Math.min(N - 1, Math.ceil(bottom * RES)); j++)
    for (let k = Math.max(0, Math.floor(left * RES)); k <= Math.min(N - 1, Math.ceil(right * RES)); k++) if (inside([(k + 0.5) / RES, (j + 0.5) / RES], poly)) grid[j * N + k] = value;
}

/** Pinta un disco (o un óvalo) con centro en (cx, cy). */
export function fillOval(grid: Uint8Array, cx: number, cy: number, rx: number, ry: number, value: number): void {
  for (let j = Math.max(0, Math.floor((cy - ry) * RES)); j <= Math.min(N - 1, Math.ceil((cy + ry) * RES)); j++)
    for (let k = Math.max(0, Math.floor((cx - rx) * RES)); k <= Math.min(N - 1, Math.ceil((cx + rx) * RES)); k++) {
      const dx = ((k + 0.5) / RES - cx) / rx;
      const dy = ((j + 0.5) / RES - cy) / ry;
      if (dx * dx + dy * dy <= 1) grid[j * N + k] = value;
    }
}

/** Pinta un trazo grueso: un disco de radio `radius` cada cuarto de unidad a lo largo de la línea. */
export function strokeLine(grid: Uint8Array, line: readonly Pt[], radius: number, value: number): void {
  for (let k = 1; k < line.length; k++) {
    const [ax, ay] = line[k - 1];
    const [bx, by] = line[k];
    const steps = Math.max(1, Math.ceil(far(bx - ax, by - ay) * 4));
    for (let step = 0; step <= steps; step++) fillOval(grid, ax + ((bx - ax) * step) / steps, ay + ((by - ay) * step) / steps, radius, radius, value);
  }
}

/** Pinta las figuras de un trazo SVG, con `grow` unidades de más alrededor (la tinta del contorno: medio trazo). */
export function fillPath(grid: Uint8Array, d: string, value: number, grow: number): void {
  for (const poly of polygonsOf(d)) {
    fillPolygon(grid, poly, value);
    if (grow > 0) strokeLine(grid, [...poly, poly[0]], grow, value);
  }
}

/**
 * La distancia (en unidades) del centro de cada celda al centro de la celda
 * marcada más cercana. Exacta, en dos pasadas (columnas y después filas), con
 * el método de la envolvente de parábolas.
 */
export function distances(marked: Uint8Array): Float64Array {
  const FAR = 1e9;
  const squared = new Float64Array(N * N);
  // Pasada 1: en cada columna, la distancia vertical a la celda marcada más cercana
  for (let k = 0; k < N; k++) {
    let d = FAR;
    for (let j = 0; j < N; j++) {
      d = marked[j * N + k] ? 0 : d + 1;
      squared[j * N + k] = d;
    }
    d = FAR;
    for (let j = N - 1; j >= 0; j--) {
      d = marked[j * N + k] ? 0 : d + 1;
      if (d < squared[j * N + k]) squared[j * N + k] = d;
      squared[j * N + k] = squared[j * N + k] >= FAR ? FAR * FAR : squared[j * N + k] * squared[j * N + k];
    }
  }
  // Pasada 2: en cada fila, la envolvente inferior de las parábolas de cada columna
  const out = new Float64Array(N * N);
  const vertex = new Int32Array(N);
  const from = new Float64Array(N + 1);
  const row = new Float64Array(N);
  for (let j = 0; j < N; j++) {
    for (let k = 0; k < N; k++) row[k] = squared[j * N + k];
    let last = 0;
    vertex[0] = 0;
    from[0] = -Infinity;
    from[1] = Infinity;
    for (let k = 1; k < N; k++) {
      let cross = 0;
      for (;;) {
        const v = vertex[last];
        cross = (row[k] + k * k - (row[v] + v * v)) / (2 * k - 2 * v);
        if (cross > from[last]) break;
        last--;
      }
      last++;
      vertex[last] = k;
      from[last] = cross;
      from[last + 1] = Infinity;
    }
    last = 0;
    for (let k = 0; k < N; k++) {
      while (from[last + 1] < k) last++;
      const v = vertex[last];
      out[j * N + k] = Math.sqrt((k - v) * (k - v) + row[v]) / RES;
    }
  }
  return out;
}

/**
 * Sumas por fila: `sums[j * (N + 1) + k]` es lo que suman las celdas de la
 * fila j a la izquierda de la columna k. Con eso, un tramo de una fila se
 * suma con una resta.
 */
export function rowSums(values: Int32Array | Uint8Array): Int32Array {
  const sums = new Int32Array(N * (N + 1));
  for (let j = 0; j < N; j++) {
    let run = 0;
    for (let k = 0; k < N; k++) {
      run += values[j * N + k];
      sums[j * (N + 1) + k + 1] = run;
    }
  }
  return sums;
}

/** Lo que suman las celdas bajo una caja (en unidades de la loseta), con las sumas por fila. */
export function boxSum(sums: Int32Array, left: number, top: number, right: number, bottom: number): number {
  const k0 = Math.max(0, Math.min(N, Math.round(left * RES)));
  const k1 = Math.max(0, Math.min(N, Math.round(right * RES)));
  let total = 0;
  for (let j = Math.max(0, Math.round(top * RES)); j < Math.min(N, Math.round(bottom * RES)); j++) total += sums[j * (N + 1) + k1] - sums[j * (N + 1) + k0];
  return total;
}

/**
 * ¿Toca la caja alguna celda marcada, aunque sea en parte?
 *
 * `boxSum` lleva cada borde de la caja a la raya de celda más cercana: sirve
 * para contar, pero deja fuera la celda que la caja tapa en menos de la mitad
 * (por la izquierda y por arriba, también la que tapa justo hasta la mitad):
 * hasta un cuarto de unidad por lado. Para asegurar un aire hay que mirar
 * toda celda que la caja alcance:
 *
 *        ┆     ┆     ┆     ┆     ┆
 *        ┆     ┆   ▓▓┆▓▓▓▓▓┆▓▓   ┆      ▓ la caja: tapa menos de media celda en cada punta
 *        ┆     ┆     ┆     ┆     ┆
 *                    └─────┘            boxSum cuenta solo la del medio
 *              └─────────────────┘      touches mira las tres
 *
 * Un borde que cae justo en la raya entre dos celdas no toca la de más allá.
 */
export function touches(sums: Int32Array, left: number, top: number, right: number, bottom: number): boolean {
  // La milmillonésima es para la raya justa: 8,2 − 1,2 da 6,999999999999999, y eso no es pasarse de 7.
  const before = (value: number) => Math.floor(value * RES + 1e-9) / RES;
  const after = (value: number) => Math.ceil(value * RES - 1e-9) / RES;
  return boxSum(sums, before(left), before(top), after(right), after(bottom)) > 0;
}
