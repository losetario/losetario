// Qué hay dibujado en cada punto de una loseta: ciudad, camino, campo o algo
// construido encima (iglesia, caserío, torre, puerta, granja, escudo). Es el
// dibujo, no la grilla 5×5 del layout: esa sirve para contar puntos, pero no
// calza con las curvas.
//
//      ▒▒▒▒▒▒▒▒▒▒      ▒ ciudad     (dentro del contorno de la ciudad)
//      ╲▒▒▒▒▒▒▒▒╱      ═ camino     (a 5,1 o menos del eje del camino)
//       ·······        · campo      (lo demás)
//      ═══╗····        ■ bloque     (lo construido: va derecho, no gira)
//      ···║····
//
// La muralla no es una clase aparte: es un borde. En un punto de la muralla
// responde lo que tiene debajo, la ciudad (por dentro del contorno) o el campo
// (por fuera). Lo mismo el borde del camino: hasta 5,1 del eje es camino.
//
// Tres preguntas, las tres sobre la loseta ya girada salvo shapeOf:
//
//   drawnAt     ¿qué se ve en este punto?            ciudad, camino, campo o bloque
//   elementAt   ¿de qué elemento es este punto?      "C1", "R2", "F3"…
//   shapeOf     ¿qué forma tiene este elemento?      un trazo, en la loseta sin girar
//
// No dibuja nada ni lee baked.ts: sale de los trazos de tiles.ts y de las
// medidas de fixtures.ts. Lo que cuesta (unos milisegundos por loseta) se
// hace una sola vez, y solo si alguien pregunta.
import { fieldPath } from "./fields";
import { CHURCH, farmOf, gateOf, gateTowersOf, GATEHOUSE, hamletOf, HOUSE_HALF, KEEP, keepOf, plazaGap, ROAD, SHIELD, shieldOf, TOWER, towersOf, type Point, type Prop } from "./fixtures";
import { flatten, inside, type Pt } from "./paths";
import { CITY_PATH, isTileId, layoutOf, tileById, toTurn, type BaseTile, type TileId, type Turn } from "./tiles";

/** Celdas por lado de la cuadrícula de shapeOf, y cuánto mide cada una. */
export const CELLS = 50;
export const CELL = 100 / CELLS;

/** Lo que se ve en un punto. `block`: algo construido encima (edificio, torre, puerta, caserío o escudo). */
export type Cls = "city" | "road" | "field" | "block";

/** El cuadrado de la distancia de un punto a una línea quebrada. */
function nearness([px, py]: Pt, line: readonly Pt[]): number {
  let best = Infinity;
  for (let k = 1; k < line.length; k++) {
    const [ax, ay] = line[k - 1];
    const [bx, by] = line[k];
    const dx = bx - ax;
    const dy = by - ay;
    const span = dx * dx + dy * dy;
    const t = span === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span));
    const ex = px - (ax + dx * t);
    const ey = py - (ay + dy * t);
    if (ex * ex + ey * ey < best) best = ex * ex + ey * ey;
  }
  return best;
}

/** La etiqueta del layout más votada entre unos puntos de la loseta sin girar. A igual votación gana la primera en orden alfabético. */
function voted(id: TileId, kind: string, points: readonly Pt[]): string | null {
  const grid = layoutOf(id, 0);
  const votes = new Map<string, number>();
  for (const [x, y] of points) {
    const label = grid[Math.min(4, Math.max(0, Math.floor(y / 20)))][Math.min(4, Math.max(0, Math.floor(x / 20)))];
    if (label[0] === kind) votes.set(label, (votes.get(label) ?? 0) + 1);
  }
  let best: string | null = null;
  let most = 0;
  for (const [label, count] of [...votes].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (count > most) [best, most] = [label, count];
  return best;
}

/**
 * Los elementos de una loseta sin girar, cada uno con su etiqueta del layout:
 * sus ciudades y caminos en el orden en que tiles.ts los anota, y sus campos.
 */
export type Elements = {
  cities: { label: string; poly: Pt[] }[];
  roads: { label: string; line: Pt[] }[];
  fields: { label: string; poly: Pt[] }[];
};

const ELEMENTS = new WeakMap<BaseTile, Elements>();

export function elementsOf(t: BaseTile): Elements {
  const known = ELEMENTS.get(t);
  if (known) return known;
  // Una ciudad vota con los puntos de una grilla que caen dentro de ella; un camino, con los de su eje
  const samples: Pt[] = [];
  for (let y = 2.5; y < 100; y += 5) for (let x = 2.5; x < 100; x += 5) samples.push([x, y]);
  const need = (label: string | null, what: string): string => {
    if (!label) throw new Error(`La loseta ${t.id} dibuja ${what} que su layout no tiene`);
    return label;
  };
  const cities = (t.cities ?? []).map((city) => {
    const poly = flatten(CITY_PATH(city));
    return { label: need(voted(t.id, "C", samples.filter((point) => inside(point, poly))), "una ciudad"), poly };
  });
  const roads = (t.roads ?? []).map((road) => {
    const line = flatten(road);
    return { label: need(voted(t.id, "R", line), "un camino"), line };
  });
  const labels = [...new Set(layoutOf(t.id, 0).flat().filter((label) => label[0] === "F"))].sort();
  const fields = labels.map((label) => ({ label, poly: flatten(fieldPath(t.id, label)) }));
  const elements = { cities, roads, fields };
  ELEMENTS.set(t, elements);
  return elements;
}

/** El elemento que hay en un punto de la loseta SIN girar, sin contar lo construido encima. */
function groundAt(t: BaseTile, point: Pt): { cls: Exclude<Cls, "block">; label: string | null } {
  const { cities, roads, fields } = elementsOf(t);
  // En el mismo orden en que se dibuja: la ciudad tapa al camino, y el camino al campo
  for (const { label, poly } of cities) if (inside(point, poly)) return { cls: "city", label };
  let road: string | null = null;
  let close = (ROAD.edge / 2) ** 2;
  for (const { label, line } of roads) {
    const d = nearness(point, line);
    if (d <= close) [road, close] = [label, d];
  }
  if (road) return { cls: "road", label: road };
  for (const { label, poly } of fields) if (inside(point, poly)) return { cls: "field", label };
  // Un punto justo en la costura entre dos campos: queda con el primero
  return { cls: "field", label: fields[0]?.label ?? null };
}

/** Deshace el giro horario de un punto: (x, y) → (y, 100 − x), un cuarto de vuelta por vez. */
function unturn(x: number, y: number, turn: Turn): Pt {
  let px = x;
  let py = y;
  for (let k = 0; k < turn / 90; k++) [px, py] = [py, 100 - px];
  return [px, py];
}

type Box = readonly [left: number, top: number, right: number, bottom: number];

const BLOCKS = new WeakMap<BaseTile, Map<Turn, { boxes: Box[]; plaza: Point | null }>>();

/**
 * Lo construido en la loseta girada, como cajas: [izquierda, arriba, derecha,
 * abajo]. Va todo derecho, así que no basta con girar las cajas de la loseta
 * sin girar: se arman de nuevo en cada giro, con las medidas de fixtures.ts.
 */
function blocksOf(t: BaseTile, turn: Turn) {
  let byTurn = BLOCKS.get(t);
  if (!byTurn) {
    byTurn = new Map();
    BLOCKS.set(t, byTurn);
  }
  const known = byTurn.get(turn);
  if (known) return known;
  const boxes: Box[] = [];
  const tower = ([x, y]: Point) => boxes.push([x - TOWER.eave, y - TOWER.tip, x + TOWER.eave, y + TOWER.foot]);
  const house = ([x, y, scale]: Prop) => boxes.push([x - HOUSE_HALF[0] * scale, y - HOUSE_HALF[1] * scale, x + HOUSE_HALF[0] * scale, y + HOUSE_HALF[1] * scale]);
  towersOf(t, turn).forEach(tower);
  gateTowersOf(t, turn).forEach(tower);
  const gate = gateOf(t, turn);
  if (gate) boxes.push([gate[0] - GATEHOUSE.block, gate[1] - GATEHOUSE.top, gate[0] + GATEHOUSE.block, gate[1] + GATEHOUSE.foot]);
  const keep = keepOf(t, turn);
  if (keep) boxes.push([keep[0] - KEEP.eave, keep[1] - KEEP.tip, keep[0] + KEEP.eave, keep[1] + KEEP.foot + KEEP.sag]);
  // La iglesia va en sus dos cajas (campanario; nave y frente), no en la caja
  // entera: esa deja vacío el cuarto de arriba a la derecha (fixtures.ts, CHURCH)
  if (t.monastery) boxes.push(...CHURCH.parts);
  const village = hamletOf(t, turn);
  if (village) village.houses.forEach(house);
  const farm = farmOf(t, turn);
  if (farm) house(farm);
  const mark = shieldOf(t, turn);
  if (mark) {
    const [x, y] = mark;
    boxes.push([x - SHIELD.half - SHIELD.edge, y - SHIELD.top - SHIELD.edge, x + SHIELD.half + SHIELD.edge, y + SHIELD.foot + SHIELD.edge]);
  }
  const blocks = { boxes, plaza: village ? ([village.at[0], village.at[1]] as const) : null };
  byTurn.set(turn, blocks);
  return blocks;
}

/**
 * Un punto de afuera, llevado al borde de la loseta. Los contornos incluyen su
 * lado izquierdo y el de arriba, pero no el derecho ni el de abajo: por eso
 * el tope es un pelo menos que 100.
 *
 *      (105, 50) ──▶ (99.99, 50)        (50, -3) ──▶ (50, 0)
 */
const LAST = 99.99;
const intoTile = (value: number) => Math.min(LAST, Math.max(0, value));

/**
 * Qué se ve dibujado en un punto de la loseta girada: ciudad, camino, campo o
 * un bloque (algo construido encima: iglesia, caserío con su plaza, torre,
 * puerta, torre del homenaje, granja o escudo).
 *
 * La muralla no es una clase: sobre ella responde la ciudad o el campo que
 * tiene debajo. Si necesitas saber si un punto cae en la muralla, este no es
 * el lugar (eso lo mide tools/survey.ts, que es interno).
 *
 * Un punto fuera de la loseta responde por el punto del borde más cercano. Si
 * una coordenada no es un número (NaN, infinito) o la loseta no existe, no hay
 * punto: devuelve null.
 */
export function drawnAt(id: TileId, anyTurn: Turn, anyX: number, anyY: number): Cls | null {
  if (!isTileId(id) || !Number.isFinite(anyX) || !Number.isFinite(anyY)) return null;
  const turn = toTurn(anyTurn);
  const x = intoTile(anyX);
  const y = intoTile(anyY);
  const t = tileById(id);
  const { boxes, plaza } = blocksOf(t, turn);
  for (const [left, top, right, bottom] of boxes) if (x >= left && x <= right && y >= top && y <= bottom) return "block";
  // La plaza cuadrada, con su borde: la misma forma que se pinta (plazaGap, en fixtures.ts)
  if (plaza && plazaGap([x, y], plaza) <= 0) return "block";
  return groundAt(t, unturn(x, y, turn)).cls;
}

/**
 * El elemento ("C1", "R2", "F3"…) que se ve dibujado en un punto de la loseta
 * girada, mirando el suelo: lo construido encima no cuenta (bajo una torre
 * sigue estando su ciudad). null solo si en ese punto no hay elemento con
 * etiqueta (pasto en una loseta sin campos).
 *
 * Es el dibujo, con sus curvas. `labelAt` responde lo mismo con la grilla 5×5
 * del motor, que cerca de una muralla puede decir otra cosa.
 *
 * Un punto fuera de la loseta responde por el punto del borde más cercano. Si
 * una coordenada no es un número (NaN, infinito) o la loseta no existe,
 * devuelve null.
 */
export function elementAt(id: TileId, turn: Turn, x: number, y: number): string | null {
  if (!isTileId(id) || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return groundAt(tileById(id), unturn(intoTile(x), intoTile(y), toTurn(turn))).label;
}

const SHAPES = new WeakMap<BaseTile, Map<string, string>>();

/**
 * La forma del elemento `label` en la loseta SIN girar, como trazo SVG en
 * unidades de la loseta (0–100), o null si la loseta no tiene ese elemento
 * (o si la loseta no existe).
 * Quien la dibuja la gira con la loseta. Sirve para pintar el campo de un
 * granjero, una ciudad o un camino.
 *
 * Sale en filas de celdas de 2×2, siempre con esta forma (hay quien la lee
 * con una expresión regular):
 *
 *   M{x} {y}h{ancho}v2h-{ancho}z     con x, y y ancho pares
 *
 * Cada camino de un cruce tiene su propia forma: se reparten por cercanía a
 * su eje, no por lo que queda conectado.
 */
export function shapeOf(id: TileId, label: string): string | null {
  if (!isTileId(id)) return null;
  const t = tileById(id);
  let shapes = SHAPES.get(t);
  if (!shapes) {
    shapes = new Map();
    const rows = new Map<string, string>();
    for (let y = 0; y < CELLS; y++) {
      let from = 0;
      let run: string | null = null;
      for (let x = 0; x <= CELLS; x++) {
        const here = x < CELLS ? groundAt(t, [(x + 0.5) * CELL, (y + 0.5) * CELL]).label : null;
        if (here === run) continue;
        if (run !== null) rows.set(run, `${rows.get(run) ?? ""}M${from * CELL} ${y * CELL}h${(x - from) * CELL}v${CELL}h${-(x - from) * CELL}z`);
        run = here;
        from = x;
      }
    }
    for (const [name, path] of rows) shapes.set(name, path);
    SHAPES.set(t, shapes);
  }
  return shapes.get(label) ?? null;
}
