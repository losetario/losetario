// El levantamiento: lo que hay que medir sobre el dibujo antes de poder
// dibujarlo bien. Nada de esto corre cuando se muestra una loseta.
//
//   dónde va cada meeple   en cada giro, el sitio donde su forma tapa menos
//                          (torres, puerta, murallas, casas, árboles)
//   las casas              las reparte un poblador con reglas: sueltas, de tres
//                          tamaños, sin tocar torres ni escudos
//   la aldea               las pocas casas que lleva la ciudad cuando la
//                          loseta se ve chica, lejos del caballero
//   el suelo               manchas, matas y piedritas donde hay sitio
//
// Medir cuesta (unos segundos para las 24 losetas). Por eso se mide una sola
// vez, al cambiar el dibujo, y el resultado se guarda en baked.ts. El dibujo
// (TileArt, anchorOf) solo lee esa tabla:
//
//   tiles.ts + fixtures.ts ──▶ layers.ts ──▶ survey.ts ──▶ baked.ts ──▶ TileArt, anchorOf
//        (los datos)           (los trazos)    (medir)      (tabla)       (mostrar)
//
// `pnpm bake` rehace la tabla, y `pnpm test` avisa si
// quedó vieja. Este archivo no lee baked.ts: la tabla sale de aquí, nunca al
// revés.
//
// Se mide sobre los mismos trazos que se dibujan (layers.ts), pintados en una
// grilla de media unidad: no hay una copia a mano del tamaño de cada pieza.
import { elementsOf } from "../src/drawn";
import { fieldPath } from "../src/fields";
import { BUSH, bushesOf, CHURCH, FRAME_GAP, hamletOf, hasGate, HOUSE_HALF, INK, measureLandscape, plazaGap, ROAD, SHIELD, STEP, turnPoint, WALL, type Point } from "../src/fixtures";
import { fixedLayers } from "../src/layers";
import { FIGURE, REACH } from "./envelope";
import { holdFor, MEEPLE_SIZE, meepleBox, meepleSpan, poseOf, type MeeplePose } from "../src/meeple";
import { flatten, turnPath, type Pt } from "../src/paths";
import { boxSum, distances, far, fillOval, fillPath, fillPolygon, N, polygonsOf, RES, rowSums, strokeLine, touches } from "./raster";
import type { Ground, House, Patch } from "../src/scenery";
import { bushCrowns, houseFoot, housePieces, piecesApart } from "../src/shapes";
import type { Anchor } from "../src/spots";
import { CITY_PATH, layoutOf, TURNS, type BaseTile, type TileId, type Turn } from "../src/tiles";

// El paisaje (granjas, pinos, arbustos) también se hornea, y sale de aquí:
// desde que se carga este archivo, farmOf, pinesOf y bushesOf usan la regla
// y no la tabla de baked.ts, que puede estar vieja.
measureLandscape();

const round = (value: number) => Math.round(value * 10) / 10;

// ── La escena: qué se ve en cada celda de la loseta girada ──

/** Lo que se ve en una celda. Las casas de la ciudad no cuentan: se reparten después, y el caballero se para sobre ellas. */
export const CLS = { grass: 0, road: 1, city: 2, plaza: 3, wall: 4, tower: 5, keep: 6, gate: 7, church: 8, hamlet: 9, farm: 10, tree: 11, shield: 12 } as const;
export type ClsName = keyof typeof CLS;
const NAMES = Object.keys(CLS) as ClsName[];

export type Scene = {
  /** Lo que se ve en cada celda (CLS), con todo lo que se dibuja derecho pintado derecho. */
  cls: Uint8Array;
  /** A qué campo, ciudad y camino pertenece cada celda: 0 si a ninguno; si no, su lugar + 1 en la lista de abajo. */
  field: Uint8Array;
  city: Uint8Array;
  road: Uint8Array;
  /** Las etiquetas del layout de cada campo, ciudad y camino (F3, C1, R2…). */
  fields: readonly string[];
  cities: readonly string[];
  roads: readonly string[];
  /** Piezas que tapan algo que no deberían (una torre sobre el camino, un árbol sobre la muralla): debe estar vacía. */
  clashes: readonly string[];
};

// Sobre qué puede ir cada pieza. Lo que tape de otra cosa (más de un par de
// celdas, que es lo que se montan dos contornos vecinos) es un error de dibujo.
const mask = (...names: ClsName[]) => names.reduce((bits, name) => bits | (1 << CLS[name]), 0);
const GROUND = mask("grass", "city");
const MAY_COVER: Record<string, number> = {
  plaza: mask("grass", "road"),
  muralla: GROUND,
  iglesia: mask("grass", "road"),
  caserío: mask("grass", "road", "plaza"),
  granja: mask("grass"),
  torre: GROUND | mask("wall"),
  homenaje: mask("city"),
  puerta: GROUND | mask("wall", "road"),
  "torre de la puerta": GROUND | mask("wall", "gate"),
  árbol: mask("grass", "tree"),
  escudo: mask("city"),
};
/** Cuántas celdas (de un cuarto de unidad²) puede montarse una pieza sobre otra sin que sea un choque. */
const TOUCH = 6;
/** Lo que la tinta de lo construido sobresale de su figura: medio trazo hacia afuera. */
const EDGE = INK.building / 2;

// Lo que se mide de una loseta se guarda por su letra (la escena, las anclas
// y la aldea): en este archivo, dos objetos con la misma letra son la misma
// loseta, y queda guardado lo primero que se mida con cada letra (la escena,
// giro por giro). Si un dibujo cambiado que lleva una letra del catálogo se
// mide antes que la loseta de verdad, desde ahí esa letra devuelve el
// cambiado, también para la de verdad; si se mide después, recibe lo de la
// de verdad. Para medir un dibujo que no es del catálogo, pinta tú el suelo y
// usa las piezas que no recuerdan nada (lotFrom y settleTile).
const SCENES = new Map<string, Scene>();

/** Lo que se ve en la loseta ya girada, celda por celda. */
export function sceneOf(t: BaseTile, turn: Turn): Scene {
  const key = `${t.id}${turn}`;
  const known = SCENES.get(key);
  if (known) return known;
  const layers = fixedLayers(t, turn);
  const cls = new Uint8Array(N * N);
  const field = new Uint8Array(N * N);
  const city = new Uint8Array(N * N);
  const road = new Uint8Array(N * N);
  const clashes: string[] = [];
  const scratch = new Uint8Array(N * N);
  /** Pinta una pieza y anota qué tapó que no debía. */
  const put = (name: string, value: number, paint: (grid: Uint8Array) => void) => {
    scratch.fill(0);
    paint(scratch);
    const hit = new Array<number>(NAMES.length).fill(0);
    for (let i = 0; i < N * N; i++)
      if (scratch[i]) {
        hit[cls[i]]++;
        cls[i] = value;
      }
    // Donde hay puerta, la muralla cruza el camino: ahí va el arco
    const may = MAY_COVER[name] | (name === "muralla" && hasGate(t) ? mask("road") : 0);
    const bad = NAMES.filter((_, k) => hit[k] > TOUCH && !(may & (1 << k)));
    if (bad.length) clashes.push(`${t.id}@${turn}: ${name} tapa ${bad.map((kind) => `${kind} (${round(hit[CLS[kind]] / RES / RES)} u²)`).join(", ")}`);
  };

  // Qué etiqueta del layout tiene cada campo, ciudad y camino: lo dice drawn.ts, igual para todos
  const elements = elementsOf(t);
  const fields = elements.fields.map(({ label }) => label);
  const roads = elements.roads.map(({ label }) => label);
  const cities = elements.cities.map(({ label }) => label);

  // Los campos: el contorno de cada uno (fields.ts), girado. Lo que tape la ciudad o el camino se pinta encima.
  fields.forEach((label, k) => fillPolygon(field, flatten(turnPath(fieldPath(t.id, label), turn)), k + 1));

  // Caminos y ciudades, en el orden en que se dibujan: la ciudad tapa al camino que entra en ella.
  // Donde dos caminos se juntan, cada celda es del que tiene el eje más cerca.
  const roadLines = (t.roads ?? []).map((path) => flatten(turnPath(path, turn)));
  roadLines.forEach((line) => strokeLine(cls, line, ROAD.edge / 2, CLS.road));
  if (roadLines.length === 1) for (let i = 0; i < N * N; i++) road[i] = cls[i] === CLS.road ? 1 : 0;
  else if (roadLines.length > 1)
    for (let i = 0; i < N * N; i++) {
      if (cls[i] !== CLS.road) continue;
      const point: Pt = [((i % N) + 0.5) / RES, (Math.floor(i / N) + 0.5) / RES];
      let near = Infinity;
      roadLines.forEach((line, k) => {
        const d = toLine(point, line);
        if (d < near) [near, road[i]] = [d, k + 1];
      });
    }
  (t.cities ?? []).forEach((c, k) => {
    const poly = flatten(turnPath(CITY_PATH(c), turn));
    fillPolygon(cls, poly, CLS.city);
    fillPolygon(city, poly, k + 1);
  });

  const village = hamletOf(t, turn);
  // La plaza cuadrada con su borde, celda por celda con la misma cuenta de drawn.ts (plazaGap): lo que se mide es lo que se pinta
  if (village)
    put("plaza", CLS.plaza, (grid) => {
      for (let i = 0; i < N * N; i++) if (plazaGap([((i % N) + 0.5) / RES, (Math.floor(i / N) + 0.5) / RES], village.at) <= 0) grid[i] = 1;
    });
  if (layers.walls) {
    const { walk, face, crest } = layers.walls;
    put("muralla", CLS.wall, (grid) => {
      for (const line of polygonsOf(walk)) strokeLine(grid, line, WALL.walk / 2, 1);
      for (const line of polygonsOf(face)) strokeLine(grid, line, WALL.faceWidth / 2, 1);
      for (const line of polygonsOf(crest)) strokeLine(grid, line, WALL.crestWidth / 2, 1);
    });
  }
  const { church, hamlet, farm, posts, keep, door, trees, shield } = layers;
  if (church)
    put("iglesia", CLS.church, (grid) => {
      fillPath(grid, church.stone + church.building + church.roofs, 1, EDGE);
      for (const line of polygonsOf(church.lines)) strokeLine(grid, line, INK.cross / 2, 1);
    });
  if (hamlet) put("caserío", CLS.hamlet, (grid) => fillPath(grid, hamlet.walls + hamlet.roofs, 1, EDGE));
  if (farm) put("granja", CLS.farm, (grid) => fillPath(grid, farm.walls + farm.roofs, 1, EDGE));
  if (posts.bodies) for (const [k, body] of polygonsOf(posts.bodies).entries()) put("torre", CLS.tower, (grid) => (fillPolygon(grid, body, 1), strokeLine(grid, [...body, body[0]], EDGE, 1), fillPath(grid, cone(posts.cones, k), 1, EDGE)));
  if (keep) put("homenaje", CLS.keep, (grid) => fillPath(grid, keep.bodies + keep.bands + keep.cones, 1, EDGE));
  if (door) {
    // El bloque es la primera figura; las otras dos son sus torres
    const [block, ...sides] = polygonsOf(door.bodies);
    put("puerta", CLS.gate, (grid) => (fillPolygon(grid, block, 1), strokeLine(grid, [...block, block[0]], EDGE, 1)));
    sides.forEach((body, k) => put("torre de la puerta", CLS.gate, (grid) => (fillPolygon(grid, body, 1), strokeLine(grid, [...body, body[0]], EDGE, 1), fillPath(grid, cone(door.cones, k), 1, EDGE))));
  }
  for (const pine of polygonsOf(trees.trees)) put("árbol", CLS.tree, (grid) => (fillPolygon(grid, pine, 1), strokeLine(grid, [...pine, pine[0]], INK.pine / 2, 1)));
  for (const bush of bushesOf(t, turn)) put("árbol", CLS.tree, (grid) => bushCrowns(bush).forEach(([x, y]) => fillOval(grid, x, y, BUSH.crown, BUSH.crown, 1)));
  if (shield) put("escudo", CLS.shield, (grid) => fillPath(grid, shield.outline, 1, SHIELD.edge));

  const scene: Scene = { cls, field, city, road, fields, cities, roads, clashes };
  SCENES.set(key, scene);
  return scene;
}

/** El cuadrado de la distancia de un punto a una línea quebrada. */
function toLine([px, py]: Pt, line: readonly Pt[]): number {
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

/** El cono número `index` de un trazo de conos ("M…zM…z"), como trazo suelto. */
const cone = (cones: string, index: number): string => cones.split(/(?=M)/)[index] ?? "";

// ── Dónde va cada meeple ──
//
// El meeple se dibuja grande: un tercio de la loseta. No basta con buscar un
// punto libre: hay que mirar qué tapa su figura entera. Para cada elemento, en
// cada giro, se prueban todos los sitios y todos los tamaños, y se queda el
// que menos molesta:
//
//      ▲                          ▲
//      █  ♟    ← tapa la torre    █       ♟   ← no tapa nada: mejor,
//     ▒▒▒▒▒▒                     ▒▒▒▒▒▒           aunque quede más chico
//
//   costo = lo que tapa (cada cosa pesa distinto: una torre, mucho; pasto, nada)
//         + un poco por cada talla que se achica
//         − un poco por el aire que le queda alrededor
//         + un poco por alejarse del centro de su elemento
//
// Lo que tapa se cuenta con la forma de la ficha, no con su caja: de pie la
// figura típica llena el 40 % de la caja, y acostada, el 52 %. Se suma por
// filas.

/**
 * La forma de la ficha, dos veces. Las dos vienen de envelope.ts, que las
 * genera desde un heptágono por pose (sus vértices están ahí, en medias
 * celdas de la caja). Ahí está también la verdad de su origen, entera: los
 * vértices se buscaron sobre la grilla de medias celdas como un polígono
 * convexo de poca área que contiene los sprites de fichas de la plataforma
 * donde nació el paquete (la segunda versión de esos sprites, sin la sombra y
 * sin dos motas sueltas); de pie es el de menor área que dio la búsqueda, y
 * acostado no (se eligió uno un poco más grande, por las razones que cuenta
 * envelope.ts). Es decir: está dimensionada para que quepan esos sprites.
 *
 *   FIGURE   la figura típica: el heptágono encogido 1 celda hacia adentro.
 *            Con ella se calcula el costo de un sitio y lo que informa coverOf.
 *   REACH    hasta dónde puede llegar una ficha: toda celda a la que el
 *            heptágono le cubre algo de área. Con ella se pregunta "¿toca
 *            algo construido?", y ahí se busca que no haya ni un roce (ver
 *            CLEAR_BUDGET). Como el cuerpo de los sprites (sin las dos motas)
 *            cabe en el heptágono, si el alcance no toca nada, ese cuerpo
 *            tampoco. Es una deducción a nivel de celda de la caja, no una
 *            medida sobre la loseta: underMeeple remuestrea la máscara a RES
 *            celdas por unidad, y en la orilla eso puede correr media celda.
 *            Las motas sí caen sobre algo construido en algunas anclas
 *            (README, "La forma de la ficha").
 *
 * ¿Por qué dos? Porque el costo se mide con lo que tapa una figura cualquiera,
 * pero el veto tiene que valer para la que más se estira. Con una sola
 * máscara del tamaño típico, una ficha que llega a la orilla de su forma
 * podría rozar una torre que aquí se creía lejos.
 *
 *        FIGURE (típica)            REACH (alcance)
 *          ▟█▙                         ▟██▙
 *         ▟███▙         ⊂             ▟████▙       toda celda de FIGURE
 *         ▜███▛                       ▜████▛       está también en REACH
 *                                                 (está a 1 celda por dentro)
 */

type Runs = readonly (readonly (readonly [number, number])[])[];
/** Los tramos llenos de cada fila de una máscara, como fracciones del ancho de la caja. */
const RUNS: Record<MeeplePose, Runs> = { standing: runsOf(FIGURE.standing), lying: runsOf(FIGURE.lying) };
const REACH_RUNS: Record<MeeplePose, Runs> = { standing: runsOf(REACH.standing), lying: runsOf(REACH.lying) };
function runsOf(rows: readonly string[]): [number, number][][] {
  return rows.map((row) => [...row.matchAll(/#+/g)].map((match): [number, number] => [match.index / row.length, (match.index + match[0].length) / row.length]));
}

/** Lo que suma `sums` bajo una máscara (sus tramos, `rows`) cuya caja empieza en (left, top). */
function underMeeple(sums: Int32Array, rows: Runs, left: number, top: number, width: number, height: number): number {
  let total = 0;
  const last = Math.min(N, Math.round((top + height) * RES));
  for (let j = Math.max(0, Math.round(top * RES)); j < last; j++) {
    const row = rows[Math.min(rows.length - 1, Math.max(0, Math.floor((((j + 0.5) / RES - top) / height) * rows.length)))];
    for (const [from, to] of row) {
      const k0 = Math.max(0, Math.min(N, Math.round((left + from * width) * RES)));
      const k1 = Math.max(0, Math.min(N, Math.round((left + to * width) * RES)));
      total += sums[j * (N + 1) + k1] - sums[j * (N + 1) + k0];
    }
  }
  return total;
}

type Kind = "knight" | "thief" | "farmer";
const kindOf = (label: string): Kind => (label[0] === "C" ? "knight" : label[0] === "R" ? "thief" : "farmer");

// Cuánto molesta tapar cada cosa, por unidad² tapada. `other` es otro elemento
// de la misma clase (otro campo, otra ciudad, otro camino). Lo propio pesa 0.
// Lo construido (torre, puerta, homenaje, escudo, iglesia, caserío, granja) pesa
// tanto que solo se tapa si no queda otra: antes se achica el meeple.
//
// Para el granjero, el árbol pesa 2: justo lo que hace falta para que cuente
// como estorbo (SOLID) y se le mida el aire. Con menos, el granjero prefería
// un rincón entre un pino y un arbusto, que "tenía aire" porque los árboles
// no se miraban, antes que el medio de su pasto. (Las matas de pasto son otra
// cosa: van en el suelo y no le estorban a nadie.)
//
//      ♣  ♟ ♠        ← entre el pino y el arbusto: tapaba un poco de los dos
//                ♟   ← en el pasto despejado: aquí queda ahora
const WEIGHT: Record<Kind, Record<ClsName | "other", number>> = {
  farmer: { grass: 0, other: 3, road: 3, city: 5, plaza: 4, wall: 2.5, tower: 40, keep: 40, gate: 40, church: 30, hamlet: 30, farm: 30, tree: 2, shield: 40 },
  knight: { city: 0, other: 6, grass: 4, road: 5, plaza: 5, wall: 2, tower: 40, keep: 40, gate: 40, church: 30, hamlet: 30, farm: 30, tree: 4, shield: 40 },
  thief: { road: 0, other: 1.5, grass: 0.15, city: 4, plaza: 3, wall: 4, tower: 40, keep: 40, gate: 40, church: 30, hamlet: 30, farm: 30, tree: 2, shield: 40 },
};
/** Los pesos se guardan como enteros (× 20) y cada celda mide un cuarto de unidad²: 80 por unidad² de peso 1. */
const UNIT = 20 * RES * RES;
/** Desde este peso, algo es un estorbo de verdad: se mide el aire hasta él y se le deja un margen. */
const SOLID = 2;
/** El margen: a menos de 1,5 de un estorbo, el suelo libre pesa un poco. */
const HALO = { reach: 1.5, weight: 0.4 };
/** Lo que cuesta, en unidad², cada punto de tamaño que el meeple se achica. */
const SHRINK = 5;
/** Lo que vale cada unidad de aire alrededor del punto (hasta `cap`). */
const AIR = { worth: 1.5, cap: 20 };
/** Lo que cuesta cada unidad de distancia al centro del elemento, y al sitio del caballero en el giro 0. */
const CENTER = 0.15;
const STICK = 2;
const SIZES = [34, 32, 30, 28, 26].filter((size) => size >= MEEPLE_SIZE.min && size <= MEEPLE_SIZE.max);
/** Lo construido: lo que el alcance de un meeple (REACH) no debe tocar. */
const BUILT = new Set<number>([CLS.tower, CLS.keep, CLS.gate, CLS.church, CLS.hamlet, CLS.farm, CLS.shield]);
/**
 * Cuánto más caro puede salir un sitio que no toca nada construido antes de
 * preferir uno que apenas lo roce. En unidades de costo (unidad² × peso): 12
 * es lo que le cuesta a un granjero pisar 4 unidad² de camino.
 *
 * Medido con la envolvente (2026-12-29), el sitio más barato rozaba algo
 * construido en 27 de los 324 puntos que se buscan, y en los 27 ganó el
 * sitio libre: costaba entre 0,02 y 9,0 más (correrse un punto o achicarse
 * una talla). Por eso spots.test.ts exige que el alcance no toque nada
 * construido, sin excepciones. (Con la silueta de sprites de antes eran 17,
 * entre 0,3 y 8,2.)
 *
 * El caso más caro sigue siendo la O a 90°, campo F4 (9,0); le sigue la D a
 * 270°, ciudad C2 (6,9).
 */
const CLEAR_BUDGET = 12;

type Found = { anchor: Anchor; cost: number };

/**
 * Los centros que se prueban a lo largo de un eje: cada punto entero entre
 * `low` y `high`, y además los dos extremos, al décimo.
 *
 * Los extremos importan: la caja del meeple no puede acercarse a menos de 3
 * del borde, y ese tope casi nunca cae en un número entero. Un bolsillo de
 * pasto pegado al borde de la loseta puede tener su único sitio libre justo
 * ahí, entre el tope y el primer punto entero:
 *
 *      tope (14,1)   primer entero (15)
 *           ▼          ▼
 *      │····♟··········♟────▲      ← en 15 el brazo roza la torre;
 *      │                    █         en 14,1 queda libre
 *      borde de la loseta
 */
function centres(low: number, high: number): number[] {
  const first = Math.ceil(low * 10 - 1e-6) / 10;
  const last = Math.floor(high * 10 + 1e-6) / 10;
  const out: number[] = [];
  if (first > last) return out;
  if (!Number.isInteger(first)) out.push(first);
  for (let centre = Math.ceil(first); centre <= Math.floor(last); centre++) out.push(centre);
  if (!Number.isInteger(last) && last !== first) out.push(last);
  return out;
}

/** El mejor sitio para el meeple del elemento `label` en la escena. `near`: donde conviene que quede, si importa. */
function place(t: BaseTile, turn: Turn, scene: Scene, label: string, near?: Point): Found {
  const kind = kindOf(label);
  const pose = poseOf(label);
  const weights = WEIGHT[kind];
  const index = (kind === "knight" ? scene.cities : kind === "thief" ? scene.roads : scene.fields).indexOf(label) + 1;
  if (!index) throw new Error(`la loseta ${t.id} no dibuja el elemento ${label}`);
  const owner = kind === "knight" ? scene.city : kind === "thief" ? scene.road : scene.field;
  const ownCls = kind === "knight" ? CLS.city : kind === "thief" ? CLS.road : CLS.grass;
  const byCls = NAMES.map((name) => Math.round(weights[name] * 20));
  const other = Math.round(weights.other * 20);

  // Cuánto pesa cada celda, y cuáles son del elemento
  const weight = new Int32Array(N * N);
  const own = new Uint8Array(N * N);
  const solid = new Uint8Array(N * N);
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let i = 0; i < N * N; i++) {
    const mine = scene.cls[i] === ownCls && owner[i] === index;
    weight[i] = mine ? 0 : scene.cls[i] === ownCls ? other : byCls[scene.cls[i]];
    if (mine) {
      own[i] = 1;
      sumX += i % N;
      sumY += Math.floor(i / N);
      count++;
    }
    if (weight[i] >= SOLID * 20) solid[i] = 1;
  }
  if (!count) throw new Error(`en la loseta ${t.id} girada ${turn}° no se ve nada del elemento ${label}`);
  const middle: Pt = [(sumX / count + 0.5) / RES, (sumY / count + 0.5) / RES];
  const air = distances(solid);
  for (let i = 0; i < N * N; i++) if (!solid[i] && air[i] < HALO.reach) weight[i] += Math.round(HALO.weight * 20);
  const sums = rowSums(weight);
  // Lo construido se suma aparte: con esto se pregunta "¿la figura toca algo construido?" sin mezclarlo con el costo.
  const built = rowSums(scene.cls.map((value) => (BUILT.has(value) ? 1 : 0)));

  // Se llevan dos candidatos a la vez: el mejor sitio de todos y el mejor entre
  // los que no tocan nada construido (torre, puerta, homenaje, escudo, iglesia,
  // caserío, granja), medido con el alcance de la figura (REACH).
  let any: Found | null = null;
  let clear: Found | null = null;
  let lowAny = Infinity;
  let lowClear = Infinity;
  const tenths = (value: number) => Math.floor(value * 10);
  const tryAt = (cx: number, cy: number, size: number, width: number, height: number) => {
    const j = Math.min(N - 1, Math.floor(cy * RES));
    const k = Math.min(N - 1, Math.floor(cx * RES));
    const room = Math.min(air[j * N + k], cx, cy, 100 - cx, 100 - cy, AIR.cap);
    let score = underMeeple(sums, RUNS[pose], cx - width / 2, cy - height / 2, width, height);
    score += SHRINK * UNIT * (MEEPLE_SIZE.max - size);
    score -= (AIR.worth * UNIT * tenths(room)) / 10;
    score += (CENTER * UNIT * tenths(far(cx - middle[0], cy - middle[1]))) / 10;
    if (near) score += (STICK * UNIT * tenths(far(cx - near[0], cy - near[1]))) / 10;
    // A igual costo se queda el primero que se probó: el orden de prueba es fijo
    if (score >= lowAny && score >= lowClear) return;
    const found = (): Found => ({ anchor: { cx: round(cx), cy: round(cy), r: holdFor(size, pose) }, cost: score / UNIT });
    if (score < lowAny) {
      lowAny = score;
      any = found();
    }
    // Lo construido solo se mira cuando el sitio ya le ganó al mejor libre: es la cuenta cara
    if (score < lowClear && underMeeple(built, REACH_RUNS[pose], cx - width / 2, cy - height / 2, width, height) === 0) {
      lowClear = score;
      clear = found();
    }
  };

  // Primero, solo los sitios cuyo centro cae sobre el propio elemento. Si no hay
  // ninguno (una ciudad tan baja que el caballero no cabe adentro sin salirse
  // de la loseta), vale cualquier sitio: el costo lo deja lo más adentro posible.
  const scan = (strict: boolean) => {
    for (const size of SIZES) {
      const [width, height] = meepleSpan(size, pose);
      // La caja entera dentro de la loseta, a 3 del borde: así nadie tiene que correrla
      const fits = (cx: number, cy: number) => cx - width / 2 >= 3 && cx + width / 2 <= 97 && cy - height / 2 >= 3 && cy + height / 2 <= 97;
      if (kind === "thief") {
        // El ladrón va sobre el eje de su camino, en la parte que se ve
        const line = flatten(turnPath(t.roads![index - 1], turn));
        for (let s = 1; s < line.length; s++) {
          const [ax, ay] = line[s - 1];
          const [bx, by] = line[s];
          const steps = Math.max(1, Math.ceil(far(bx - ax, by - ay) * 2));
          for (let step = 0; step < steps; step++) {
            const cx = ax + ((bx - ax) * step) / steps;
            const cy = ay + ((by - ay) * step) / steps;
            if (fits(cx, cy) && (!strict || own[Math.min(N - 1, Math.floor(cy * RES)) * N + Math.min(N - 1, Math.floor(cx * RES))])) tryAt(cx, cy, size, width, height);
          }
        }
      } else {
        // Caballero y granjero: cada punto cuyo alrededor es del elemento
        for (const cy of centres(3 + height / 2, 97 - height / 2))
          for (const cx of centres(3 + width / 2, 97 - width / 2)) {
            const at = Math.floor(cy * RES) * N + Math.floor(cx * RES);
            if (!strict || (own[at] && own[at - N - 1])) tryAt(cx, cy, size, width, height);
          }
      }
    }
  };
  scan(true);
  if (!any) scan(false);
  if (!any) throw new Error(`en la loseta ${t.id} girada ${turn}° no hay dónde poner el meeple de ${label}`);
  // Se prefiere el sitio que no toca nada construido, salvo que salga demasiado
  // caro (CLEAR_BUDGET): un bolsillo de pasto tan estrecho que, para no rozar el
  // cono de una torre, el granjero tendría que quedar encima del camino.
  //
  //      camino ════════            camino ════▟▙═══      ← libre, pero sobre el camino
  //        ▟▙   ▲                              ▲
  //        ▜▛▸  █   ← roza la torre            █
  //      (el brazo, por un pelo)
  const best: Found = clear && (clear as Found).cost <= (any as Found).cost + CLEAR_BUDGET ? clear : any;
  return best;
}

/** Dónde se para el monje: en la puerta del monasterio, que no gira. Medio cuerpo sobre el edificio y medio sobre el pasto. */
const MONK: Anchor = { cx: CHURCH.at[0], cy: CHURCH.at[1], r: holdFor(MEEPLE_SIZE.max, "standing") };

const ANCHORS = new Map<TileId, Map<string, Anchor>[]>();

/**
 * El punto de apoyo de cada elemento de la loseta, giro por giro (0, 90, 180
 * y 270), ya en la loseta girada. El caballero se busca primero sin girar y
 * en los otros giros se queda cerca de ese sitio: las casas se reparten a su
 * alrededor y son las mismas en los cuatro giros.
 */
export function anchorsOf(t: BaseTile): Map<string, Anchor>[] {
  const known = ANCHORS.get(t.id);
  if (known) return known;
  const labels = [...new Set(layoutOf(t.id, 0).flat())].filter((label) => "CRFM".includes(label[0])).sort();
  const home = new Map<string, Point>();
  const out = TURNS.map((turn) => {
    const scene = sceneOf(t, turn);
    const spots = new Map<string, Anchor>();
    for (const label of labels) {
      if (label[0] === "M") {
        spots.set(label, MONK);
        continue;
      }
      const from = home.get(label);
      const { anchor } = place(t, turn, scene, label, from && turnPoint(from, turn));
      if (label[0] === "C" && turn === 0) home.set(label, [anchor.cx, anchor.cy]);
      spots.set(label, anchor);
    }
    return spots;
  });
  ANCHORS.set(t.id, out);
  return out;
}

/**
 * Cuánto tapa (en unidad²) la figura del meeple de `label`, parado en su punto
 * de apoyo: de cada cosa (`grass`, `wall`, `tower`…), de su propio elemento
 * (`own`) y en total (`figure`). Para revisar una loseta y para las pruebas.
 *
 * `touch` es aparte: lo construido (torre, puerta, homenaje, escudo, iglesia,
 * caserío, granja) que queda bajo el ALCANCE de la figura (REACH, la
 * envolvente entera, donde caben los sprites). Tiene que ser 0, y
 * spots.test.ts lo exige.
 */
export function coverOf(t: BaseTile, turn: Turn, label: string): Record<ClsName | "own" | "figure" | "touch", number> {
  const scene = sceneOf(t, turn);
  const anchor = anchorsOf(t)[turn / 90].get(label);
  if (!anchor) throw new Error(`La loseta ${t.id} no tiene un elemento ${label}`);
  const pose = poseOf(label);
  const { x, y, width, height } = meepleBox(anchor, pose);
  const kind = label[0] === "M" ? null : kindOf(label);
  const owner = kind === "knight" ? scene.city : kind === "thief" ? scene.road : scene.field;
  const index = kind ? (kind === "knight" ? scene.cities : kind === "thief" ? scene.roads : scene.fields).indexOf(label) + 1 : 0;
  const ownCls = kind === "knight" ? CLS.city : kind === "thief" ? CLS.road : CLS.grass;
  /** Recorre las celdas de la loseta que quedan bajo una máscara puesta en la caja del meeple. */
  const under = (rows: Runs, visit: (cell: number) => void) => {
    for (let j = Math.max(0, Math.round(y * RES)); j < Math.min(N, Math.round((y + height) * RES)); j++) {
      const row = rows[Math.min(rows.length - 1, Math.max(0, Math.floor((((j + 0.5) / RES - y) / height) * rows.length)))];
      for (const [from, to] of row) for (let k = Math.max(0, Math.round((x + from * width) * RES)); k < Math.min(N, Math.round((x + to * width) * RES)); k++) visit(j * N + k);
    }
  };
  const counts = new Array<number>(NAMES.length).fill(0);
  let own = 0;
  let figure = 0;
  under(RUNS[pose], (i) => {
    figure++;
    if (kind !== null && scene.cls[i] === ownCls && owner[i] === index) own++;
    else counts[scene.cls[i]]++;
  });
  let touch = 0;
  under(REACH_RUNS[pose], (i) => {
    if (BUILT.has(scene.cls[i])) touch++;
  });
  const area = (cells: number) => round(cells / RES / RES);
  return { ...(Object.fromEntries(NAMES.map((name, k) => [name, area(counts[k])])) as Record<ClsName, number>), own: area(own), figure: area(figure), touch: area(touch) };
}

// ── Los campos: cuánto pasto queda en cada giro ──
//
// La cara de la muralla cae siempre hacia abajo y las torres suben siempre
// hacia arriba, así que el pasto libre no es el mismo en cada giro:
//
//        giro 0                        giro 180
//      ▒▒▒ciudad▒▒▒                   pasto  ▲   ▲      ← las torres suben
//      ╲▒▒▒▒▒▒▒▒▒▒╱                  ╱‾‾‾‾‾‾█‾‾‾█‾╲       y le quitan pasto
//       ‾█‾‾‾‾‾█‾‾   ← la cara       ▒▒▒ciudad▒▒▒▒▒       al campo de arriba
//         pasto        cuelga

/** Un trozo de pasto donde se alcanza a leer "aquí hay campo", en unidades². */
const PATCH = 40;

/** Qué tan holgado queda un campo en un giro. */
export type FieldRoom = {
  /** En cuántos trozos de pasto se ve el campo. Debe ser 1: si no, parece dos campos. */
  pieces: number;
  /** El paso más angosto que une dos partes grandes del campo. Infinity si no tiene angosturas. */
  corridor: number;
  /** Pasto que se ve, en unidades² (de 10.000). */
  area: number;
};

/**
 * Los campos de la loseta girada: cuánto pasto tiene cada uno y si se ve
 * entero. Sirve para revisar una loseta nueva: un campo partido en dos, o tan
 * angosto que no se lee, es un error de dibujo.
 */
export function fieldRooms(t: BaseTile, turn: Turn): Map<string, FieldRoom> {
  const scene = sceneOf(t, turn);
  // Los árboles son pasto del campo: no lo parten
  const grassy = (i: number) => scene.cls[i] === CLS.grass || scene.cls[i] === CLS.tree;
  const built = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) built[i] = grassy(i) ? 0 : 1;
  const depth = distances(built);
  const around = (i: number) => [i % N > 0 ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N];
  const out = new Map<string, FieldRoom>();
  scene.fields.forEach((label, k) => {
    const cells: number[] = [];
    for (let i = 0; i < N * N; i++) if (grassy(i) && scene.field[i] === k + 1) cells.push(i);
    // Se agregan las celdas de la más holgada a la más apretada: cuando dos
    // partes grandes se juntan, esa celda es el paso entre ellas.
    cells.sort((a, b) => depth[b] - depth[a] || a - b);
    const parent = new Map<number, number>();
    const size = new Map<number, number>();
    const find = (i: number): number => {
      let root = i;
      while (parent.get(root) !== root) root = parent.get(root)!;
      while (parent.get(i) !== root) {
        const next = parent.get(i)!;
        parent.set(i, root);
        i = next;
      }
      return root;
    };
    const big = PATCH * RES * RES;
    let corridor = Infinity;
    for (const i of cells) {
      parent.set(i, i);
      size.set(i, 1);
      for (const j of around(i)) {
        if (j < 0 || j >= N * N || !parent.has(j)) continue;
        let a = find(i);
        let b = find(j);
        if (a === b) continue;
        if (size.get(a)! >= big && size.get(b)! >= big) corridor = Math.min(corridor, depth[i] * 2);
        if (size.get(a)! < size.get(b)!) [a, b] = [b, a];
        parent.set(b, a);
        size.set(a, size.get(a)! + size.get(b)!);
      }
    }
    const roots = new Set(cells.map(find));
    out.set(label, { pieces: [...roots].filter((root) => size.get(root)! >= big).length, corridor: round(corridor), area: round(cells.length / RES / RES) });
  });
  return out;
}

// ── El pueblo: las casas de la ciudad en `full` y `mini` ──
//
// La ciudad se ve habitada: casas de techo rojo, derechas, de tamaños
// distintos, y que se pueden montar: la de adelante le tapa a la de atrás
// hasta medio muro, nunca el techo (sitsWell dice cómo). Se pintan de atrás
// hacia adelante, una por una (townLayers de shapes.ts). El
// motivo de la ciudad llena de casas lo trajo 0.2 mirando el arte oficial
// (calles que seguían a la muralla, un pueblo arrimado a ella). El dibujo 0.1,
// el nuestro, el primero de este paquete, ya ponía pocas casas grandes, de tamaños distintos y sueltas,
// escritas a mano. Desde el dibujo 0.4 (R5 del brief) el motivo se queda y el
// reparto sale de una regla propia, la misma familia que el paisaje: azar
// estable por cuota de área. Está escrita en docs/bitacora-0.4.md, sección «pueblo»
// (sección «pueblo-2») antes del código, y después de que quien dirige viera
// la lámina de un primer pueblo en hileras, que no dio por bueno. La retocó
// «ajustes-pueblo» (docs/bitacora-0.4.md, sección «ajustes de la comparación: pueblo») después de que quien
// dirige comparara el dibujo con las losetas del juego original y viera las
// ciudades ralas: quién elige c y adónde va el resto de los tercios. Y
// «pueblo-montado» (docs/bitacora-0.4.md, «etapa extra: pueblo montado»), propuesta por quien
// dirige después de esa comparación y aceptada por el dueño del dibujo (lo
// cuenta quien dirige; no consta en el repo): hasta ahí lo pintado de dos casas no
// se tocaba nunca, y la ciudad seguía rala; desde ahí pueden montarse. Ningún
// número sale de esa comparación: la regla la escribió quien dirige con
// palabras, antes de medir, y las medidas salen de la silueta de la casa.
//
//   1. tamaños     1, 3/4 y 1/2 de la casa del módulo (HOUSE_HALF), de mayor
//                  a menor: primero las grandes, las chicas rellenan
//   2. candidatos  los puntos de la retícula fina (pasos H y V) que caen en
//                  suelo de la ciudad, barajados con azar estable (letra y
//                  número de ciudad)
//   3. una casa    va en el primer candidato donde, en los cuatro giros, cae
//                  entera sobre suelo de su ciudad, sin tocar muralla, torres,
//                  puerta, homenaje ni escudo, a FRAME_GAP del marco, y junto
//                  a las otras cumple sitsWell: lado a lado sin tocarse, o
//                  montada sobre el muro (nunca el techo) de la de atrás
//   4. cuántas     cuota = suelo / (caja media × TOWN.fill), en tercios; lo
//                  que sobra de la división va a las grandes. c lo eligen las
//                  ciudades grandes (90 % de su cuota); a las de un lado se
//                  les pide la cuota menos una, nunca menos de 2. Y el peso
//                  de la caja tiene presupuesto (TOWN.budget)
//
//      giro 0                              giro 90 (el mismo pueblo)
//   ┌─────────────────────────────┐      ┌─────────────────────────────┐
//   │  ⌂ ⌂  ⌂   ⌂ ⌂  ⌂    ⌂ ⌂  ⌂  │      │      ⌂   ⌂ ⌂   ⌂  ⌂ ⌂   ⌂   │
//   │ ⌂   ⌂ ⌂   ⌂   ⌂ ⌂  ⌂   ⌂ ⌂  │      │   ⌂ ⌂   ⌂   ⌂ ⌂   ⌂   ⌂ ⌂   │
//   │   ⌂   ⌂  ⌂ ⌂   ⌂ ⌂  ⌂  ⌂    │      │      ⌂  ⌂ ⌂   ⌂  ⌂    ⌂     │
//   │╲___█_____________█_____╱    │      │         █ ⌂  ⌂ ⌂  ⌂   ⌂     │
//   └─────────────────────────────┘      └─────────────────────────────┘
//     sin filas: tamaños mezclados;         las casas siguen derechas; solo
//     algunas tapan el muro de otra         sus centros giran con la loseta
//
//   Dos casas montadas, y en qué orden se pintan (atrás = pie más arriba):
//
//        ┌────────┐
//        │ techo  │  1.º  la de atrás, entera: muro, techo y tinta
//        │‾‾‾‾‾‾‾‾│
//        │ muro ┌────────┐
//        └──────│ techo  │  2.º  la de adelante, encima: tapa hasta
//               │‾‾‾‾‾‾‾‾│       medio muro de la de atrás, nunca su techo
//               │  muro  │
//               └────────┘
//
// El caballero se para encima de las casas del pueblo, como en la mesa (en la
// aldea de `micro`, en cambio, ninguna casa se le acerca). Lo que no tapa nunca
// es una torre, la puerta, la torre del homenaje o el escudo: de eso se encarga
// place(), que elige su sitio antes de que existan las casas.
//
// Si mañana cambia la forma de una ciudad, se vuelve a poblar sola al rehacer
// la tabla.

const boxOf = ([x, y]: Point, [hw, hh]: Point) => ({ left: x - hw, right: x + hw, top: y - hh, bottom: y + hh });

/** Azar estable por loseta: mulberry32 sembrado con la letra. */
function dice(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** El aire que una casa le deja a todo lo que no es suelo de ciudad (muralla, torres, escudo, pasto). */
export const HOUSE_GAP = 0.8;

/** Las reglas del pueblo. Tamaños en veces la casa del módulo (HOUSE_HALF). */
export const TOWN = {
  /** Los tamaños, de mayor a menor. Con 1/2 el techo todavía mide 2,7 × 3 px de rojo a 96 px. */
  sizes: [1, 3 / 4, 1 / 2],
  /**
   * Cuánto suelo queda a la vista, de más lleno a más ralo: la cuota es una
   * casa por cada caja media × fill de suelo. Lista escrita antes de medir.
   */
  fills: [2, 2.5, 3, 3.5, 4],
  /**
   * El elegido (paso 4 del brief, §11): el primero de `fills` con el que toda
   * ciudad llega a su mínimo (townLeast), el peso de la caja queda en el
   * presupuesto (`budget`) y pasan las pruebas duras. Hasta «pueblo-montado»
   * (todavía en «ajustes-pueblo») era 3,5: con lo pintado sin tocarse, la F, la N y la P no ponían más de 11,
   * 12 y 13 casas con ningún c. Desde «pueblo-montado» las casas pueden
   * montarse y es 3: con 2 y 2,5 todavía no llegan varias ciudades (con 2,5, la
   * F, la G, la N y la O). La tabla de cada c está en
   * docs/bitacora-0.4.md, «etapa extra: pueblo montado»; town.test.ts lo vuelve a comprobar.
   */
  fill: 3,
  /** Lo que una ciudad grande tiene que alcanzar de su cuota, como mínimo. */
  share: 0.9,
  /**
   * Desde qué cuota se le pide el 90 % a una ciudad. Con cuota 6 o más, una
   * casa de menos ya baja del 90 %; con menos, se le pide la cuota menos una.
   */
  fullFrom: 6,
  /**
   * El presupuesto de peso, en bytes de SVG de las 72 losetas de la caja (el
   * peor de los cuatro giros, sin campos pintados). Lo fijó quien dirige antes
   * de medir: un c cuyas casas pasan de aquí no vale (paso 4). Los topes de
   * tile-art.test.ts van pegados al peor caso medido, bajo estos números.
   */
  budget: { full: 280_000, mini: 160_000 },
} as const;

/** El área media de la caja de una casa del pueblo: (15·s × 11,2·s), promediada en la lista de tamaños (101,5). */
export const TOWN_BOX = TOWN.sizes.reduce((sum, s) => sum + 4 * HOUSE_HALF[0] * HOUSE_HALF[1] * s * s, 0) / TOWN.sizes.length;

/** Cuántas casas le tocan a una ciudad con tanto suelo (en unidades²). */
export const townQuota = (ground: number, fill: number = TOWN.fill): number => Math.round(ground / (TOWN_BOX * fill));

/**
 * Lo mínimo que tiene que poner una ciudad de esta cuota para que el c sirva:
 *
 *   cuota ≥ 6   el 90 %, hacia arriba (13 → 12, 26 → 24)
 *   cuota < 6   la cuota menos una (5 → 4, 3 → 2)
 *   siempre     2 o más (VILLAGE.least: una casa sola se lee como mancha)
 */
export const townLeast = (quota: number): number =>
  Math.max(VILLAGE.least, quota >= TOWN.fullFrom ? Math.ceil(TOWN.share * quota - 1e-9) : quota - 1);

/**
 * La cuota repartida entre los tamaños, de mayor a menor: un tercio para cada
 * uno, y lo que sobra de la división, primero a la grande y después a la
 * mediana (2 → 1/1/0, 4 → 2/1/1, 13 → 5/4/4).
 */
export function townShares(quota: number): number[] {
  const third = Math.floor(quota / 3);
  const rest = quota - 3 * third;
  return [third + (rest >= 1 ? 1 : 0), third + (rest >= 2 ? 1 : 0), third];
}

/** Una casa del pueblo ya girada: centro y escala. */
type Placed = readonly [x: number, y: number, scale: number];

/** Las piezas de lo que pinta una casa (housePieces de shapes.ts), mirando a `facing`. */
export const houseShapes = ([x, y, s]: Placed, facing: number): Point[][] => housePieces([x, y, s, facing]);

/**
 * ¿Lo que se dibuja de estas dos casas queda sin tocarse, con su tinta, mire
 * cada una a donde mire? Se piden las cuatro combinaciones porque hacia dónde
 * mira una casa se sortea después de elegirle el sitio.
 */
export const drawnApart = (a: Placed, b: Placed): boolean =>
  [1, -1].every((fa) => [1, -1].every((fb) => houseShapes(a, fa).every((pa) => houseShapes(b, fb).every((pb) => piecesApart(pa, pb, INK.building)))));

/**
 * El polígono convexo `subject` recortado al semiplano n·p ≤ limit
 * (Sutherland–Hodgman, un lado a la vez).
 */
function clipHalf(subject: readonly Point[], [nx, ny]: Point, limit: number): Point[] {
  const out: Point[] = [];
  subject.forEach((current, i) => {
    const previous = subject[(i + subject.length - 1) % subject.length];
    const [dc, dp] = [current[0] * nx + current[1] * ny - limit, previous[0] * nx + previous[1] * ny - limit];
    if ((dc <= 0) !== (dp <= 0)) {
      const k = dp / (dp - dc);
      out.push([previous[0] + (current[0] - previous[0]) * k, previous[1] + (current[1] - previous[1]) * k]);
    }
    if (dc <= 0) out.push(current);
  });
  return out;
}

/**
 * Lo que cubre la pieza convexa `cover`, engordada `grow` (cada cara corrida
 * hacia afuera), dentro de la pieza convexa `under`: el polígono que queda.
 * Correr las caras deja las puntas un poco más largas que el trazo redondo de
 * verdad; la duda va del lado de tapar más.
 */
function coveredBy(under: readonly Point[], cover: readonly Point[], grow: number): Point[] {
  // Hacia dónde gira el contorno: así se sabe qué lado de cada cara es afuera
  let turning = 0;
  cover.forEach(([x1, y1], i) => {
    const [x2, y2] = cover[(i + 1) % cover.length];
    turning += x1 * y2 - x2 * y1;
  });
  const sign = turning > 0 ? 1 : -1;
  let left: Point[] = [...under];
  for (let i = 0; i < cover.length && left.length; i++) {
    const [x1, y1] = cover[i];
    const [x2, y2] = cover[(i + 1) % cover.length];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const normal: Point = [(sign * (y2 - y1)) / len, (sign * (x1 - x2)) / len];
    left = clipHalf(left, normal, x1 * normal[0] + y1 * normal[1] + grow);
  }
  return left;
}

/**
 * Cuánto del ancho del muro de `back` tapa lo que pinta `front` (con su tinta),
 * mirando cada una a su lado: del punto tapado más a la izquierda al más a la
 * derecha. 0 si no le tapa nada.
 */
export function wallCovered(back: Placed, backFacing: number, front: Placed, frontFacing: number): number {
  const [, gable, wall] = houseShapes(back, backFacing);
  let [from, to] = [Infinity, -Infinity];
  for (const cover of houseShapes(front, frontFacing))
    for (const under of [gable, wall])
      for (const [x] of coveredBy(under, cover, INK.building / 2)) [from, to] = [Math.min(from, x), Math.max(to, x)];
  return to > from ? to - from : 0;
}

/** El ancho del muro de una casa de escala `s` (de x − 7,2·s a x + 6,8·s): 14·s. */
export const wallWidth = (s: number): number => {
  const xs = houseShapes([0, 0, s], 1)[2].map(([x]) => x);
  return Math.max(...xs) - Math.min(...xs);
};

/**
 * ¿Puede `front` montarse sobre `back`, mire cada una a donde mire? Solo muro,
 * nunca techo, y a lo más la mitad del ancho del muro:
 *
 *        ┌──────────┐
 *        │  techo   │      atrás: su techo, con su tinta, queda entero
 *        │‾‾‾‾‾‾‾‾‾‾│
 *        │ muro  ┌──────────┐
 *        └───────│  techo   │   adelante: tapa el muro de la de atrás, y
 *          ←7·s→ │‾‾‾‾‾‾‾‾‾‾│   a lo ancho no más que la mitad (7·s de 14·s)
 *                │   muro   │
 *                └──────────┘
 *
 * La regla es de quien dirige, escrita antes de medir (docs/bitacora-0.4.md, «etapa extra: pueblo montado»);
 * las medidas salen de la silueta de la casa de 0.1 (housePieces).
 */
export function mountsWell(back: Placed, front: Placed): boolean {
  const half = wallWidth(back[2]) / 2;
  return [1, -1].every((fb) => {
    const roof = houseShapes(back, fb)[0];
    return [1, -1].every((ff) => houseShapes(front, ff).every((piece) => piecesApart(piece, roof, INK.building)) && wallCovered(back, fb, front, ff) <= half + 1e-9);
  });
}

/**
 * ¿Pueden estar juntas estas dos casas, en este giro? Se pintan de atrás
 * hacia adelante, una por una (townLayers de shapes.ts): atrás va la de pie
 * más arriba.
 *
 *   pies a menos de un paso V (1,4)    lado a lado: lo pintado no se toca
 *                                       (drawnApart, como antes de «pueblo-montado»)
 *   pies a un paso V o más              la de adelante se puede montar:
 *                                       mountsWell, solo muro y medio muro
 *
 *        lado a lado                      montadas
 *     ┌────┐ ┌────┐                    ┌────┐
 *     │ ⌂  │ │ ⌂  │   ↕ < V            │ ⌂ ┌────┐     ↕ ≥ V
 *     └────┘ └────┘                    └───│ ⌂  │
 *                                          └────┘
 */
export function sitsWell(a: Placed, b: Placed): boolean {
  const [fa, fb] = [houseFoot(a), houseFoot(b)];
  // Lejos (las cajas con su tinta ni se acercan): siempre pueden
  if (Math.abs(a[0] - b[0]) >= HOUSE_HALF[0] * (a[2] + b[2]) + INK.building || Math.abs(a[1] - b[1]) >= HOUSE_HALF[1] * (a[2] + b[2]) + INK.building) return true;
  if (Math.abs(fa - fb) < STEP.y - 1e-9) return drawnApart(a, b);
  return fa < fb || (fa === fb && a[0] <= b[0]) ? mountsWell(a, b) : mountsWell(b, a);
}

/** ¿Pueden estar juntas en los cuatro giros? Al girar cambia cuál queda atrás. */
export const sitsWellTurned = (a: Placed, b: Placed): boolean => TURNS.every((turn) => sitsWell([...turnPoint([a[0], a[1]], turn), a[2]], [...turnPoint([b[0], b[1]], turn), b[2]]));

/** La semilla del azar de una ciudad: código de la letra × 104729 + 17 + número de ciudad (1, 2). */
const townSeed = (tile: BaseTile, city: number) => tile.id.charCodeAt(0) * 104729 + 17 + city;

/** Los puntos de la retícula fina, (i·H, j·V), redondeados al décimo como se guardan. */
const LATTICE: readonly Point[] = Array.from({ length: Math.floor(100 / STEP.y) + 1 }, (_, j) => Array.from({ length: Math.floor(100 / STEP.x) + 1 }, (_, i): Point => [round(i * STEP.x), round(j * STEP.y)])).flat();

/**
 * Las casas de la loseta sin girar. Al girarla cambian de lugar con ella, y se
 * dibujan derechas. Todo en una pasada: nada depende de una corrida anterior.
 *
 * `fill` es cuánto suelo queda a la vista (TOWN.fills); solo las pruebas piden
 * otro que TOWN.fill.
 */
export function townOf(tile: BaseTile, fill: number = TOWN.fill): readonly House[] {
  if (!tile.cities) return [];
  const scenes = TURNS.map((turn) => sceneOf(tile, turn));
  // Por giro: lo que suma, por filas, todo lo que no es suelo de ciudad
  const taken = scenes.map((scene) => rowSums(scene.cls.map((value) => (value === CLS.city ? 0 : 1))));
  const cellAt = ([x, y]: Point) => Math.min(N - 1, Math.floor(y * RES)) * N + Math.min(N - 1, Math.floor(x * RES));
  const out: House[] = [];
  tile.cities.forEach((_, k) => {
    // ¿Cabe aquí una casa de esta escala, en los cuatro giros? (el centro ya va en décimos)
    const fits = (at: Point, scale: number) =>
      TURNS.every((turn, i) => {
        const box = boxOf(turnPoint(at, turn), [HOUSE_HALF[0] * scale, HOUSE_HALF[1] * scale]);
        if (Math.min(box.left, box.top, 100 - box.right, 100 - box.bottom) < FRAME_GAP) return false;
        return !touches(taken[i], box.left - HOUSE_GAP, box.top - HOUSE_GAP, box.right + HOUSE_GAP, box.bottom + HOUSE_GAP);
      });
    // Los candidatos: los puntos de la retícula sobre suelo de esta ciudad, barajados
    const roll = dice(townSeed(tile, k + 1));
    const spots = LATTICE.filter((at) => scenes[0].city[cellAt(at)] === k + 1 && scenes[0].cls[cellAt(at)] === CLS.city);
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    // El suelo de la ciudad, en el giro que menos mide
    let ground = Infinity;
    for (const scene of scenes) {
      let cells = 0;
      for (let i = 0; i < N * N; i++) if (scene.city[i] === k + 1 && scene.cls[i] === CLS.city) cells++;
      ground = Math.min(ground, cells / (RES * RES));
    }
    const used = new Set<number>();
    // Lo que una talla no alcanza a poner pasa a la siguiente, y la chica es
    // también la pasada de relleno de «ajustes-pueblo»: recorre todos los
    // candidatos que quedan con lo suyo más lo que le pasaron. Si aun así falta,
    // otra vuelta de 1/2 no pondría nada (un candidato que no sirvió no empieza
    // a servir con más casas puestas); town.test.ts lo comprueba desde afuera.
    //
    //   1  ──falta──►  3/4  ──falta──►  1/2 (relleno)  ──falta──►  queda sin poner
    let owed = 0;
    townShares(townQuota(ground, fill)).forEach((share, size) => {
      const scale = TOWN.sizes[size];
      let want = share + owed;
      for (let c = 0; c < spots.length && want > 0; c++) {
        if (used.has(c)) continue;
        const at = spots[c];
        if (!fits(at, scale) || !out.every(([x, y, s]) => sitsWellTurned([x, y, s], [at[0], at[1], scale]))) continue;
        used.add(c);
        out.push([at[0], at[1], scale, roll() < 0.5 ? 1 : -1]);
        want--;
      }
      owed = want;
    });
  });
  return out;
}

// ── La aldea: las casas de la ciudad cuando la loseta se ve chica ──
//
// Bajo unos 56 px por loseta, las casas del pueblo miden 3 o 4 px y quedan
// pegadas: la ciudad se vuelve un tejido de techos rojos y el caballero se
// pierde ahí. Un mapa resuelve lo mismo al alejarse: no achica todas las
// casas, dibuja unas pocas y más grandes. Eso es la aldea.
//
//        el pueblo (completo y mini)          la aldea (micro)
//      ╭──────────────────────────╮      ╭──────────────────────────╮
//      │ ⌂⌂ ⌂⌂⌂ ⌂ ⌂⌂ ⌂⌂⌂ ⌂⌂ ⌂⌂⌂ ⌂ │      │   ⌂          ⌂        ⌂  │
//      │ ⌂ ⌂⌂ ⌂⌂ ♞⌂ ⌂⌂ ⌂ ⌂⌂⌂ ⌂⌂ ⌂ │      │          ♞               │
//      │ ⌂⌂⌂ ⌂ ⌂⌂⌂ ⌂⌂ ⌂ ⌂⌂ ⌂⌂⌂ ⌂⌂ │      │   ⌂          ⌂        ⌂  │
//      ╰──────────────────────────╯      ╰──────────────────────────╯
//       el caballero va sobre las casas    el caballero queda en un claro
//
//   1. pocas        una casa por cada 1200 unidades² de suelo de ciudad
//   2. parejas      la misma cantidad en los cuatro giros de la loseta: manda
//                   el giro donde caben menos, y así la loseta no cambia de
//                   cara al girarla. Y nunca una sola: junto al escudo o al
//                   caballero, una casa suelta se lee como una mancha
//   3. grandes      de 1,1 a 1,4 veces la casa del módulo (HOUSE_HALF; las del
//                   pueblo miden de 1/2 a 1 desde la etapa «pueblo-2» del dibujo 0.4).
//                   Más chica que eso, a 36 px es una miga: antes que una
//                   miga, ninguna
//   4. repartidas   se mudan de a una hasta que ninguna quedaría más sola en
//                   otro sitio: lejos de las otras, de la muralla y de las
//                   figuras
//   5. un claro     ninguna se acerca a la caja de un meeple: ni a la del
//                   caballero, que es para quien se abre el claro, ni a la de
//                   un granjero o un ladrón que asome por sobre la muralla
//
// Las casas se ubican giro por giro, no una vez para los cuatro como el
// pueblo: el caballero se para en otro sitio en cada giro. Pero cuántas van se
// decide con los cuatro giros a la vista (regla 2).
//
// Con estas reglas llevan casas las ciudades donde caben dos o más en
// cualquier giro: C, G, M, N, O, P, Q, R, S y T. No lleva ninguna la ciudad que
// es una franja angosta (D, E, H, I, J, K y L: el caballero ocupa todo el
// ancho), ni la banda F, donde en algún giro no caben dos. Ahí la muralla, las
// torres y el escudo ya dicen ciudad. (Hasta el dibujo 0.4 tampoco llevaban la
// M, la N y la O: cambió con la muralla de esquina nueva.)
//
// Los números salieron de tres paneles a ciegas sobre mesas reales de 36 a
// 64 px. Con más casas volvía el tejido y los caballeros se perdían; con casas
// más chicas que 1,1 se veían migas; y una casa suelta junto al caballero le
// robaba la mirada.

/** Las reglas de la aldea. Tamaños de casa en veces HOUSE_HALF; aires y pasos en unidades de loseta. */
export const VILLAGE = {
  /** Una casa por cada tantas unidades² de suelo de ciudad, redondeando. */
  area: 1200,
  /** Con menos casas que estas, la ciudad no lleva ninguna. */
  least: 2,
  /** El tamaño con que se le busca sitio a una casa, y el más chico con que se dibuja. */
  size: 1.1,
  /** Hasta dónde crece una casa cuando todas tienen sitio. */
  grow: 1.4,
  /** El aire entre una casa y la caja de un meeple: a 36 px, un píxel y medio. */
  clear: 4.5,
  /**
   * El aire entre una casa y lo que no es suelo de ciudad (muralla, torres,
   * puerta, escudo): nada de eso entra, ni en parte, en la caja de la casa
   * agrandada en este tanto por lado.
   */
  wall: 1.2,
  /** El aire entre dos casas. */
  apart: 4,
  /** Lo más cerca que llega una casa al borde de la loseta. */
  edge: 2.5,
  /** Cada cuánto se prueba un sitio para el centro de una casa. */
  step: 1,
} as const;

/** De a cuánto crece una casa. */
const GROW_STEP = 0.05;

/** Cuántas casas le tocan a una ciudad con tanto suelo (en unidades²): una cada VILLAGE.area, redondeando. */
export const villageQuota = (ground: number): number => Math.round(ground / VILLAGE.area);

/** Una caja en la loseta: lo que ocupa una casa o una figura. */
export type Box = ReturnType<typeof boxOf>;
/** El aire entre dos cajas: lo que las separa en el eje donde están más lejos (negativo si se montan). */
const gapOf = (a: Box, b: Box) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
const houseBox = (at: Point, scale: number): Box => boxOf(at, [HOUSE_HALF[0] * scale, HOUSE_HALF[1] * scale]);
/** La caja de una casa del tamaño con que se le busca sitio. */
const siteBox = (at: Point): Box => houseBox(at, VILLAGE.size);
/** ¿Queda esta caja con su aire respecto de todas las demás? */
const apartFrom = (box: Box, others: readonly Box[]) => others.every((other) => gapOf(box, other) >= VILLAGE.apart);

/**
 * Qué tan sola queda una casa: el aire hasta lo más cercano, sea la muralla,
 * otra casa, la caja de una figura o el borde de la loseta. El borde cuenta
 * doble, porque al otro lado sigue la ciudad con sus casas:
 *
 *      ⌂ ←── a ──→ ║borde║ ←── a ──→ ⌂      (la vecina hace lo mismo)
 *
 * `wallAt(x, y)` dice a cuánto queda, desde un punto, lo que no es suelo de
 * ciudad. Se mira en las esquinas de la casa y en el medio de sus lados.
 *
 * Esta cuenta solo ordena los sitios (cuál queda más solo): los mínimos los
 * cuidan `stands` (borde, muralla, figuras) y `apartFrom` (entre casas). Por
 * eso aquí conviven dos medidas. La muralla va en línea recta y de centro de
 * celda a centro de celda: desde cada uno de esos ocho puntos nunca cuenta
 * más cerca de lo que está, y a lo más tres cuartos de unidad más lejos.
 * Entre punto y punto no se mira: si un saliente de la muralla cae ahí, la
 * casa lo tiene más cerca de lo que dice esta cuenta. Una caja va por el eje
 * donde está más lejos.
 */
export function roomOf(box: Box, wallAt: (x: number, y: number) => number, around: readonly Box[]): number {
  const [midX, midY] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
  const wall = Math.min(wallAt(box.left, box.top), wallAt(midX, box.top), wallAt(box.right, box.top), wallAt(box.left, midY), wallAt(box.right, midY), wallAt(box.left, box.bottom), wallAt(midX, box.bottom), wallAt(box.right, box.bottom));
  const edge = 2 * Math.min(box.left, box.top, 100 - box.right, 100 - box.bottom);
  let air = Math.min(wall, edge);
  for (const other of around) air = Math.min(air, gapOf(box, other));
  return air;
}

/** Lo que hace falta saber de una loseta ya girada para repartirle casas. */
export type Lot = {
  /** ¿Puede ir una casa aquí? Entera sobre suelo de ciudad, con su aire, lejos del borde y fuera del claro de toda figura. */
  stands: (box: Box) => boolean;
  /** Qué tan sola queda una casa (ver roomOf), contando las figuras de la loseta y las casas que se le digan. */
  room: (box: Box, others: readonly Box[]) => number;
  /** Los sitios donde cabe una casa del tamaño de base, por ciudad (0, 1…). */
  sites: readonly (readonly Point[])[];
  /** Cuántas casas le tocan a cada ciudad por su suelo. */
  quota: readonly number[];
};

/**
 * Mide un suelo ya pintado en la grilla: dónde cabe una casa y cuántas le
 * tocan a cada ciudad.
 *
 *   ground.cls    qué hay en cada celda (CLS): solo el suelo de ciudad sirve
 *   ground.city   de qué ciudad es cada celda: 1, 2… (0 si no es de ninguna)
 *   figures       la caja de cada meeple que puede ir en la loseta
 *   cities        cuántas ciudades tiene la loseta
 *
 * Los sitios y la cuota salen por ciudad: una casa nunca se cuenta en la
 * ciudad de al lado.
 */
export function lotFrom(ground: Pick<Scene, "cls" | "city">, figures: readonly Box[], cities: number): Lot {
  const offCity = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) offCity[i] = ground.cls[i] === CLS.city ? 0 : 1;
  const taken = rowSums(offCity);
  const toWall = distances(offCity);
  const stands = (box: Box) =>
    box.left >= VILLAGE.edge &&
    box.top >= VILLAGE.edge &&
    box.right <= 100 - VILLAGE.edge &&
    box.bottom <= 100 - VILLAGE.edge &&
    !touches(taken, box.left - VILLAGE.wall, box.top - VILLAGE.wall, box.right + VILLAGE.wall, box.bottom + VILLAGE.wall) &&
    figures.every((figure) => gapOf(box, figure) >= VILLAGE.clear);
  // `distances` ya responde en unidades de loseta: se lee la celda donde cae el punto, y nada más.
  const wallAt = (x: number, y: number) => toWall[Math.min(N - 1, Math.floor(y * RES)) * N + Math.min(N - 1, Math.floor(x * RES))];
  const room = (box: Box, others: readonly Box[]) => roomOf(box, wallAt, [...figures, ...others]);
  // Una casa que se para entera sobre suelo de ciudad tiene su centro en una ciudad: de ahí sale de cuál es.
  const cityAt = (x: number, y: number) => ground.city[Math.floor(y * RES) * N + Math.floor(x * RES)] - 1;
  const sites: Point[][] = Array.from({ length: cities }, () => []);
  // Se prueba cada centro entero de la loseta: `stands` descarta los que quedan cerca del borde.
  for (let y = 0; y <= 100; y += VILLAGE.step) for (let x = 0; x <= 100; x += VILLAGE.step) if (stands(siteBox([x, y]))) sites[cityAt(x, y)].push([x, y]);
  const quota = sites.map((_, index) => {
    let cells = 0;
    for (let i = 0; i < N * N; i++) if (ground.city[i] === index + 1 && !offCity[i]) cells++;
    return villageQuota(cells / (RES * RES));
  });
  return { stands, room, sites, quota };
}

/** Mide la loseta girada: dónde cabe una casa y cuántas le tocan a cada ciudad (ver lotFrom). */
export function lotOf(tile: BaseTile, turn: Turn): Lot {
  // La caja de cada figura que puede ir en la loseta en este giro, tal como la dibuja un sitio.
  const figures: Box[] = [...anchorsOf(tile)[turn / 90]].map(([label, anchor]) => {
    const { x, y, width, height } = meepleBox(anchor, poseOf(label));
    return { left: x, right: x + width, top: y, bottom: y + height };
  });
  return lotFrom(sceneOf(tile, turn), figures, (tile.cities ?? []).length);
}

/** Los ocho sentidos en que se puede barrer la loseta para llenarla desde una esquina. */
const SWEEPS: readonly ((a: Point, b: Point) => number)[] = [
  (a, b) => a[1] - b[1] || a[0] - b[0],
  (a, b) => a[1] - b[1] || b[0] - a[0],
  (a, b) => b[1] - a[1] || a[0] - b[0],
  (a, b) => b[1] - a[1] || b[0] - a[0],
  (a, b) => a[0] - b[0] || a[1] - b[1],
  (a, b) => a[0] - b[0] || b[1] - a[1],
  (a, b) => b[0] - a[0] || a[1] - b[1],
  (a, b) => b[0] - a[0] || b[1] - a[1],
];

/**
 * Cuántas casas del tamaño de base caben en esos sitios, además de las cajas
 * que ya están: se llena desde cada esquina, casa por casa, y se queda con el
 * barrido que más mete. Nunca busca más de `limit`.
 *
 *      ⌂ ⌂ ⌂ ⌂ →        ← ⌂ ⌂ ⌂ ⌂        ⌂ ⌂ ↓
 *      ⌂ ⌂ ⌂ →            ← ⌂ ⌂ ⌂        ⌂ ⌂ ↓      (y así los ocho)
 *
 * Para saber si caben dos alcanza siempre: dos casas que no se estorban están
 * separadas a lo ancho o a lo alto, y el barrido que parte de ese lado toma
 * la de la punta y después encuentra a la otra.
 */
export function fillLot(sites: readonly Point[], taken: readonly Box[], limit: number): Point[] {
  let best: Point[] = [];
  for (const sweep of SWEEPS) {
    if (best.length >= limit) break;
    const boxes = [...taken];
    const homes: Point[] = [];
    for (const at of [...sites].sort(sweep)) {
      if (homes.length >= limit) break;
      if (!apartFrom(siteBox(at), boxes)) continue;
      boxes.push(siteBox(at));
      homes.push(at);
    }
    if (homes.length > best.length) best = homes;
  }
  return best;
}

/**
 * De los sitios de un plan se queda con `count` (o con todos, si son menos):
 * cada vez, el que queda más solo respecto de las cajas que ya están y de los
 * que ya eligió.
 *
 *      plan      ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂
 *      1º                    ⌂                   el del medio: lo más lejos de los bordes
 *      2º y 3º     ⌂         ⌂         ⌂         después, lo más lejos de ese y del borde
 *
 * La 2ª y la 3ª no llegan a las puntas del plan porque el borde de la loseta
 * también cuenta (ver roomOf). Como cuenta doble, se quedan mucho más cerca
 * de la punta que de la del medio: en una fila de 10 a 90, en 17 y en 83.
 */
export function farthest(lot: Lot, plan: readonly Point[], count: number, taken: readonly Box[]): Point[] {
  const left = [...plan];
  const kept: Point[] = [];
  while (kept.length < count && left.length) {
    const boxes = [...taken, ...kept.map(siteBox)];
    let [best, most] = [0, -Infinity];
    left.forEach((at, k) => {
      const air = lot.room(siteBox(at), boxes);
      if (air > most) [best, most] = [k, air];
    });
    kept.push(left.splice(best, 1)[0]);
  }
  return kept;
}

/** ¿El reparto `a` deja más sola a su casa más apretada que `b`? Si empatan, se mira la que sigue, y así. */
function roomier(a: readonly number[], b: readonly number[]): boolean {
  const [x, y] = [[...a].sort((p, q) => p - q), [...b].sort((p, q) => p - q)];
  for (let k = 0; k < x.length; k++) if (Math.abs(x[k] - y[k]) > 1e-9) return x[k] > y[k];
  return false;
}

/**
 * Separa las casas: de a una, cada casa se muda al sitio que deja el reparto
 * más holgado, y se repite hasta que ninguna mejora mudándose.
 *
 *      ⌂⌂  ⌂                 ⌂    ⌂    ⌂
 *      ───────────    →     ───────────
 *
 * "Más holgado" es comparar primero la casa más apretada de cada reparto; si
 * empatan, la segunda más apretada, y así. Cada mudanza mejora esa lista, y
 * los repartos posibles son finitos: por eso termina.
 */
export function spread(lot: Lot, sites: readonly Point[], homes: readonly Point[], taken: readonly Box[]): Point[] {
  const placed = [...homes];
  for (let moved = true; moved; ) {
    moved = false;
    for (let mine = 0; mine < placed.length; mine++) {
      const rest = placed.filter((_, k) => k !== mine);
      const around = [...taken, ...rest.map(siteBox)];
      // El aire que tendría cada una de las otras si esta casa no estuviera
      const alone = rest.map((at, k) => lot.room(siteBox(at), [...taken, ...rest.filter((_, j) => j !== k).map(siteBox)]));
      const rooms = (box: Box) => [lot.room(box, around), ...rest.map((at, k) => Math.min(alone[k], gapOf(siteBox(at), box)))];
      let best = rooms(siteBox(placed[mine]));
      for (const site of sites) {
        if (!apartFrom(siteBox(site), around)) continue;
        const next = rooms(siteBox(site));
        if (!roomier(next, best)) continue;
        best = next;
        placed[mine] = site;
        moved = true;
      }
    }
  }
  return placed;
}

/**
 * Reparte las casas de una ciudad en los cuatro giros de la loseta, todavía
 * del tamaño de base.
 *
 * `plans` trae, por giro, sitios donde ya se sabe que caben casas sin
 * estorbarse. De ahí sale cuántas van: las que caben en el giro más apretado,
 * sin pasar de `quota`. Después, en cada giro:
 *
 *   1. del plan se quedan las más separadas
 *   2. se mudan de a una hasta que ninguna quedaría más sola en otro sitio
 *   3. si con eso se abrió lugar para una más en los cuatro giros, se suma y
 *      se vuelve al paso 2
 *
 * Al terminar, o la ciudad llegó a su cuota, o hay un giro donde no cabe ni
 * una casa más al lado de las que quedaron.
 */
export function settleCity(lots: readonly Lot[], city: number, taken: readonly (readonly Box[])[], plans: readonly (readonly Point[])[], quota: number): Point[][] {
  for (let plan = plans; ; ) {
    const count = Math.min(quota, ...plan.map((sites) => sites.length));
    const homes = lots.map((lot, k) => spread(lot, lot.sites[city], farthest(lot, plan[k], count, taken[k]), taken[k]));
    if (count >= quota) return homes;
    const extra = lots.map((lot, k) => fillLot(lot.sites[city], [...taken[k], ...homes[k].map(siteBox)], 1)[0]);
    if (extra.some((at) => !at)) return homes;
    plan = homes.map((list, k) => [...list, extra[k]]);
  }
}

/**
 * Con todas en su sitio, las casas crecen parejo: un paso cada una por vuelta,
 * hasta que ninguna puede más. Devuelve el tamaño con que queda cada una.
 *
 *      vuelta 1     ⌂  ⌂  ⌂      todas a 1,15
 *      vuelta 2     ⌂  ⌂  ⌂      todas a 1,2
 *      vuelta 3     ⌂  ⌂  ⌂      la del medio ya toca a sus vecinas: se queda,
 *                                y las otras siguen mientras tengan lugar
 */
export function growEvenly(lot: Lot, homes: readonly Point[], taken: readonly Box[]): number[] {
  const scales = homes.map((): number => VILLAGE.size);
  for (let grew = true; grew; ) {
    grew = false;
    homes.forEach((at, mine) => {
      const scale = Math.round((scales[mine] + GROW_STEP) * 100) / 100;
      const box = houseBox(at, scale);
      const others = homes.flatMap((other, k) => (k === mine ? [] : [houseBox(other, scales[k])]));
      if (scale > VILLAGE.grow || !lot.stands(box) || !apartFrom(box, [...taken, ...others])) return;
      scales[mine] = scale;
      grew = true;
    });
  }
  return scales;
}

/** Una casa de la aldea antes de dibujarla: dónde va su centro y de qué tamaño quedó. */
export type Home = { at: Point; scale: number };

/**
 * Reparte las casas de todas las ciudades de una loseta, en sus cuatro giros
 * (`lots` trae un lote por giro).
 *
 * Las ciudades se reparten de a una, y cada una respeta las casas de las que
 * ya se repartieron: entre dos casas queda el mismo aire aunque sean de
 * ciudades distintas.
 *
 *      ciudad 1  ⌂   ⌂ ┃ ⌂   ⌂  ciudad 2       y no      ⌂   ⌂┃⌂   ⌂
 *                  4 o más                               pegadas
 *
 * Una ciudad donde en algún giro no caben dos casas queda sin ninguna en los
 * cuatro: nunca una sola.
 */
export function settleTile(lots: readonly Lot[], cities: number): Home[][] {
  const all = lots.map((): Home[] => []);
  // Sin lotes no hay giros donde repartir.
  for (let city = 0; lots.length && city < cities; city++) {
    const taken = all.map((homes) => homes.map((home) => houseBox(home.at, home.scale)));
    // La cuota es la del giro que menos suelo midió: de un giro a otro la grilla puede dar una celda de diferencia.
    const quota = Math.min(...lots.map((lot) => lot.quota[city]));
    const plans = lots.map((lot, k) => fillLot(lot.sites[city], taken[k], quota));
    const placed = settleCity(lots, city, taken, plans, quota);
    if (placed[0].length < VILLAGE.least) continue;
    placed.forEach((homes, k) => {
      const scales = growEvenly(lots[k], homes, taken[k]);
      homes.forEach((at, mine) => all[k].push({ at, scale: scales[mine] }));
    });
  }
  return all;
}

/** Las aldeas ya repartidas, por letra (ver la nota junto a SCENES). */
const VILLAGES = new Map<TileId, readonly (readonly House[])[]>();

/**
 * La aldea de la loseta en sus cuatro giros (0, 90, 180 y 270): las casas de
 * cada giro, ya en la loseta girada y en el orden en que se dibujan (de la
 * más lejana a la más cercana). Se reparten juntos porque la cantidad de
 * casas de cada ciudad es la misma en los cuatro.
 */
export function villagesOf(tile: BaseTile): readonly (readonly House[])[] {
  const known = VILLAGES.get(tile.id);
  if (known) return known;
  const cities = (tile.cities ?? []).length;
  // Sin ciudad no hay nada que medir (y medir un lote cuesta: hay que ubicar a todos los meeples).
  const all = cities ? settleTile(TURNS.map((turn) => lotOf(tile, turn)), cities) : TURNS.map((): Home[] => []);
  const villages = TURNS.map((turn, k) => {
    const roll = dice(tile.id.charCodeAt(0) * 31337 + 5 + turn);
    return [...all[k]].sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).map((home): House => [home.at[0], home.at[1], home.scale, roll() < 0.5 ? 1 : -1]);
  });
  VILLAGES.set(tile.id, villages);
  return villages;
}

/** Las casas de la loseta cuando se ve chica, en un giro (ver villagesOf). */
export function villageOf(tile: BaseTile, turn: Turn): readonly House[] {
  return villagesOf(tile)[turn / 90];
}

// ── El suelo: manchas, matas y piedritas ──
// Tampoco se anotan a mano: salen de un azar estable y del propio dibujo, que
// dice dónde hay pasto y dónde ciudad.

/** El suelo de la loseta sin girar. */
export function landOf(tile: BaseTile): Ground {
  const roll = dice(tile.id.charCodeAt(0) * 7919);
  const spot = (): Point => [round(6 + roll() * 88), round(6 + roll() * 88)];
  const apart = (points: readonly Point[], [x, y]: Point, gap: number) => points.every(([px, py]) => far(px - x, py - y) >= gap);
  // Por giro: lo que no es pasto limpio, y (sin girar) lo que no es suelo de ciudad
  const notGrass = TURNS.map((turn) => rowSums(sceneOf(tile, turn).cls.map((value) => (value === CLS.grass ? 0 : 1))));
  const notCity = rowSums(sceneOf(tile, 0).cls.map((value) => (value === CLS.city ? 0 : 1)));
  /** Todo lo que rodea al punto, a `reach` unidades, es de lo pedido (en la loseta sin girar). */
  const all = (sums: Int32Array, [x, y]: Point, reach: number) => x - reach >= 1 && y - reach >= 1 && x + reach <= 99 && y + reach <= 99 && boxSum(sums, x - reach, y - reach, x + reach, y + reach) === 0;
  // Las matas se dibujan derechas: tienen que caer sobre pasto limpio en los cuatro giros
  const tuftFits = (at: Point) =>
    TURNS.every((turn, k) => {
      const [x, y] = turnPoint(at, turn);
      return x >= 5 && y >= 6 && x <= 94 && y <= 97 && boxSum(notGrass[k], x - 3.4, y - 4.2, x + 4.2, y + 1.6) === 0;
    });

  // Una mancha de pasto o de tierra solo pide su suelo a 6 (o 9) alrededor del
  // centro, y mide de radio de 9 a 19: cerca del borde se sale del cuadro (en
  // la M, hasta x = −10,3; en la I, −10,7; en el juego base, 23 manchas de 18
  // losetas). Es a propósito, aunque ningún comentario lo decía: el recorte de
  // la loseta (el clipPath de TileArt) la corta en el borde, como corta el
  // campo y la ciudad, que siguen en la loseta vecina, y lo que cae bajo un
  // camino o una muralla queda tapado por ellos. Así la mancha se lee como
  // suelo que sigue, no como un óvalo puesto adentro.
  //
  //      │  ╭─────╮        ← la mitad de afuera no se ve: el recorte la corta
  //    ╭─┼──╯     │
  //    ╰─┼────────╯
  //      │ borde de la loseta
  const dark: Patch[] = [];
  const light: Patch[] = [];
  const dirt: Patch[] = [];
  const tufts: Point[] = [];
  const specks: Point[] = [];
  const centers: Point[] = [];
  for (let tries = 0; tries < 400 && dark.length + light.length < 4; tries++) {
    const at = spot();
    if (!all(notGrass[0], at, 6) || !apart(centers, at, 26)) continue;
    centers.push(at);
    const patch: Patch = [at, Math.round(12 + roll() * 7), Math.round(5 + roll() * 3), Math.round(roll() * 50 - 25)];
    if (light.length < 1 && dark.length >= 1) light.push(patch);
    else dark.push(patch);
  }
  const yards: Point[] = [];
  for (let tries = 0; tries < 300 && dirt.length < 3 && tile.cities; tries++) {
    const at = spot();
    if (!all(notCity, at, 9) || !apart(yards, at, 30)) continue;
    yards.push(at);
    dirt.push([at, Math.round(9 + roll() * 6), Math.round(5 + roll() * 3), Math.round(roll() * 50 - 25)]);
  }
  for (let tries = 0; tries < 500 && tufts.length < 5; tries++) {
    const at = spot();
    if (!tuftFits(at) || !apart(tufts, at, 17)) continue;
    tufts.push(at);
  }
  for (let tries = 0; tries < 600 && specks.length < 12 && tile.cities; tries++) {
    const at = spot();
    if (!all(notCity, at, 3.6) || !apart(specks, at, 13)) continue;
    specks.push(at);
  }
  return { dark, light, dirt, tufts, specks };
}
