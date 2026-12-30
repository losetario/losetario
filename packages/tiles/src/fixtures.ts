// Lo fijo de cada loseta: por dónde va la muralla y dónde están sus torres, la
// puerta, la torre del homenaje, la iglesia, el caserío del cruce, las granjas,
// los pinos y los arbustos. Y las medidas de cada pieza.
//
// Son solo datos. Los dibuja TileArt (por shapes.ts y layers.ts), y los lee
// tools/survey.ts para repartir las casas alrededor y para que ningún meeple quede
// parado encima de una torre o de un árbol. Por eso viven aparte: los dos los
// necesitan, y los dos leen las mismas medidas.
//
// Todo se anota en la loseta sin girar. Al girarla, cada cosa cambia de lugar
// con `turnPoint`, pero se dibuja siempre derecha:
//
//        giro 0                 giro 90
//      ╲▒▒▒▒▒▒▒▒▒╱            ▲      ▒▒╱
//       █‾‾‾‾‾‾‾█             █‾╲▒▒▒▒▒     la torre cambió de lugar con la
//                                │▒▒▒▒     muralla, pero sigue derecha
//                             ▲  │▒▒▒▒
//                             █_╱▒▒▒▒▒
import { LANDSCAPES as BAKED_LANDSCAPES } from "./baked";
import { fieldPath } from "./fields";
import { FIGURE_SIZE, figureSpan } from "./meeple";
import { flatten, inside, turnPath, type Pt } from "./paths";
import { BAND_SOUTH_WALL, BASE_TILES, capWall, CITY_PATH, CORNER_WALL, GATE as GATE_AT, layoutOf, NORTH_WALL, SIDE_TURN, SOUTH_WALL, TURNS, TWIN_WALL, type BaseTile, type City, type Side, type TileId } from "./tiles";
import { toTurn, type Turn } from "./turn";

export type Point = readonly [x: number, y: number];
/** Un adorno: dónde va su centro y su tamaño (1 = normal). */
export type Prop = readonly [x: number, y: number, scale: number];

const round = (value: number) => Math.round(value * 10) / 10;

/** Gira un punto con la loseta, en sentido horario. */
export function turnPoint([x, y]: Point, anyTurn: Turn): Point {
  const turn = toTurn(anyTurn);
  if (turn === 90) return [round(100 - y), x];
  if (turn === 180) return [round(100 - x), round(100 - y)];
  if (turn === 270) return [y, round(100 - x)];
  return [x, y];
}

export const turnProp = ([x, y, scale]: Prop, turn: Turn): Prop => [...turnPoint([x, y], turn), scale];

export { SIDE_TURN };

// ── Las medidas de cada pieza ──
// shapes.ts las dibuja y survey.ts las mide: un solo lugar para las dos cosas.

/** El camino: el grueso de su borde y el de su relleno. */
export const ROAD = { edge: 10.2, fill: 7.4 } as const;

/**
 * El grosor de la tinta (el contorno oscuro), en unidades de la loseta.
 *
 *   building   todo lo construido: casas, torres, puerta, iglesia, granja
 *   pine       los pinos, un poco más finos
 *   cross      la cruz de la iglesia y las saeteras de las torres
 *
 * TileArt dibuja con estos números y survey.ts mide con los mismos (la mitad
 * hacia cada lado del trazo). Si aquí cambia uno, la tabla de baked.ts queda
 * vieja y la prueba avisa: no hay otra copia que actualizar a mano.
 */
export const INK = { building: 1, pine: 0.8, cross: 1.3 } as const;
/**
 * El grosor de un trazo tal como hay que escribirlo en el SVG: nada si mide 1.
 * Un trazo sin grosor declarado ya mide 1, así que escribirlo serían bytes de
 * más en cada loseta.
 */
export const inkAttr = (width: number): number | undefined => (width === 1 ? undefined : width);

// ── El módulo: la casa ──
//
// Toda pieza construida se mide con la casa de tamaño 1 (HOUSE_HALF, la del
// dibujo 0.1): un paso a lo ancho es un cuarto de su medio ancho y un paso a
// lo alto, un cuarto de su medio alto. Cada medida de abajo es un número
// entero de pasos, y la razón de cada una está escrita al lado (y en la
// bitácora del dibujo 0.4, sección «piezas», con la tabla entera).
//
//        ├── 8 pasos H = 15 ──┤
//         ___________                ┬
//        /__________/\               │ 8 pasos V = 11,2
//        |  casa    | |              │
//        |__________|_|              ┴
//
// Las alturas se cuentan desde el punto de la pieza (el que le da su tabla).

/** Media caja de una casa en tamaño 1: ancho y alto desde su centro. */
export const HOUSE_HALF: Point = [7.5, 5.6];

/** Un paso del módulo: a lo ancho (H = 1,875) y a lo alto (V = 1,4). */
export const STEP = { x: HOUSE_HALF[0] / 4, y: HOUSE_HALF[1] / 4 } as const;
/** k pasos a lo ancho. */
const across = (k: number) => k * STEP.x;
/** k pasos a lo alto, sin la cola de la coma flotante (5 pasos dan 7 y no 7,000000000000001). */
const up = (k: number) => Math.round(k * STEP.y * 1e9) / 1e9;
/**
 * Cuántos pasos V mide de alto un triángulo equilátero sobre una base de
 * medio ancho `half`: √3 × half, llevado al primer paso que lo alcanza. Lo
 * usan el cono de la torre del homenaje y los pisos del pino.
 *
 *          /\       alto = √3 × medio ancho, hacia arriba al paso
 *         /  \
 *        /____\     ← la base
 */
const equilateralSteps = (half: number) => Math.ceil((Math.sqrt(3) * half) / STEP.y - 1e-9);
/** El primer número de pasos de `unit` que pasa de `value`. */
const past = (value: number, unit: number) => Math.floor(value / unit + 1e-9) + 1;

/**
 * La muralla tiene alto. Son tres franjas sobre la misma curva, y las tres
 * miden lo mismo: 4 pasos V (5,6). La muralla entera, de lo alto de las
 * almenas al pie de la cara, mide de alto una casa (8 pasos V = 11,2), y cada
 * franja asoma 2 pasos bajo la de encima. (Hasta la etapa «ubicación» del
 * dibujo 0.4 el adarve medía 6,6 y la cara 7: esas dos venían del dibujo 0.1,
 * que corría la cara 2,6 y no tenía almenas. 0.2 corrió la cara a 3,2 y le
 * agregó las almenas, subidas 3,3 y de 4,8 de ancho. La tabla, con su razón,
 * está en la bitácora.)
 *
 *          ┌──┐    ┌──┐    ┌──┐       almenas: la curva corrida `crest` (2V) hacia arriba
 *     ─────┴──┴────┴──┴────┴──┴─── ┬
 *     ════════╪═══════╪═══════╪═══ │ 8V: el adarve (la curva tal cual), con una junta
 *     ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │    bajo cada hueco; la cara de piedra, corrida
 *     ──────────────────────────── ┴    `face` (2V) hacia abajo
 *          ├──┤├──┤
 *         almena y hueco: 2 pasos H cada uno
 *
 *   walk, faceWidth, crestWidth   4 pasos V cada una, con su tinta (1 por lado)
 *   face, crest                   2 pasos V hacia abajo y hacia arriba
 *   merlon                        el ancho de una almena y de un hueco, por
 *                                 fuera: el hueco se lee a 72 px (lo más chico
 *                                 a que se dibujan las almenas): 1,5 px = 2,08,
 *                                 al paso H de arriba
 *   joint                         el guion del adarve: un paso H, uno por
 *                                 almena, bajo el medio de cada hueco
 *   ink                           la tinta de cada franja, por lado
 */
const WALL_BAND = up(4);
export const WALL = {
  walk: WALL_BAND,
  face: up(2),
  faceWidth: WALL_BAND,
  crest: -up(2),
  crestWidth: WALL_BAND,
  merlon: across(past(1.5 / 0.72, STEP.x)),
  joint: STEP.x,
  ink: INK.building,
} as const;

// La muralla, desde su curva: hasta dónde suben las almenas (5,6) y hasta
// dónde baja la cara de piedra (5,6). Las piezas que se paran en la muralla
// pasan las almenas y bajan hasta el pie de la cara.
const CREST_TOP = -WALL.crest + WALL.crestWidth / 2;
const FACE_FOOT = WALL.face + WALL.faceWidth / 2;

/**
 * Una torre de la muralla, desde su punto (que está sobre la curva):
 *
 *            ▲  tip      la punta del cono: 7 + 7 = 14 arriba del punto
 *           ╱ ╲
 *         ╱_____╲  eaveAt = top: el alero, sobre el cuerpo (7 arriba)
 *          │   ▒│
 *          │ ┃ ▒│      la saetera en el eje; el paso de la derecha, en sombra
 *     ═════│═══▒│═════ la curva de la muralla (el punto)
 *          │   ▒│
 *          └────┘  foot: 7 abajo, en el suelo
 *          ├body┤
 *
 *   body    2 pasos: el primero que tapa el adarve entero (5,6 de ancho)
 *   eave    3 pasos: el alero sobresale uno por lado
 *   top     5 pasos V: el primero que pasa las almenas (5,6)
 *   foot    5 pasos V: el primero que pasa el pie de la cara (5,6)
 *   tip     top + el cono. El cono mide lo mismo que el alto del alero sobre
 *           el punto (eaveAt, 5 pasos V). No es el triángulo equilátero que
 *           se escribió primero (16,8): de la lista 16,8 → 15,4 → 14, bajando
 *           un paso V cada vez, es el primero con que pasan las pruebas duras
 *           (el mismo procedimiento del paso 4 de R2; bitácora 0.4, «piezas»)
 *   shade   desde dónde, a la derecha del eje, va la sombra del cuerpo
 *   slit    el largo de la saetera, centrada entre la curva y el alero
 */
const TOWER_BODY = across(past(WALL.walk / 2, STEP.x));
const TOWER_EAVE = TOWER_BODY + STEP.x;
const TOWER_TOP = past(CREST_TOP, STEP.y); // en pasos V, como los que siguen
export const TOWER = {
  body: TOWER_BODY,
  top: up(TOWER_TOP),
  foot: up(past(FACE_FOOT, STEP.y)),
  eave: TOWER_EAVE,
  eaveAt: up(TOWER_TOP),
  tip: up(TOWER_TOP * 2),
  shade: STEP.x,
  slit: up(2),
} as const;

/**
 * La torre del homenaje: redonda (su base se curva `sag`), con una galería y
 * el cono grande. Un paso más ancha que la de muralla, y más alta.
 *
 *              ▲  tip: 9,8 + 14 = 23,8
 *             ╱ ╲
 *            ╱   ╲
 *          ╱_______╲  eaveAt = bandTop (9,8): el cono, al ras de la galería
 *          █████████  la galería: 2 pasos V, lo que se lee a 56 px
 *           │     ▒│  bandFoot = top (7)
 *           │  ┃  ▒│
 *           │     ▒│  el punto
 *            ╲____╱   foot (7) y la curva de la base (sag, 1 paso)
 *
 *   body   3 pasos: uno más que la torre de muralla
 *   band   4 pasos: la galería sobresale uno por lado
 *   eave   el de la galería: el cono apoya al ras
 *   tip    eaveAt + el cono: un triángulo equilátero sobre el alero
 *          (√3 × 7,5 = 13 → 10 pasos V = 14). No sigue el cono corto de la
 *          torre de muralla: ese cambio lo forzaron las pruebas de la torre, y
 *          el homenaje con el equilátero solo dejaba de caber en la R, que por
 *          eso salió de la tabla KEEPS (hoy la torre del homenaje va por regla:
 *          ver keepsAt)
 */
const KEEP_BODY = TOWER.body + STEP.x;
const KEEP_BAND = KEEP_BODY + STEP.x;
// La galería se lee en mini: 1,5 px a 56 px (0,56 px por unidad), al paso V de arriba
const KEEP_BAND_TOP = TOWER_TOP + past(1.5 / 0.56, STEP.y);
export const KEEP = {
  body: KEEP_BODY,
  top: TOWER.top,
  foot: TOWER.foot,
  sag: STEP.y,
  band: KEEP_BAND,
  bandTop: up(KEEP_BAND_TOP),
  bandFoot: TOWER.top,
  eave: KEEP_BAND,
  eaveAt: up(KEEP_BAND_TOP),
  tip: up(KEEP_BAND_TOP + equilateralSteps(KEEP_BAND)),
  shade: STEP.x,
  slit: TOWER.slit,
} as const;

/**
 * El bloque de la puerta, desde su punto (sobre la muralla, donde la cruza el
 * camino): medio ancho, cuánto sube y baja, su arco y sus almenas.
 *
 *        ┌──┐  ┌──┐  ┌──┐    tres almenas y dos huecos iguales (2,25)
 *        │  └──┘  └──┘  │    top: 7, lo alto de las almenas de la muralla
 *    ════│══════════════│════ la muralla (el punto)
 *        │     ╭──╮     │    el arco cierra justo bajo la curva (0,45)
 *        │     │  │     │
 *        └─────┘  └─────┘    foot: 7, en el suelo
 *              ├──┤
 *        el arco: 7,5 de ancho, más que el relleno del camino (7,4)
 *
 *   block     3 pasos: el primero que tapa el borde del camino (10,2)
 *   arch      el radio: 2 pasos, el primero cuyo ancho pasa el relleno del camino
 *   archRise  la jamba: el mayor número de pasos V con que el arco no pasa de la curva
 *   merlon    el ancho de una almena o de un hueco: el bloque partido en cinco
 *   notch     lo que baja el hueco entre dos almenas: un paso V
 */
const GATE_BLOCK = across(past(ROAD.edge / 2, STEP.x));
const GATE_ARCH = across(past(ROAD.fill / 2, STEP.x));
const GATE_FOOT = up(past(FACE_FOOT, STEP.y));
export const GATEHOUSE = {
  block: GATE_BLOCK,
  top: up(past(CREST_TOP, STEP.y)),
  foot: GATE_FOOT,
  arch: GATE_ARCH,
  archRise: up(Math.floor((GATE_FOOT - GATE_ARCH) / STEP.y + 1e-9)),
  merlon: (GATE_BLOCK * 2) / 5,
  notch: STEP.y,
} as const;

/**
 * Un pino en tamaño 1, de dos pisos. Su punto es el centro de su caja.
 *
 *          ▲          tip: 8,4 arriba
 *         ╱ ╲         piso de arriba: medio ancho 2 pasos, 7 de alto
 *        ╱___╲
 *         ╱ ╲         el de abajo arranca a 1 paso del eje y abre hasta `half`
 *        ╱   ╲        (3 pasos), con la misma pendiente: 7 de alto
 *       ╱_____╲
 *          ┃          el tronco: 1 paso de ancho y 2 pasos V de alto
 *                     foot: 8,4 abajo
 *
 *   half    tan ancho como el cono de una torre: árbol y torre del mismo porte
 *   upper   el medio ancho del piso de arriba, un paso menos
 *   step    a cuánto del eje arranca el piso de abajo
 *   trunk   el medio ancho del tronco
 *   tier    el alto de cada piso: el triángulo equilátero del de arriba (6,5 → 7)
 *   stem    lo que asoma el tronco: 1 px a 56 px, al paso V de arriba
 */
const PINE_UPPER = TOWER.eave - STEP.x;
// En pasos V: cada piso, el tronco (1 px a 56 px, al paso de arriba) y el pino entero
const PINE_TIER = equilateralSteps(PINE_UPPER);
const PINE_STEM = past(1 / 0.56, STEP.y);
const PINE_TALL = PINE_TIER * 2 + PINE_STEM;
export const PINE = {
  half: TOWER.eave,
  upper: PINE_UPPER,
  step: STEP.x,
  trunk: STEP.x / 2,
  tier: up(PINE_TIER),
  stem: up(PINE_STEM),
  tip: up(PINE_TALL / 2),
  foot: up(PINE_TALL / 2),
} as const;
/** Media caja de un pino en tamaño 1: la exacta, porque su punto es el centro. */
export const PINE_HALF: Point = [PINE.half, PINE.tip];

/**
 * Un arbusto en tamaño 1: tres copas del mismo radio, dos abajo y una arriba,
 * y un brillo en la de arriba, del lado de la luz (la izquierda: la sombra de
 * torres y pinos va a la derecha). La silueta es la del dibujo 0.1; sus
 * medidas salen del módulo (bitácora 0.4, «paisaje»). Hasta esa etapa eran
 * las que les puso 0.2 (copa 3,1, separación 3, alzada 1,5 y el brillo de 3
 * escrito suelto en shapes.ts); 0.1 tenía 3,8, 3,6, 1,8 y brillo de 3,8.
 *
 *            ( ° )           ° el brillo: medio paso H a la izquierda y un
 *         (   ●   )            paso V arriba del centro de la copa de arriba
 *          (  )(  )          ● el punto del arbusto
 *         ├spread┤           las de abajo, `rise` abajo; la de arriba, `rise` arriba
 *
 *   crown    el radio de cada copa: tan ancha como el piso de arriba del pino
 *            (2 pasos H): los dos árboles del campo tienen el mismo follaje
 *   spread   cuánto se aparta del eje cada copa de abajo en tamaño 1: la
 *            proporción de 0.1 (3,6 de 3,8 de copa), al paso H más cercano
 *   rise     la proporción de 0.1 (1,8 de 3,8), al paso V más cercano
 *   leaf     el diámetro del brillo: media copa, como en 0.1 (3,8 de 7,6)
 *   glint    dónde va el brillo, desde la copa de arriba: lo de 0.1
 *            (−0,8; −1,0) llevado a la copa nueva, en y al paso V más cercano
 *            y en x al medio paso H más cercano (con pasos enteros caería al
 *            eje y se perdería el lado de la luz)
 */
const BUSH_CROWN = PINE_UPPER;
const BUSH_V01 = { crown: 3.8, spread: 3.6, rise: 1.8, glint: [-0.8, -1] } as const;
export const BUSH = {
  crown: BUSH_CROWN,
  spread: across(Math.round(((BUSH_V01.spread / BUSH_V01.crown) * BUSH_CROWN) / STEP.x)),
  rise: up(Math.round(((BUSH_V01.rise / BUSH_V01.crown) * BUSH_CROWN) / STEP.y)),
  leaf: BUSH_CROWN,
  glint: [
    (Math.round(((BUSH_V01.glint[0] / BUSH_V01.crown) * BUSH_CROWN) / (STEP.x / 2)) * STEP.x) / 2,
    up(Math.round(((BUSH_V01.glint[1] / BUSH_V01.crown) * BUSH_CROWN) / STEP.y)),
  ] as Point,
} as const;
/** Media caja de un arbusto: las copas no llevan contorno de tinta. */
export const bushHalf = (scale: number): Point => [BUSH.spread * scale + BUSH.crown, BUSH.rise + BUSH.crown];

/**
 * El escudo, desde su punto (el cruce de sus cuarteles). La forma es la del
 * dibujo 0.1; sus medidas salen del módulo (hasta la etapa «ubicación» del
 * dibujo 0.4 eran 8, 9 y 10, con el filete de 1,3 y el control de 6,5
 * escritos sueltos en TileArt y shapes.ts).
 *
 *       ┌────┬────┐   top: 6 pasos V (8,4) sobre el punto
 *       │    │████│
 *       ├────●────┤   ● el punto
 *       │████│    │
 *        ╲███│   ╱    bend: el control de cada lado de la punta, 5 pasos V abajo
 *          ╲ │ ╱
 *            ▼        foot: 7 pasos V (9,8) bajo el punto
 *       ├─ half ─┤
 *
 *   half   una casa de ancho (8 pasos H = 15): 4 pasos por lado
 *   top    la proporción del escudo de 0.1 (16 de ancho, 9 arriba, 10 abajo),
 *   foot   llevada a 15 de ancho y al paso V más cercano: 8,44 → 8,4; 9,375 → 9,8
 *   bend   el control de 0.1 (0,65 del pie), al paso V más cercano: 6,37 → 7
 *   rim    el filete de piedra por fuera del contorno: el de 0.1 (1,3), al paso V
 *   edge   hasta donde llega la tinta: el filete más la tinta de todo lo construido
 */
export const SHIELD = { half: across(4), top: up(6), foot: up(7), bend: up(5), rim: STEP.y, edge: STEP.y + INK.building } as const;

/** Nada alto (un cono, un escudo) se acerca más que esto al marco de la loseta. */
export const FRAME_GAP = 2.5;

// ── Murallas ──

/** La muralla: solo el lado que da al campo. Por el borde de la loseta la ciudad sigue en la vecina. */
export type Wall = { path: string; towers: readonly Point[] };

/** Un punto de una curva de un solo tramo ("M… L…", "M… Q…" o "M… C…"), a `t` de su recorrido (0 a 1). */
export function curvePoint(path: string, t: number): Point {
  const [x, y] = along(path, t);
  return [round(x), round(y)];
}

/** Lo mismo, sin redondear: para buscar sobre la curva. */
function along(path: string, t: number): Point {
  const n = path.match(/-?\d*\.?\d+/g)!.map(Number);
  const u = 1 - t;
  if (n.length === 4) return [u * n[0] + t * n[2], u * n[1] + t * n[3]];
  if (n.length === 6) return [u * u * n[0] + 2 * u * t * n[2] + t * t * n[4], u * u * n[1] + 2 * u * t * n[3] + t * t * n[5]];
  return [u * u * u * n[0] + 3 * u * u * t * n[2] + 3 * u * t * t * n[4] + t * t * t * n[6], u * u * u * n[1] + 3 * u * u * t * n[3] + 3 * u * t * t * n[5] + t * t * t * n[7]];
}

/** En cuántos trozos se mide el largo de una curva. Con 4000, cada trozo mide menos de 0,05. */
const SAMPLES = 4000;

/**
 * Una curva medida por su largo: SAMPLES + 1 puntos parejos en t y el largo
 * recorrido hasta cada uno. El parámetro t no avanza parejo por la curva (en
 * una cuadrática, corre más rápido por el medio), así que «a un cuarto del
 * largo» no es t = 0,25: se busca aquí.
 */
function measured(path: string): { points: Point[]; lengths: number[] } {
  const points: Point[] = [];
  const lengths: number[] = [];
  for (let k = 0; k <= SAMPLES; k++) {
    points.push(along(path, k / SAMPLES));
    lengths.push(k ? lengths[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]) : 0);
  }
  return { points, lengths };
}

/** Lo que necesita una torre hasta el marco: su cono sube 14 (`TOWER.tip`) y le siguen 2,5 de aire. */
const TOWER_ROOM = TOWER.tip + FRAME_GAP;
/** ¿Cabe entera una torre en ese punto, gire como gire la loseta? (a 16,5 o más de los cuatro bordes) */
const towerFits = ([x, y]: Point) => [x, y].every((value) => value >= TOWER_ROOM - 1e-6 && value <= 100 - TOWER_ROOM + 1e-6);

/** Una torre de muralla: dónde quedó, a qué fracción del largo de su tramo iba y cuánto se corrió por la curva para caber. */
export type Post = { at: Point; wanted: number; slid: number };

/**
 * Las dos torres de un tramo de muralla (R5 del brief): a un cuarto y a tres
 * cuartos de su largo.
 *
 *      ╲                                        ╱
 *       ╲___▲_________________________▲________╱
 *           █ 1/4 del largo           █ 3/4
 *
 * Si la torre no cabe en el marco (necesita 16,5 de los cuatro bordes, gire
 * como gire la loseta), se corre por la curva lo mínimo hasta que cabe, hacia
 * el lado más cercano donde cabe (con un empate, hacia el medio del tramo), y
 * `slid` dice cuánto. La bitácora del dibujo 0.4 («ubicación») anota cada una.
 * Si en todo el tramo no cabe, se queda donde iba: lo dirá la prueba del marco.
 */
export function postsAlong(path: string): [Post, Post] {
  const known = POSTS.get(path);
  if (known) return known;
  const found = placePosts(path);
  POSTS.set(path, found);
  return found;
}

// Medir una curva cuesta (4000 trozos): las torres de cada tramo se calculan una vez por trazo
const POSTS = new Map<string, [Post, Post]>();

function placePosts(path: string): [Post, Post] {
  const { points, lengths } = measured(path);
  const total = lengths[SAMPLES];
  // El t de la curva a un largo dado, interpolando entre los dos puntos medidos que lo rodean
  const tAt = (length: number) => {
    let k = 1;
    while (k < SAMPLES && lengths[k] < length) k++;
    return (k - 1 + (length - lengths[k - 1]) / (lengths[k] - lengths[k - 1] || 1)) / SAMPLES;
  };
  const post = (wanted: number): Post => {
    const goal = wanted * total;
    const home = tAt(goal);
    if (towerFits(along(path, home))) return { at: curvePoint(path, home), wanted, slid: 0 };
    // No cabe: el punto medido más cercano (por largo) donde sí, y entre él y el pedido, el borde exacto
    let best = -1;
    for (let k = 0; k <= SAMPLES; k++) {
      if (!towerFits(points[k])) continue;
      const nearer = best < 0 || Math.abs(lengths[k] - goal) < Math.abs(lengths[best] - goal) - 1e-9;
      const tie = best >= 0 && Math.abs(Math.abs(lengths[k] - goal) - Math.abs(lengths[best] - goal)) <= 1e-9 && Math.abs(lengths[k] - total / 2) < Math.abs(lengths[best] - total / 2);
      if (nearer || tie) best = k;
    }
    if (best < 0) return { at: curvePoint(path, home), wanted, slid: 0 };
    let [out, into] = [home, best / SAMPLES];
    for (let k = 0; k < 50; k++) {
      const middle = (out + into) / 2;
      if (towerFits(along(path, middle))) into = middle;
      else out = middle;
    }
    const length = lengthAt(path, into);
    return { at: curvePoint(path, into), wanted, slid: Math.round(Math.abs(length - goal) * 10) / 10 };
  };
  return [post(1 / 4), post(3 / 4)];
}

/** El largo de la curva desde su comienzo hasta `t`. */
function lengthAt(path: string, t: number): number {
  let length = 0;
  let [x, y] = along(path, 0);
  for (let k = 1; k <= SAMPLES; k++) {
    const [nx, ny] = along(path, (t * k) / SAMPLES);
    length += Math.hypot(nx - x, ny - y);
    [x, y] = [nx, ny];
  }
  return length;
}

type Cap = Extract<City, { kind: "cap" }>;

/**
 * Las dos torres de una ciudad de un lado, mirando al norte: la regla de todo
 * tramo (`postsAlong`). (Hasta 0.3 el comentario decía que iban "en los
 * quiebres de la muralla, como en la caja": la referencia era el arte oficial
 * del juego. Hasta la etapa «ubicación» del dibujo 0.4 iban lo más afuera que
 * cabían. Ahora van a un cuarto y a tres cuartos del largo de la muralla, y si
 * ahí el cono se acerca al marco, se corren lo mínimo hacia el medio.)
 */
export function capTowers(city: Cap): [left: Point, right: Point] {
  const [left, right] = postsAlong(capWall(city.depth));
  return [left.at, right.at];
}

/** Las torres de un tramo, ya ubicadas. */
const postsOn = (path: string): Point[] => postsAlong(path).map((post) => post.at);

/**
 * ¿Se tapan dos torres? Van derechas en cada giro, así que se miran sus cajas
 * en los cuatro: de pie (alero a cada lado, cono arriba, pie abajo) y de lado.
 * Hasta la etapa «ultima» la usaba la I para quedarse con una de las dos
 * torres del muro común; hoy la usa la prueba de las torres de la I.
 */
export const towersClash = ([ax, ay]: Point, [bx, by]: Point) => {
  const tall = TOWER.tip + TOWER.foot;
  const wide = TOWER.eave * 2;
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return (dx < wide && dy < tall) || (dy < wide && dx < tall);
};

/**
 * La torre del encuentro de la I: donde las dos murallas salen juntas de la
 * esquina (0, 0). Va sobre la diagonal, en el primer punto desde la esquina
 * donde la torre cabe en el marco: la misma regla de `towerFits`, que pide
 * TOWER_ROOM (el cono, TOWER.tip, más el aire, FRAME_GAP) a cada borde. Sobre
 * la diagonal las dos coordenadas son iguales, así que el primero es
 * (TOWER_ROOM, TOWER_ROOM).
 */
export const TWIN_MEET: Point = [round(TOWER_ROOM), round(TOWER_ROOM)];

/**
 * Las torres de la I. Cada muralla es la tapa de la E (la del oeste, espejada
 * por la diagonal), así que usa la regla de todo tramo: 1/4 y 3/4 de su
 * largo. Pero las dos torres del 1/4, corridas por el marco, quedan pegadas una
 * a la otra cerca de la esquina que comparten. Quien dirige escribió una lista
 * antes de probar, y se queda la primera con que pasan las pruebas duras
 * (torres dentro del marco, que no chocan, la ficha cabe, nada se tapa):
 *
 *   (a) una sola torre en el encuentro, sobre la diagonal (TWIN_MEET), en
 *       lugar de las dos del 1/4; cada muralla conserva la del 3/4. Tres torres
 *   (b) sin torre en el encuentro: cada muralla solo con la del 3/4. Dos
 *   (c) cada muralla con sus dos torres, sin torre en el encuentro. Cuatro
 *
 * Quedó (a) (bitácora, «ultima: la I y la plaza»). La torre del encuentro no
 * va sobre ninguna de las dos curvas: queda en la cuña de pasto entre ellas,
 * a la misma distancia de las dos.
 *
 *      (0,0) ─────────────────────────────── (100,0)
 *        │╲  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒╱
 *        │▒╲   ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾█‾‾‾      █ la del 3/4 del norte
 *        │▒ █  ← la del encuentro, (16,5; 16,5)
 *        │▒ │
 *        │▒ █  la del 3/4 del oeste
 *      (0,100)
 */
function twinTowers(side: "N" | "W"): Point[] {
  const [, last] = postsOn(TWIN_WALL[side]);
  return side === "N" ? [TWIN_MEET, last] : [last];
}

/** La muralla de una ciudad. */
export function wallOf(city: City): Wall[] {
  switch (city.kind) {
    case "cap": {
      const turn = SIDE_TURN[city.side];
      return [{ path: turnPath(capWall(city.depth), turn), towers: capTowers(city).map((point) => turnPoint(point, turn)) }];
    }
    case "twin":
      // La torre del encuentro va con la ciudad del norte
      return [{ path: TWIN_WALL[city.side], towers: twinTowers(city.side) }];
    case "corner": {
      const path = CORNER_WALL[city.sides];
      return [{ path, towers: postsOn(path) }];
    }
    case "band":
      return [NORTH_WALL, BAND_SOUTH_WALL].map((path) => ({ path, towers: postsOn(path) }));
    case "three":
      return [{ path: SOUTH_WALL, towers: postsOn(SOUTH_WALL) }];
    case "full":
      return [];
  }
}

/** ¿Tiene la loseta una puerta? La S y la T: el camino entra a la ciudad de tres lados. */
export const hasGate = (tile: BaseTile): boolean => Boolean(tile.roads && tile.cities?.some((city) => city.kind === "three"));

/**
 * Las murallas de la loseta sin girar. En la muralla de la puerta, las dos
 * torres del tramo son las de la puerta (gateTowersOf), que la flanquean: no
 * lleva otras.
 */
export function wallsOf(tile: BaseTile): Wall[] {
  const walls = (tile.cities ?? []).flatMap(wallOf);
  return hasGate(tile) ? walls.map((wall) => ({ ...wall, towers: [] })) : walls;
}

/** Las torres de la muralla en la loseta girada: cambian de lugar con ella y se dibujan derechas. */
export const towersOf = (tile: BaseTile, turn: Turn): Point[] => wallsOf(tile).flatMap((wall) => wall.towers.map((point) => turnPoint(point, turn)));

// ── La puerta ──
// El bloque con su arco es parte de la muralla: está donde el camino la cruza
// y el arco mira siempre al camino. Sus dos torres van derechas, como todas,
// así que en cada giro quedan en otro sitio de la muralla:
//
//     giro 0               giro 90                 giro 180           giro 270
//                            ▲                     ║                    ▲
//     ▲     ▲                █                   ▲ ║ ▲                  █
//     █ ▟▀▙ █         ══════▐█▌                  █▟▀▙█                 ▐█▌══════
//       ║                    ▲                                          ▲
//       ║                    █                                          █

/** La puerta de la loseta girada: dónde está, o null si la loseta no tiene. */
export const gateOf = (tile: BaseTile, turn: Turn): Point | null => (hasGate(tile) ? turnPoint(GATE_AT, turn) : null);

type Box = readonly [left: number, top: number, right: number, bottom: number];
const corners = ([left, top, right, bottom]: Box): Point[] => [[left, top], [right, top], [right, bottom], [left, bottom]];

/** ¿Se tapan dos figuras convexas? Con ancho de verdad: dos que solo se tocan por el borde no se tapan. */
function convexOverlap(a: readonly Point[], b: readonly Point[]): boolean {
  for (const shape of [a, b])
    for (let k = 0; k < shape.length; k++) {
      const [x1, y1] = shape[k];
      const [x2, y2] = shape[(k + 1) % shape.length];
      const [nx, ny] = [y1 - y2, x2 - x1];
      const span = (list: readonly Point[]) => list.map(([x, y]) => x * nx + y * ny);
      const [pa, pb] = [span(a), span(b)];
      if (Math.max(...pa) <= Math.min(...pb) + 1e-9 || Math.max(...pb) <= Math.min(...pa) + 1e-9) return false;
    }
  return true;
}

/** La figura de una torre de muralla derecha en (x, y): su cuerpo y su cono. */
const towerShapes = ([x, y]: Point): Point[][] => [
  corners([x - TOWER.body, y - TOWER.top, x + TOWER.body, y + TOWER.foot]),
  [[x - TOWER.eave, y - TOWER.eaveAt], [x, y - TOWER.tip], [x + TOWER.eave, y - TOWER.eaveAt]],
];

/**
 * Las dos torres de la puerta en la loseta girada: sobre la muralla, una a
 * cada lado de la puerta. Desde la puerta se avanza por la curva hacia cada
 * lado, de a 0,05 de largo, hasta el primer punto donde la torre (cuerpo y
 * cono) no tapa el bloque de la puerta ni la franja del camino que llega a
 * ella (5,1 a cada lado de su eje). Hasta la etapa «ubicación» del dibujo 0.4
 * esto era una tabla por giro (GATE_TOWERS), con la de giro 0 metida 2,75
 * hacia la ciudad, fuera de la curva.
 *
 *        giro 0                         giro 90
 *     ▲         ▲                          ▲   ← sube hasta que su pie deja libre el bloque
 *     █ ┌┐┌┐┌┐  █   ← cada una avanza       █
 *   ═══╗│ ╭╮ │╔═══   por la muralla hasta  ═▐█▌  ← el bloque
 *      ╚╧═╝╚═╧╝      que no tapa el bloque     ▲   ← baja hasta que la punta de su cono
 *          ║                                   █     deja libre el bloque
 */
export function gateTowersOf(tile: BaseTile, anyTurn: Turn): Point[] {
  const turn = toTurn(anyTurn);
  if (!hasGate(tile)) return [];
  // Las de la S y las de la T son las mismas: dependen solo de la muralla de tres lados y del giro
  const known = GATE_POSTS.get(turn);
  if (known) return [...known];
  const found = placeGatePosts(turn);
  GATE_POSTS.set(turn, found);
  return [...found];
}

const GATE_POSTS = new Map<Turn, Point[]>();

function placeGatePosts(turn: Turn): Point[] {
  const [gx, gy] = turnPoint(GATE_AT, turn);
  const block = corners([gx - GATEHOUSE.block, gy - GATEHOUSE.top, gx + GATEHOUSE.block, gy + GATEHOUSE.foot]);
  // El camino llega a la puerta desde el centro del lado de abajo de la loseta sin girar
  const [ex, ey] = turnPoint([GATE_AT[0], 100], turn);
  const half = ROAD.edge / 2;
  const road = corners([Math.min(gx, ex) - (gx === ex ? half : 0), Math.min(gy, ey) - (gy === ey ? half : 0), Math.max(gx, ex) + (gx === ex ? half : 0), Math.max(gy, ey) + (gy === ey ? half : 0)]);
  const { points } = measured(turnPath(SOUTH_WALL, turn));
  let home = 0;
  points.forEach(([x, y], k) => Math.hypot(x - gx, y - gy) < Math.hypot(points[home][0] - gx, points[home][1] - gy) && (home = k));
  const clear = (point: Point) => towerShapes(point).every((shape) => !convexOverlap(shape, block) && !convexOverlap(shape, road));
  const walk = (step: 1 | -1): Point => {
    for (let k = home; k >= 0 && k <= SAMPLES; k += step) {
      const point: Point = [round(points[k][0]), round(points[k][1])];
      if (clear(point)) return point;
    }
    throw new Error(`la torre de la puerta a ${turn}° no tiene dónde ir`);
  };
  // De atrás hacia adelante (la de más arriba primero), y a igual altura, de izquierda a derecha
  return [walk(-1), walk(1)].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

// ── Lo que va dentro de la ciudad: el escudo y la torre del homenaje ──
//
// Los dos se ubican por regla (R5 del brief), en este orden: primero las
// torres de la muralla y de la puerta (arriba), después el escudo, que las
// esquiva, y al final la torre del homenaje, que esquiva todo lo anterior.
// Los dos van derechos en los cuatro giros, así que cada candidato se prueba
// en los cuatro: con la loseta girada, lo que estaba al lado de la muralla
// puede quedar encima de ella.

/** Una caja derecha que no debe tapar nada construido, en la loseta girada. */
type Room = { tile: BaseTile; turn: Turn; box: Box; shield?: Box | null };

/** La distancia de una caja a un tramo recto: 0 si se cruzan. */
function boxToSegment([left, top, right, bottom]: Box, [ax, ay]: Point, [bx, by]: Point): number {
  const inBox = ([x, y]: Point) => x >= left && x <= right && y >= top && y <= bottom;
  if (inBox([ax, ay]) || inBox([bx, by])) return 0;
  const toPoint = ([x, y]: Point) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
  const toSegment = ([px, py]: Point) => {
    const [dx, dy] = [bx - ax, by - ay];
    const span = dx * dx + dy * dy;
    const t = span === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span));
    return Math.hypot(px - ax - dx * t, py - ay - dy * t);
  };
  const box = corners([left, top, right, bottom]);
  // Si el tramo atraviesa la caja sin dejar un extremo adentro, corta una de sus diagonales
  const crosses = [[box[0], box[2]], [box[1], box[3]]].some(([[cx, cy], [ex, ey]]) => {
    const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
    return side(ax, ay, bx, by, cx, cy) !== side(ax, ay, bx, by, ex, ey) && side(cx, cy, ex, ey, ax, ay) !== side(cx, cy, ex, ey, bx, by);
  });
  if (crosses) return 0;
  return Math.min(toPoint([ax, ay]), toPoint([bx, by]), ...box.map(toSegment));
}

/**
 * ¿Cabe esa caja sin tapar lo construido de la loseta girada? Tiene que
 * quedar entera dentro de una ciudad y no tocar la muralla (sus tres franjas:
 * almenas, adarve y cara), ninguna torre, la puerta ni, si se da, el escudo.
 *
 *        ▲          ▲
 *     ╲__█__________█__╱   la muralla y sus torres: la caja no las toca
 *          ┌──────┐
 *          │ caja │        dentro de la ciudad, entera
 *          └──────┘
 */
function roomFor({ tile, turn, box, shield }: Room): boolean {
  const { cities, bands, solids } = obstaclesOf(tile, turn);
  const [left, top, right, bottom] = box;
  const probes: Pt[] = [...corners(box).map(([x, y]): Pt => [x, y]), [(left + right) / 2, (top + bottom) / 2]];
  if (!cities.some((city) => probes.every((probe) => inside(probe, city)))) return false;
  for (const { line, half } of bands) for (let k = 1; k < line.length; k++) if (boxToSegment(box, line[k - 1], line[k]) < half) return false;
  const shape = corners(box);
  if (solids.some((solid) => convexOverlap(solid, shape))) return false;
  if (shield && convexOverlap(corners(shield), shape)) return false;
  return true;
}

type Obstacles = { cities: Pt[][]; bands: { line: Point[]; half: number }[]; solids: Point[][] };
const OBSTACLES = new WeakMap<BaseTile, Map<Turn, Obstacles>>();

/**
 * Lo que una caja no debe tapar en la loseta girada, armado una vez por loseta
 * y giro: el contorno de cada ciudad, las tres franjas de cada muralla (cada
 * una como su línea corrida y su medio ancho) y las figuras de las torres y de
 * la puerta.
 */
function obstaclesOf(tile: BaseTile, turn: Turn): Obstacles {
  let byTurn = OBSTACLES.get(tile);
  if (!byTurn) {
    byTurn = new Map();
    OBSTACLES.set(tile, byTurn);
  }
  const known = byTurn.get(turn);
  if (known) return known;
  const cities = (tile.cities ?? []).map((city) => flatten(turnPath(CITY_PATH(city), turn)));
  const bands: Obstacles["bands"] = [];
  for (const wall of wallsOf(tile)) {
    const line = flatten(turnPath(wall.path, turn));
    for (const [shift, width] of [[0, WALL.walk], [WALL.crest, WALL.crestWidth], [WALL.face, WALL.faceWidth]] as const) bands.push({ line: line.map(([x, y]): Point => [x, y + shift]), half: width / 2 });
  }
  const solids = [...towersOf(tile, turn), ...gateTowersOf(tile, turn)].flatMap(towerShapes);
  const gate = gateOf(tile, turn);
  if (gate) solids.push(corners([gate[0] - GATEHOUSE.block, gate[1] - GATEHOUSE.top, gate[0] + GATEHOUSE.block, gate[1] + GATEHOUSE.foot]));
  const found = { cities, bands, solids };
  byTurn.set(turn, found);
  return found;
}

/** ¿Queda la caja a FRAME_GAP o más del marco? */
const offFrame = ([left, top, right, bottom]: Box) => Math.min(left, top, 100 - right, 100 - bottom) >= FRAME_GAP - 1e-9;

/** La caja del escudo con su tinta, con el punto en (x, y). */
const shieldBox = ([x, y]: Point): Box => [x - SHIELD.half - SHIELD.edge, y - SHIELD.top - SHIELD.edge, x + SHIELD.half + SHIELD.edge, y + SHIELD.foot + SHIELD.edge];

/** El centro de cada celda de la grilla 5×5 de la loseta sin girar, en orden de lectura, con su etiqueta (C1, F2…). */
const cellsOf = (tile: BaseTile): { at: Point; label: string }[] => layoutOf(tile.id, 0).flatMap((row, r) => row.map((label, c) => ({ at: [10 + 20 * c, 10 + 20 * r] as Point, label })));

const SHIELDS = new WeakMap<BaseTile, Point | null>();

/**
 * Dónde va el escudo, en la loseta sin girar (R5 del brief): en el centro de
 * la primera celda de ciudad de la grilla 5×5, en orden de lectura (fila por
 * fila, de oeste a este, la loseta a 0°), donde en los cuatro giros su caja
 * (con su tinta) queda a FRAME_GAP o más del marco, dentro de la ciudad, y no
 * tapa una torre, la muralla ni la puerta. Hasta la etapa «ubicación» del
 * dibujo 0.4 iba escrito a mano en tiles.ts (`shield: {x, y}`).
 *
 *       ┌──┬──┬──┬──┬──┐
 *       │ 1│ 2│ 3│ 4│ 5│   se prueban las celdas C en este orden; las de la
 *       ├──┼──┼──┼──┼──┤   orilla nunca sirven: el escudo, con su tinta, mide
 *       │ 6│ ◆│  │  │  │   19,8 de ancho y 23 de alto, y a 10 del borde se
 *       └──┴──┴──┴──┴──┘   sale del marco en algún giro
 *
 * Si ninguna celda sirve, la loseta se dibuja sin escudo (null): dibujar no
 * debe reventar por una loseta copiada que pide escudo donde no cabe, como
 * `{ ...tileById("D"), shield: true }`. Que las del catálogo que lo piden sí
 * lo tengan lo cuida fixtures.test.ts.
 */
export function shieldAt(tile: BaseTile): Point | null {
  if (!tile.shield) return null;
  const known = SHIELDS.get(tile);
  if (known !== undefined) return known;
  const fits = (at: Point) => TURNS.every((turn) => offFrame(shieldBox(turnPoint(at, turn))) && roomFor({ tile, turn, box: shieldBox(turnPoint(at, turn)) }));
  const at = cellsOf(tile).find(({ at, label }) => label[0] === "C" && fits(at))?.at ?? null;
  SHIELDS.set(tile, at);
  return at;
}

/** El escudo de la loseta girada, o null si no lleva. */
export const shieldOf = (tile: BaseTile, turn: Turn): Point | null => {
  const at = shieldAt(tile);
  return at && turnPoint(at, turn);
};

/**
 * La torre del homenaje va en las ciudades de 12 celdas C o más. La razón,
 * en celdas de 20 × 20: su caja con la tinta (16 × 33,2) ocupa 2; el
 * caballero más grande (26,9 × 34), 4; y la aldea, que pone una casa por cada
 * 1200 u² y nunca una sola, necesita 2400 u² para sus dos casas: 6. Lo dice
 * la bitácora del dibujo 0.4 («ubicación»), que lo escribió antes de medir.
 *
 * Ojo: el umbral es solo una condición necesaria. Cuenta celdas, no mira la
 * forma, así que no dice si la caja cabe. Lo pasan once ciudades (C, F, G, M,
 * N, O, P, Q, R, S, T) y solo tres (C, N, P) tienen un punto donde la caja
 * cabe en los cuatro giros: a las otras ocho las deja sin homenaje la búsqueda
 * del punto (keepsAt), no el umbral.
 */
export const KEEP_CELLS = 12;

/** La caja de la torre del homenaje con su tinta (medio trazo por lado), con el punto en (x, y). */
const keepBox = ([x, y]: Point): Box => {
  const ink = INK.building / 2;
  return [x - KEEP.eave - ink, y - KEEP.tip - ink, x + KEEP.eave + ink, y + KEEP.foot + KEEP.sag + ink];
};
/** Lo mismo sin la tinta: así la mide la prueba del marco, igual que a las torres. */
const keepBare = ([x, y]: Point): Box => [x - KEEP.eave, y - KEEP.tip, x + KEEP.eave, y + KEEP.foot + KEEP.sag];

const KEEP_SPOTS = new WeakMap<BaseTile, Point[]>();

/**
 * Las torres del homenaje de la loseta sin girar, una por ciudad grande (R5
 * del brief). Hasta la etapa «ubicación» del dibujo 0.4 era una tabla por
 * letra (KEEPS: la C y la P, puestas por 0.2 cerca de donde las tiene la caja).
 *
 *   1. la ciudad tiene KEEP_CELLS (12) celdas C o más en la grilla (las de su
 *      etiqueta: C1, C2…)
 *   2. de los puntos de la retícula de 5 dentro de la ciudad, se ordenan por su
 *      distancia a lo más cercano entre la muralla (su trazo), las torres, la
 *      puerta y el escudo (sus puntos), de la más lejana a la más cercana; a
 *      igual distancia, en orden de lectura
 *   3. se toma el primero donde, en los cuatro giros, su caja cabe a FRAME_GAP
 *      del marco, dentro de la ciudad, sin tapar la muralla, una torre, la
 *      puerta ni el escudo. Si ninguno cabe, la ciudad no lleva
 *
 *      ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
 *      ▒▒▒▒▒▒  ▲  ▒▒▒▒▒▒▒▒▒▒▒▒▒    ▲ el punto más lejano de todo lo que hay
 *      ▒▒◆▒▒▒▒ █ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒      que esquivar, donde su caja cabe
 *      ▒▒▒▒╲_____▲________▲__╱▒
 *
 * Es geometría sola: no mira dónde quedaron las anclas, así que sale igual en
 * una sola pasada del horneado.
 */
export function keepsAt(tile: BaseTile): Point[] {
  const known = KEEP_SPOTS.get(tile);
  if (known) return known;
  const cells = cellsOf(tile);
  const shield = shieldAt(tile);
  const walls = wallsOf(tile).map((wall) => flatten(wall.path));
  const avoid: Point[] = [...towersOf(tile, 0), ...gateTowersOf(tile, 0), ...(gateOf(tile, 0) ? [gateOf(tile, 0)!] : []), ...(shield ? [shield] : [])];
  const clearance = (at: Point) => {
    let near = Infinity;
    for (const line of walls) for (let k = 1; k < line.length; k++) near = Math.min(near, boxToSegment([at[0], at[1], at[0], at[1]], line[k - 1], line[k]));
    for (const [x, y] of avoid) near = Math.min(near, Math.hypot(at[0] - x, at[1] - y));
    return near;
  };
  const spots: Point[] = [];
  for (const city of tile.cities ?? []) {
    const outline = flatten(CITY_PATH(city));
    // Su etiqueta: la más votada entre las celdas C cuyo centro cae dentro de ella
    const votes = new Map<string, number>();
    for (const { at, label } of cells) if (label[0] === "C" && inside([at[0], at[1]], outline)) votes.set(label, (votes.get(label) ?? 0) + 1);
    const label = [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
    if (!label || cells.filter((cell) => cell.label === label).length < KEEP_CELLS) continue;
    const grid: Point[] = [];
    for (let y = 5; y < 100; y += 5) for (let x = 5; x < 100; x += 5) if (inside([x, y], outline)) grid.push([x, y]);
    const ranked = grid.map((at) => ({ at, far: clearance(at) })).sort((a, b) => b.far - a.far || a.at[1] - b.at[1] || a.at[0] - b.at[0]);
    const fits = (at: Point) =>
      TURNS.every((turn) => {
        const there = turnPoint(at, turn);
        const mark = shieldOf(tile, turn);
        return offFrame(keepBare(there)) && roomFor({ tile, turn, box: keepBox(there), shield: mark && shieldBox(mark) });
      });
    const spot = ranked.find(({ at }) => fits(at));
    if (spot) spots.push(spot.at);
  }
  KEEP_SPOTS.set(tile, spots);
  return spots;
}

/** La torre del homenaje de la loseta girada, o null si no lleva (ninguna loseta del catálogo lleva dos). */
export const keepOf = (tile: BaseTile, turn: Turn): Point | null => {
  const [first] = keepsAt(tile);
  return first ? turnPoint(first, turn) : null;
};

/**
 * La iglesia del monasterio. No gira ni cambia de lugar: la puerta va sobre el
 * eje del camino de la A (x = 50). La caja del edificio iba centrada en y = 50;
 * la regla de salidas la subió 2 pasos V y acortó un paso V lo que asoma el
 * campanario (layers.ts). Todo sale de sus trazos (CHURCH_ART, layers.ts), y
 * una prueba de tile-art.test.ts exige que calce con ellos:
 *
 *   at     donde se para el monje: el umbral de la puerta, al centro del frente
 *          (x = 42,5 + 15 / 2 = 50) y al pie (y = 72,4)
 *   box    lo que ocupa el edificio entero: [izquierda, arriba, derecha, abajo].
 *          La piedra, la pared y los techos más medio trazo de tinta (0,5) por
 *          lado, y arriba la punta de la cruz (17,8)
 *   parts  la misma iglesia en dos cajas, para drawnAt (drawn.ts): el
 *          campanario con su techo y su cruz, y la nave con el frente y el
 *          hastial. La iglesia es alta y en L, y la caja entera deja vacío el
 *          cuarto de arriba a la derecha, por donde pasa el camino de la A a
 *          180° y se paran fichas. Juntas dan box.
 *
 *          ┌──┐ ← campanario: [21,4; 17,8; 37,4; 61,7] (el cuerpo baja escondido
 *          │  │    hasta el alero de la nave)
 *          │  │       ·  (aquí no hay iglesia: pasto o camino)
 *          ├──┼──────────┐ ← nave, frente y hastial: [21,4; 46,7; 58; 72,9]
 *          └──┴──────────┘
 *
 * Hasta la etapa «a pedido del dueño» del dibujo 0.4 la puerta quedaba 15 a la
 * derecha del camino, en (65; 64,7); el dueño del dibujo pidió que el camino
 * llegue a la puerta (docs/bitacora-0.4.md).
 */
export const CHURCH = {
  at: [50, 72.4],
  box: [21.4, 17.8, 58, 72.9],
  parts: [
    [21.4, 17.8, 37.4, 61.7],
    [21.4, 46.7, 58, 72.9],
  ],
} as const;

// ── El caserío del cruce ──
// Donde terminan los caminos (L, W, X) va un caserío: una casa en cada hueco
// entre dos caminos vecinos y, al medio, una plaza cuadrada que es camino
// ensanchado. Va en el punto donde se juntan (`hub`), que gira con la loseta;
// las casas se dibujan siempre derechas. Hasta la etapa «ubicación» del dibujo
// 0.4 eran tablas (VILLAGE, cuatro casas medidas desde el cruce, y FIFTH_HOUSE
// con OPEN_SIDE, la quinta casa de la W en cada giro); desde ahí salen de una
// regla (R5 del brief), con las medidas del módulo.
//
// La regla cambió cinco veces. En «a pedido del dueño» la plaza (redonda) creció
// de 4H a 8H de radio y las casas pasaron a tocarla. En «ajustes de la
// comparación» quien dirige, mirando el dibujo al lado de las losetas del juego
// original, vio que el disco grande con un punto al centro se leía como
// rotonda; mandó la plaza más chica que tape el cruce (quedó de 6H) y sacar el
// pozo. Quien implementó esa etapa no vio las imágenes, y ningún número de esa
// etapa sale de ellas. Ojo, eso vale para la plaza: desde la junta con
// «caminos del 0.3», el sitio de cada casa (que no puede pisar el camino) y el
// cruce de la L, (50, 55), dependen de los trazos de 0.2, que 0.2 ajustó
// midiendo el arte del juego original. En la etapa «ultima», el panel de revisión de la lámina (tres
// revisores que miraron solo nuestro dibujo) leyó todavía la plaza redonda,
// pintada del color del suelo de la ciudad y con casas tocando su borde, como
// rotonda o como ciudad chica, y de noche del mismo color que la ciudad. Quien
// dirige escribió la regla de hoy antes de implementarla, mirando a ojo una
// maqueta hecha a mano sobre nuestro propio dibujo (docs/bitacora-0.4.md,
// «ultima: la I y la plaza»):
//
//              ⌂             la W (caminos al este, al sur y al oeste)
//                            ← HAMLET_GAP de aire entre cada casa y la plaza
//          ╭───────╮
//      ════│       │════    la plaza: un cuadrado de lados paralelos a la
//          │  ·    │        loseta, esquinas redondeadas con radio H, relleno
//          ╰───────╯        de camino y borde de borde de camino. Su borde
//         ⌂    ║    ⌂       cruza cada camino y lo corta: cada camino termina
//              ║            en su lado de la plaza
//
//   forma      cuadrada: lo que se leía como rotonda era el círculo; una plaza
//              cuadrada es una plaza de pueblo. Es igual en los cuatro giros
//   color      la del camino (--tg-road, borde --tg-road-edge): es camino
//              ensanchado, no ciudad. No agrega tonos; de noche sale sola
//   tamaño     el medio lado es el MENOR múltiplo de H con que el borde
//              visible de la plaza (medio lado + medio borde) sobresale del
//              borde visible del camino (ROAD.edge / 2) 1,5 px o más a 56 px
//              (0,56 px por unidad: 1,5 px = 2,68). Es el límite de
//              legibilidad que quien dirige aceptó para la casa del caserío en
//              «a pedido del dueño». 3H no alcanza (5,625 + 0,7 − 5,1 = 1,2) y
//              4H sí (7,5 + 0,7 − 5,1 = 3,1): sale 4H = 7,5. Ojo: ROAD.edge
//              (10,2) no tiene regla propia, es heredado de 0.2 (brief §11,
//              punto 13), y el resultado depende de él: con el borde de 0.1
//              (13, mitad 6,5) 4H daría 1,7 y saldría 5H. Por eso también
//              el sitio de cada casa (hamletSpot) sale de ese número
//   casas      una por camino, en el hueco entre él y el siguiente, sin casa
//              en un hueco que da a una ciudad (hamletOf, más abajo). No tocan
//              la plaza: cada una va en el punto libre más cercano al cruce de
//              su hueco, en una malla de pasos H. Libre: su caja deja
//              HAMLET_GAP hasta el borde de afuera de la plaza y no pisa
//              ningún camino con su borde (hamletSpot)
//   escala     3/4, fija (HAMLET_SCALE). Hasta «casas del cruce» salía de una
//              lista (la mayor de 1, 7/8, 3/4 que pasara las pruebas duras)
//
//   El orden de «ultima» (primero la plaza, después la escala y, para cada
//   escala, la distancia de cada casa) valió hasta «casas del cruce»: desde
//   ahí la escala es fija y solo se busca el sitio.
//
// Los dos últimos cambios. Al juntar «ultima» con «caminos del 0.3», quien
// dirige agregó que la casa no pise ningún camino (se alejaba por su
// bisectriz hasta soltarlo) y la escala quedó en 7/8 (bitácora, «junta de las
// dos últimas etapas»). Después, en «casas del cruce», a pedido del dueño, la
// escala quedó fija en 3/4 y la casa va en el punto libre más cercano al
// cruce de todo su hueco. Quien dirige la eligió a ojo, entre cuatro
// candidatos, por parecerse a nuestro dibujo 0.3: es parecido buscado contra
// el dibujo anterior, y así lo dicen el brief (§11, punto 18) y PROVENANCE.md.
/** Donde se juntan los caminos si la loseta no dice otra cosa: el centro. */
export const HUB: Point = [50, 50];
/** Lo que mide 1,5 px cuando la loseta se dibuja a 56 px (0,56 px por unidad): el límite de legibilidad del caserío. */
const READ_AT_56 = 1.5 / 0.56;
/** Cuántos pasos H mide el medio lado de la plaza: el primero cuyo borde sobresale del camino READ_AT_56 o más. */
const PLAZA_STEPS = (() => {
  let k = 1;
  while (across(k) + STEP.y / 2 - ROAD.edge / 2 < READ_AT_56 - 1e-9) k++;
  return k;
})();
/**
 * La plaza: medio lado del cuadrado (hasta el medio de su borde), el radio de
 * sus esquinas y el grueso de su borde, en pasos del módulo.
 *
 *        ├── half ──┤
 *      ╭────────────╮ ┬
 *      │            │ │ half
 *      │      ·     │ ┴        corner: H; edge: V (centrado en el contorno)
 *      ╰────────────╯
 */
export const PLAZA = { half: across(PLAZA_STEPS), corner: STEP.x, edge: STEP.y } as const;
/** Hasta dónde llega lo pintado de la plaza, con su borde: el cuadrado de adentro (sin las esquinas) y el radio que lo redondea. */
const PLAZA_CORE = PLAZA.half - PLAZA.corner;
const PLAZA_ROUND = PLAZA.corner + PLAZA.edge / 2;

/**
 * Cuánto le falta a un punto para tocar lo pintado de la plaza con centro en
 * `at` (borde incluido). Cero o menos: está adentro. La plaza es el cuadrado de
 * adentro (PLAZA_CORE) engordado PLAZA_ROUND para todos lados, y así las
 * esquinas salen redondas solas:
 *
 *      ╭──────╮      un punto de afuera mide su distancia al cuadrado de
 *      │ ┌──┐ │      adentro, menos PLAZA_ROUND
 *      │ └──┘ │
 *      ╰──────╯
 *
 * Lo usan todos los que preguntan por la plaza: drawn.ts (qué hay en un punto),
 * tools/survey.ts (la grilla que mide) y el paisaje de aquí abajo.
 */
export function plazaGap([x, y]: Point, [cx, cy]: Point): number {
  return Math.hypot(Math.max(Math.abs(x - cx) - PLAZA_CORE, 0), Math.max(Math.abs(y - cy) - PLAZA_CORE, 0)) - PLAZA_ROUND;
}

/** Lo mismo para una caja [izquierda, arriba, derecha, abajo]: cuánto aire queda entre ella y lo pintado de la plaza. */
export function plazaBoxGap([left, top, right, bottom]: readonly [number, number, number, number], [cx, cy]: Point): number {
  const dx = Math.max(left - (cx + PLAZA_CORE), cx - PLAZA_CORE - right, 0);
  const dy = Math.max(top - (cy + PLAZA_CORE), cy - PLAZA_CORE - bottom, 0);
  return Math.hypot(dx, dy) - PLAZA_ROUND;
}

/** El aire que toda casa deja a lo que no es su suelo: el mismo de survey.ts (HOUSE_GAP), que una prueba compara. */
export const HAMLET_GAP = 0.8;
/**
 * El tamaño de las casas del caserío: 3/4. Lo fijó quien dirige al cerrar el
 * dibujo 0.4 (2026-12-29, bitácora, «casas del cruce»), cuando el dueño del
 * proyecto vio la lámina y pidió ajustar las casas del cruce: a 7/8 quedaban
 * más grandes y más lejos de la plaza que en el dibujo 0.3. Es el tamaño que
 * tuvo 0.4 hasta la etapa «ultima», y queda a 0,01 de la quinta casa de la W
 * en 0.2 (0,74) y a 0,05 y 0,09 de las de esquina (0,70 y 0,66): está dicho
 * en PROVENANCE.md.
 *
 * Ya no sale de una lista. Antes era «la mayor de 1, 7/8, 3/4 que pasa las
 * pruebas duras»: dio 3/4 con la plaza redonda, 1 con la plaza cuadrada y los
 * ramales derechos adentro, y 7/8 con los brazos de 0.3 (a 1, una casa de la L
 * quedaba bajo la ficha del ladrón). Esa regla hacía las casas tan grandes
 * como cupieran, y eso fue justo lo que el dueño pidió corregir.
 */
export const HAMLET_SCALE = 3 / 4;

/** La caja de una casa del caserío con centro en (x, y), sin la tinta (la misma que mide survey.ts). */
const hamletBox = (x: number, y: number, scale: number) => [x - HOUSE_HALF[0] * scale, y - HOUSE_HALF[1] * scale, x + HOUSE_HALF[0] * scale, y + HOUSE_HALF[1] * scale] as const;

/**
 * De una caja a una línea quebrada: 0 si la línea la cruza. La línea llega ya
 * aplanada en trocitos cortos (flatten), así que basta con muestrear cada uno.
 */
function boxToLine([left, top, right, bottom]: readonly [number, number, number, number], line: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    for (let k = 0; k <= 8; k++) {
      const [x, y] = [ax + ((bx - ax) * k) / 8, ay + ((by - ay) * k) / 8];
      best = Math.min(best, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)));
    }
  }
  return best;
}

/** Hasta dónde se busca sitio para una casa del caserío, en pasos H hacia cada lado del cruce: más allá la casa ya está fuera de la loseta. */
const HAMLET_FARTHEST = 30;

/**
 * Dónde va la casa del hueco que se abre entre el camino que sale hacia `from`
 * grados y el que sale hacia `to` (0 = este, 90 = sur; `to` > `from`): en el
 * punto libre MÁS CERCANO AL CRUCE dentro de ese hueco, buscado en una malla
 * de pasos H que parte del cruce.
 *
 *   libre     la caja de la casa (ya redondeada al décimo, como se dibuja)
 *             deja HAMLET_GAP o más hasta lo pintado de la plaza, y con su
 *             tinta no pisa ningún camino con su borde: queda a ROAD.edge / 2
 *             o más de cada eje (la misma cuenta de la prueba dura)
 *   su hueco  el centro de la casa mira hacia un ángulo estrictamente entre
 *             los dos caminos
 *   empate    entre dos puntos a la misma distancia, el que mira más cerca
 *             de la bisectriz del hueco; si siguen iguales, el primero en el
 *             orden de la malla (columnas de oeste a este, y en cada una de
 *             norte a sur). Ese último desempate no es simétrico entre giros:
 *             si decidiera algo, la casa de un giro y la de su espejo podrían
 *             salir de lados distintos. Hoy no decide nada, porque en la L, la
 *             W y la X no hay dos puntos libres a la misma distancia del cruce
 *             en un mismo hueco, y la prueba dura del caserío
 *             (tile-art.test.ts) falla si aparece uno
 *
 * Ojo, un margen chico: en la W a 0° y 180° y en la X a 0° y 180°, el punto
 * un paso más cerca que la casa, (65; 59,4) o (35; 40,6), se rechaza porque
 * pisa el borde del camino por 0,006 (0,003 px a 56 px). Un retoque mínimo de
 * los trazos o del muestreo puede mover esas casas. La prueba dura los nombra
 * uno por uno, para que ese cambio se vea.
 *
 *                    ║ camino
 *          · · · · · ║ · · · · ·      ·  la malla, de a un paso H
 *          · · · · ╭─╨─╮ · · · ·
 *      ════════════│   │════════ camino
 *          · · · · ╰─╥─╯ ⌂ · · ·      ⌂  el primer punto libre de su hueco,
 *          · · · · · ║ · · · · ·         contando desde el cruce
 *
 * La escribió quien dirige el 2026-12-29, después de que el dueño pidiera
 * ajustar las casas del cruce, con una maqueta de cuatro candidatos a la vista
 * (bitácora, «casas del cruce»): es la que deja las casas más juntas a la
 * plaza. La regla anterior subía la casa por la bisectriz de su hueco hasta
 * soltar la plaza y el camino (hamletReach). Con los brazos de 0.3, que
 * ondulan, la bisectriz pasa a veces justo por donde el camino se mete en el
 * hueco, y la casa terminaba lejos del cruce (hasta 14H en la L). Buscar en
 * todo el hueco la deja al lado de la plaza.
 */
export function hamletSpot(from: number, to: number, at: Point, roads: readonly (readonly Pt[])[], scale: number = HAMLET_SCALE): Point {
  const ink = INK.building / 2;
  const middle = (from + to) / 2;
  let best: { point: Point; reach: number; off: number } | null = null;
  for (let i = -HAMLET_FARTHEST; i <= HAMLET_FARTHEST; i++) {
    for (let j = -HAMLET_FARTHEST; j <= HAMLET_FARTHEST; j++) {
      if (i === 0 && j === 0) continue;
      const [dx, dy] = [across(i), across(j)];
      // Hacia dónde mira el punto, llevado al tramo [from, from + 360)
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      while (angle < from) angle += 360;
      while (angle >= from + 360) angle -= 360;
      // Estrictamente dentro del hueco. La cota de abajo sobra hoy: un punto
      // sobre el rayo del camino `from` pisa ese camino y nunca queda libre, así
      // que sin ella el resultado es el mismo, y ninguna prueba la vigila. Se
      // deja para que el hueco se lea entero, de un camino al otro
      if (angle <= from + 1e-9 || angle >= to - 1e-9) continue;
      const reach = Math.hypot(dx, dy);
      const off = Math.abs(angle - middle);
      if (best && (reach > best.reach + 1e-9 || (Math.abs(reach - best.reach) <= 1e-9 && off >= best.off - 1e-9))) continue;
      const [x, y] = [round(at[0] + dx), round(at[1] + dy)];
      const [left, top, right, bottom] = hamletBox(x, y, scale);
      if (plazaBoxGap([left, top, right, bottom], at) < HAMLET_GAP - 1e-9) continue;
      if (!roads.every((road) => boxToLine([left - ink, top - ink, right + ink, bottom + ink], road) >= ROAD.edge / 2)) continue;
      best = { point: [x, y], reach, off };
    }
  }
  if (!best) throw new Error(`caserío: ningún punto libre en el hueco de ${from}° a ${to}°`);
  return best.point;
}

/** Donde se juntan los caminos de la loseta girada. */
export const hubOf = (tile: BaseTile, turn: Turn): Point => turnPoint(tile.hub ?? HUB, turn);

/** Hacia dónde sale un camino por cada lado, en grados (0 = este, 90 = sur: la y crece hacia abajo). */
const SIDE_ANGLE: Readonly<Record<Side, number>> = { E: 0, S: 90, W: 180, N: 270 };
const SIDES: readonly Side[] = ["N", "E", "S", "W"];

/** ¿Lleva caserío la loseta? Lo lleva la que tiene un cruce de caminos. Lo pregunta también la regla de la granja. */
export const hasHamlet = (tile: BaseTile): boolean => Boolean(tile.junction);

/**
 * El caserío de la loseta girada: su centro y sus casas, de atrás hacia
 * adelante. Una casa por cada camino que llega, en el hueco entre él y el
 * siguiente (de a vuelta de reloj): en el punto libre más cercano al cruce
 * (hamletSpot).
 *
 * Parte de la regla, escrita en la etapa «a pedido del dueño» del dibujo 0.4
 * y aceptada por quien dirige al cerrarla: un hueco que da a una ciudad no
 * lleva casa si la casa no cabe entre el camino y la muralla. En el catálogo
 * pasa solo en la L: ahí corre la franja de pasto (F5) entre la muralla y el
 * camino. Medido otra vez con la plaza de 6H (etapa «ajustes de la
 * comparación»): a 3/4 la casa del hueco norte, a 9H, ya no pisa la muralla,
 * pero deja el F5 con un paso de 1, 2, 1 y 2 a 0°, 90°, 180° y 270° (pide 4).
 * A 7/8 y a 1 lo parte en dos o le deja un paso de 1. Esas tres eran las
 * escalas de la lista del caserío (hasta «casas del cruce»), una sola para la
 * L, la W y la X, así que el hueco se quedó sin casa. Hoy la escala es fija,
 * 3/4 (HAMLET_SCALE), y a 3/4 se midió que no cabe. (Eso se midió con el ramal derecho y la plaza
 * redonda; con el ramal ondulado de la etapa extra, con la plaza cuadrada de
 * la etapa «ultima», y con los caminos de 0.3 y el cruce de la L en (50, 55),
 * no se volvió a medir la casa que falta: quien dirige pidió no reabrir esta
 * parte de la regla.)
 *
 * Fuera de la lista quizás cabría: a 1/2 (y a 3/8 y 1/4) deja el F5 de una
 * pieza con un paso de 4 o más y no pisa la muralla en los cuatro giros (solo
 * se midió eso, no la suite entera), y a 56 px mide 3,1 px de alto, sobre el
 * límite de legibilidad que quien dirige aceptó al
 * cerrar «a pedido del dueño» (una casa del caserío que a 56 px mide menos de
 * 1,5 px de alto no se pone). Lo que la deja fuera hoy es la escala fija de
 * 3/4 y la regla escrita del hueco que da a una ciudad, no ese límite. Quien dirige, al juntar los ajustes de la comparación, decidió que
 * la L siga con dos casas y no abrir una escala aparte para una sola. El código pregunta solo si el hueco da a
 * una ciudad: es el único caso, y ahí se midió que no cabe a 3/4.
 *
 *      ▒▒▒▒▒ ciudad ▒▒▒▒▒
 *      ╲________________╱
 *         F5 (pasto)        ← aquí no va casa: pisa la muralla o corta el campo
 *      ═══════╭─╮═══════
 *           ⌂ ╰║╯ ⌂
 *
 * Desde la etapa «ultima» la casa ya no toca la plaza: deja HAMLET_GAP de aire
 * hasta lo pintado. Desde la junta con «caminos del 0.3» tampoco pisa el
 * camino (los brazos de 0.3 ondulan y se meten en el hueco). Y desde «casas
 * del cruce» ya no va atada a la bisectriz de su hueco: va donde quede más
 * cerca del cruce cumpliendo las dos cosas (hamletSpot).
 */
export function hamletOf(tile: BaseTile, turn: Turn): { at: Point; houses: readonly Prop[] } | null {
  if (!hasHamlet(tile)) return null;
  const at = hubOf(tile, turn);
  const k = toTurn(turn) / 90;
  // Los lados con camino en la loseta girada: el lado i de la girada es el (i − k) de la sin girar
  const angles = SIDES.filter((_, i) => tile.edges[(i - k + 4) % 4] === "camino")
    .map((side) => SIDE_ANGLE[side])
    .sort((a, b) => a - b);
  // Los caminos de la loseta girada, aplanados: la casa de cada hueco no puede pisarlos (hamletSpot)
  const roads = (tile.roads ?? []).map((path) => flatten(turnPath(path, turn)));
  const houses: Prop[] = [];
  angles.forEach((angle, i) => {
    const next = i + 1 < angles.length ? angles[i + 1] : angles[0] + 360;
    const middle = (angle + next) / 2;
    // Un hueco que da a una ciudad no lleva casa: a 3/4 la casa le corta el campo entre el camino y la muralla (ver arriba)
    const facing = SIDES.findIndex((side) => SIDE_ANGLE[side] === middle % 360);
    if (facing >= 0 && tile.edges[(facing - k + 4) % 4] === "ciudad") return;
    const [x, y] = hamletSpot(angle, next, at, roads);
    houses.push([x, y, HAMLET_SCALE]);
  });
  return { at, houses: houses.sort((a, b) => a[1] - b[1] || a[0] - b[0]) };
}

// ── El paisaje: la granja, los pinos y los arbustos ──
//
// Se ubican por regla (R5 del brief), no por tabla. Hasta la etapa «paisaje»
// del dibujo 0.4 eran tres tablas por letra (FARMS, PINES, BUSHES) que 0.2
// puso mirando la caja: dónde iban los arbustos, la granja de la J, la K y
// la O y los pinos junto a ella y a los lados del camino de la U y la V. Las
// reglas, con su razón escrita antes de medir, están en la bitácora
// (docs/bitacora-0.4.md, sección «paisaje»). En corto:
//
//   1. cada campo mide su área libre: su polígono (fields.ts) menos la
//      ciudad, la franja de los caminos con su borde, lo construido con su
//      aire y el marco
//   2. cuántas piezas lleva sale de esa área: una por cada k² veces la caja
//      de la pieza (a 56 px quedan sueltas, con unos k − 1 anchos de pasto
//      entre una y otra); la granja, una sola, solo en una loseta de puro
//      camino (con caminos y sin ningún otro edificio: ni ciudad, ni iglesia,
//      ni caserío), en su campo más grande, si ese campo llega a la misma
//      cuota (k² veces su caja) y además cabe el granjero. Donde queda la
//      granja, su caja con aire se descuenta antes de contar los árboles
//   3. dónde: los puntos libres de la retícula de 5 del campo, barajados con
//      un azar estable sembrado con la letra y el campo; cada árbol va en el
//      primero donde cabe entero, con sus aires, en los cuatro giros. La
//      granja, entre los que caben, en el más cercano al eje de su camino,
//      contando la distancia en pasos H enteros; a igual número de pasos, el
//      más cercano al centro del campo (la regla de «paisaje-2», puesta tras
//      ver la lámina, con el redondeo a pasos de «junta-paisaje»)
//
//      ┌──────────────────────┐
//      │  ♣        ♠          │   ♣ arbusto   ♠ pino   ⌂ granja
//      │      ⌂               │
//      │═════════╗   ♣        │   ningún adorno pisa el camino ni la muralla,
//      │         ║            │   ni se toca con otro: entre medio queda pasto
//      └─────────╨────────────┘
//
// Es geometría sola, como el escudo y la torre del homenaje: no mira dónde
// quedaron las anclas, así que sale igual en una sola pasada del horneado. Lo
// demás (dónde va cada meeple) se mide después, con el paisaje ya puesto.

/** Las tres piezas del paisaje. */
type Piece = "farm" | "pine" | "bush";

/**
 * Los tamaños de cada pieza, por cuartos (como la casa del caserío):
 *
 *   bush   los cuartos dentro del rango de tamaños del arbusto de 0.1 (0,6 a 1,1)
 *   pine   los cuartos en que el tronco todavía asoma 1 px a 56 px (la regla
 *          de PINE.stem: 0,5 da 0,78 px y no entra), hasta 1. El tope es 1
 *          porque el pino de tamaño 1 es el de la etapa «piezas», medido con
 *          el módulo de la casa (PINE): ningún pino se dibuja más grande que
 *          su módulo
 *   farm   uno solo: el primer cuarto de casa cuyo ancho pasa el del camino con
 *          su borde, porque la granja va junto a un camino y se lee más ancha
 *          que él. Es la misma cuenta del caserío, hecha aquí aparte: si el
 *          caserío cambia, la granja no se mueve con él
 */
const QUARTERS = [0.25, 0.5, 0.75, 1, 1.25];
export const LAND_SCALES: Readonly<Record<Piece, readonly number[]>> = {
  bush: QUARTERS.filter((scale) => scale >= 0.6 && scale <= 1.1),
  pine: QUARTERS.filter((scale) => scale <= 1 && PINE.stem * scale * 0.56 >= 1),
  farm: [Math.ceil((ROAD.edge / (HOUSE_HALF[0] * 2)) * 4 + 1e-9) / 4],
};

/** Media caja de cada pieza en un tamaño, con su tinta (el arbusto no lleva contorno). */
export const landHalf = (piece: Piece, scale: number): Point =>
  piece === "bush"
    ? bushHalf(scale)
    : piece === "pine"
      ? [PINE_HALF[0] * scale + INK.pine / 2, PINE_HALF[1] * scale + INK.pine / 2]
      : [HOUSE_HALF[0] * scale + INK.building / 2, HOUSE_HALF[1] * scale + INK.building / 2];

/**
 * Los aires y la densidad del paisaje.
 *
 *   piece    entre dos piezas: que a 56 px quede 1 px de pasto entre ellas, al
 *            paso H de arriba (1 paso: 1,05 px)
 *   air      a camino, muralla y lo construido. Parámetro libre, elegido con
 *            el paso 4 (brief §11): de la lista 1, 2, 3… pasos H, el primero
 *            con que pasan las pruebas duras con las 24 losetas en los 4 giros
 *   spacing  k: una pieza por cada k² veces su caja. Parámetro libre, de la
 *            lista 4, 5, 6, 7, elegido igual (primero k, después air)
 */
export const LAND = { piece: across(past(1 / 0.56, STEP.x)), air: across(1), spacing: 4 } as const;

/** El área de la caja de una pieza en el tamaño más grande que usa (1 para pino y arbusto, 0,75 la granja), con su tinta. */
const boxArea = (piece: Piece) => {
  const [hw, hh] = landHalf(piece, Math.max(...LAND_SCALES[piece]));
  return 4 * hw * hh;
};
/**
 * Cuánta área libre pide cada pieza de una clase: su caja por k². Vale igual
 * para la granja (desde «paisaje-2»): una loseta lleva granja solo si su campo
 * más grande llega a 115,15 × 16 = 1842,4 u², la misma legibilidad que los
 * árboles.
 */
export const landShare = (piece: Piece): number => boxArea(piece) * LAND.spacing ** 2;
/**
 * Lo que la granja le quita al campo: su caja crecida su aire por lado
 * (16 × 13,15 = 210,4 u²). Se descuenta del área con que se cuentan los
 * árboles del campo donde quedó: donde hay granja, hay menos árboles.
 */
export const FARM_FOOTPRINT = (() => {
  const [hw, hh] = landHalf("farm", LAND_SCALES.farm[0]);
  return 4 * (hw + LAND.air) * (hh + LAND.air);
})();
/**
 * La segunda condición de la granja (la primera es `landShare("farm")`): que
 * quepan la granja con su aire y la caja más grande del granjero (acostado,
 * talla 34). Usar su caja y no su figura (259 u²) es la holgura: un área no
 * dice la forma.
 */
export const FARM_ROOM = (() => {
  const [side] = figureSpan(FIGURE_SIZE.max, "lying");
  return FARM_FOOTPRINT + side * side;
})();

/** Azar estable: mulberry32, el mismo generador de tools/survey.ts. Da números de 0 a 1 (sin el 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** La semilla de un texto: FNV-1a de 32 bits, letra por letra. */
export function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let k = 0; k < text.length; k++) hash = Math.imul(hash ^ text.charCodeAt(k), 0x01000193) >>> 0;
  return hash;
}

/** Baraja una lista sin tocarla (Fisher–Yates, de atrás hacia adelante), con el azar que se le da. */
export function shuffled<T>(list: readonly T[], roll: () => number): T[] {
  const out = [...list];
  for (let k = out.length - 1; k > 0; k--) {
    const pick = Math.floor(roll() * (k + 1));
    [out[k], out[pick]] = [out[pick], out[k]];
  }
  return out;
}

/**
 * ¿Puede llevar granja la loseta? Es la tercera regla de la granja; la decidió
 * quien dirige en la etapa «junta-paisaje», con el resultado de las dos
 * anteriores a la vista (la del umbral de área sola dio 9 granjas; la de
 * «paisaje-2», con la cuota de legibilidad, 8, y una tabla a mano para la A y
 * la L). La granja es lo único construido de una loseta de puro camino: la
 * loseta tiene caminos y ningún otro edificio. Se pregunta con los datos de
 * la loseta, sin lista de letras:
 *
 *   caminos     tile.roads           tiene que haber
 *   ciudad      tile.cities          no
 *   iglesia     tile.monastery       no
 *   caserío     hasHamlet(tile)      no (la misma pregunta de hamletOf)
 *
 * Además su campo más grande tiene que llegar a las dos áreas de siempre,
 * landShare("farm") y FARM_ROOM (eso lo mira placeLandscape). En el catálogo
 * pasan la U y la V.
 */
export const farmable = (tile: BaseTile): boolean => Boolean(tile.roads?.length) && !tile.cities?.length && !tile.monastery && !hasHamlet(tile);

/**
 * La distancia de un sitio al camino, contada en pasos H enteros (el múltiplo
 * de H más cercano). Así una diferencia de décimas, que viene de cómo se curva
 * el recto en S, no manda la granja al borde de la loseta: dos sitios que
 * quedan a la misma cantidad de pasos del camino empatan, y desempata el
 * centro del campo.
 *
 * En la U, medido en «junta-paisaje»:
 *
 *     camino ║
 *            ║  (30, 15)  a 15,26 del eje: 15,26 / 1,875 = 8,14 → 8 pasos
 *            ║                                         (junto al borde norte)
 *            ║  (30, 50)  a 15,91 del eje: 15,91 / 1,875 = 8,49 → 8 pasos
 *            ║            empatan en pasos; gana (30, 50), más cerca del
 *            ║            centro del campo (23,6; 52,4)
 */
export const roadSteps = (distance: number): number => Math.round(distance / STEP.x);

/** Lo que el paisaje no debe tapar en la loseta girada: lo de obstaclesOf más el homenaje, el escudo, la iglesia, el caserío y su plaza (por su centro: la mide plazaGap), y los caminos. */
type Land = Obstacles & { roads: Point[][]; plazas: Point[] };
const LANDS = new WeakMap<BaseTile, Map<Turn, Land>>();

function landOf(tile: BaseTile, turn: Turn): Land {
  let byTurn = LANDS.get(tile);
  if (!byTurn) {
    byTurn = new Map();
    LANDS.set(tile, byTurn);
  }
  const known = byTurn.get(turn);
  if (known) return known;
  const { cities, bands, solids } = obstaclesOf(tile, turn);
  const more: Point[][] = [];
  const keep = keepOf(tile, turn);
  if (keep) more.push(corners(keepBox(keep)));
  const mark = shieldOf(tile, turn);
  if (mark) more.push(corners(shieldBox(mark)));
  // La iglesia no gira: su caja es la misma en los cuatro giros
  if (tile.monastery) more.push(corners(CHURCH.box));
  const village = hamletOf(tile, turn);
  const plazas: Point[] = [];
  if (village) {
    for (const [x, y, scale] of village.houses) {
      const [hw, hh] = [HOUSE_HALF[0] * scale + INK.building / 2, HOUSE_HALF[1] * scale + INK.building / 2];
      more.push(corners([x - hw, y - hh, x + hw, y + hh]));
    }
    // La plaza, con su borde: la misma forma que se pinta (plazaGap)
    plazas.push(village.at);
  }
  const roads = (tile.roads ?? []).map((path) => flatten(turnPath(path, turn)).map(([x, y]): Point => [x, y]));
  const found: Land = { cities, bands, solids: [...solids, ...more], roads, plazas };
  byTurn.set(turn, found);
  return found;
}

/** Una caja crecida `by` por lado. */
const grown = ([left, top, right, bottom]: Box, by: number): Box => [left - by, top - by, right + by, bottom + by];

/**
 * ¿Toca la caja algo que el paisaje no debe tapar? Los caminos cuentan con su
 * franja (5,1 desde el eje) más `roadAir`; la muralla (sus tres franjas) y lo
 * construido, con `air`. Una caja de ancho cero es un punto: así se mide
 * también el área libre.
 */
function blocked(box: Box, land: Land, roadAir: number, air: number): boolean {
  for (const line of land.roads) for (let k = 1; k < line.length; k++) if (boxToSegment(box, line[k - 1], line[k]) < ROAD.edge / 2 + roadAir) return true;
  for (const { line, half } of land.bands) for (let k = 1; k < line.length; k++) if (boxToSegment(box, line[k - 1], line[k]) < half + air) return true;
  const shape = corners(grown(box, air));
  if (land.solids.some((solid) => convexOverlap(solid, shape))) return true;
  const [left, top, right, bottom] = box;
  return land.plazas.some((at) => plazaBoxGap([left, top, right, bottom], at) < air);
}

/**
 * Un campo con su paisaje (loseta sin girar): su etiqueta, su área libre, el
 * centro de esa área, cuántas piezas le tocan, dónde quedaron y, si le tocó
 * granja, los sitios donde cabía (en el orden del barajado), para que una
 * prueba pueda revisar que se eligió el más cercano al camino.
 */
export type FieldLand = {
  label: string;
  free: number;
  center: Point;
  farmSpots: Point[];
  quota: Readonly<Record<Piece, number>>;
  farm: Prop | null;
  pines: Prop[];
  bushes: Prop[];
};

/** Las etiquetas de los campos de la loseta, en orden de lectura (por su primera celda). */
const fieldLabelsOf = (tile: BaseTile): string[] => [...new Set(layoutOf(tile.id, 0).flat())].filter((label) => label[0] === "F");

/** El contorno de un campo, o null si fields.ts no lo conoce (una loseta copiada con otra forma). */
function fieldLine(tile: BaseTile, label: string, turn: Turn): Pt[] | null {
  try {
    return flatten(turnPath(fieldPath(tile.id, label), turn));
  } catch {
    return null;
  }
}

/** La distancia de un punto a un tramo recto. */
function pointToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const span = dx * dx + dy * dy;
  const t = span === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

/**
 * Lo mismo que `blocked`, para un punto y sin armar cajas: el área libre
 * mira diez mil puntos por loseta, y así cuesta poco. Un punto está a menos
 * de `air` de una figura convexa si cae dentro o si está a menos de `air` de
 * uno de sus lados.
 */
function pointBlocked(point: Point, land: Land, roadAir: number, air: number): boolean {
  for (const line of land.roads) for (let k = 1; k < line.length; k++) if (pointToSegment(point, line[k - 1], line[k]) < ROAD.edge / 2 + roadAir) return true;
  for (const { line, half } of land.bands) for (let k = 1; k < line.length; k++) if (pointToSegment(point, line[k - 1], line[k]) < half + air) return true;
  for (const solid of land.solids) {
    if (inside([point[0], point[1]], solid as Pt[])) return true;
    for (let k = 0; k < solid.length; k++) if (pointToSegment(point, solid[k], solid[(k + 1) % solid.length]) < air) return true;
  }
  return land.plazas.some((at) => plazaGap(point, at) < air);
}

/** ¿Es libre ese punto de la loseta sin girar para el campo de contorno `outline`? (la regla del área libre) */
const freeAt = (point: Point, outline: Pt[], land: Land): boolean =>
  point[0] >= FRAME_GAP &&
  point[1] >= FRAME_GAP &&
  point[0] <= 100 - FRAME_GAP &&
  point[1] <= 100 - FRAME_GAP &&
  inside([point[0], point[1]], outline) &&
  !land.cities.some((city) => inside([point[0], point[1]], city)) &&
  !pointBlocked(point, land, 0, LAND.air);

/**
 * El paisaje de la loseta sin girar, campo por campo (R5 del brief). Puro y en
 * una pasada: mismos datos, mismo paisaje. Lo guarda landscapeAt; esta es la
 * cuenta sin guardar, para que una prueba la pueda correr dos veces.
 */
export function placeLandscape(tile: BaseTile): FieldLand[] {
  const flat = landOf(tile, 0);
  const fields = fieldLabelsOf(tile)
    .map((label) => ({ label, outline: fieldLine(tile, label, 0) }))
    .filter((field): field is { label: string; outline: Pt[] } => field.outline !== null)
    .map((field) => {
      // El área libre: los centros de la grilla de 1 × 1 que son libres. Su centroide es el centro del campo
      let [free, sumX, sumY] = [0, 0, 0];
      for (let y = 0.5; y < 100; y++)
        for (let x = 0.5; x < 100; x++)
          if (freeAt([x, y], field.outline, flat)) {
            free++;
            sumX += x;
            sumY += y;
          }
      const center: Point = free ? [sumX / free, sumY / free] : [50, 50];
      return { ...field, free, center };
    });
  // La granja: solo en una loseta de puro camino (farmable), en el campo de más área libre (a igual área, el
  // primero en orden de lectura), si ese campo llega a las dos áreas: la cuota de legibilidad (como los
  // árboles) y la que deja caber al granjero. Una por loseta.
  const biggest = fields.reduce<(typeof fields)[number] | null>((best, field) => (!best || field.free > best.free ? field : best), null);
  const farmField = farmable(tile) && biggest && biggest.free >= landShare("farm") && biggest.free >= FARM_ROOM ? biggest.label : null;
  // La distancia de un punto al eje del camino más cercano de la loseta sin girar (los tramos de ROADS)
  const toRoad = (at: Point) => Math.min(...flat.roads.flatMap((line) => line.slice(1).map((end, k) => pointToSegment(at, line[k], end))));
  const outlines = new Map<string, Pt[][]>();
  const turned = (label: string) => {
    let list = outlines.get(label);
    if (!list) {
      list = TURNS.map((turn) => fieldLine(tile, label, turn)!);
      outlines.set(label, list);
    }
    return list;
  };
  const placed: { at: Point; half: Point }[] = [];
  const fits = (label: string, at: Point, half: Point) =>
    TURNS.every((turn, k) => {
      const [x, y] = turnPoint(at, turn);
      const box: Box = [x - half[0], y - half[1], x + half[0], y + half[1]];
      if (!offFrame(box)) return false;
      const land = landOf(tile, turn);
      const probes: Pt[] = [...corners(box).map(([px, py]): Pt => [px, py]), [x, y]];
      if (!probes.every((probe) => inside(probe, turned(label)[k]))) return false;
      if (land.cities.some((city) => probes.some((probe) => inside(probe, city)))) return false;
      if (blocked(box, land, LAND.air, LAND.air)) return false;
      // Ni se toca con otra pieza del paisaje
      return placed.every((other) => {
        const [ox, oy] = turnPoint(other.at, turn);
        const otherBox = grown([ox - other.half[0], oy - other.half[1], ox + other.half[0], oy + other.half[1]], LAND.piece);
        return box[2] <= otherBox[0] || box[0] >= otherBox[2] || box[3] <= otherBox[1] || box[1] >= otherBox[3];
      });
    });
  return fields.map(({ label, outline, free, center }) => {
    const roll = mulberry32(seedOf(tile.id + label));
    const spots: Point[] = [];
    for (let y = 5; y < 100; y += 5) for (let x = 5; x < 100; x += 5) spots.push([x, y]);
    // Los candidatos: los puntos de la retícula de 5 que son libres según la regla del área libre completa
    // (no solo los que caen en el polígono), barajados
    const order = shuffled(spots, roll).filter((at) => freeAt(at, outline, flat));
    const used = new Set<Point>();
    let farmSpots: Point[] = [];
    // Una pieza: su tamaño sale del azar; si con él no cabe en ningún sitio, se prueba el siguiente más chico.
    // Pinos y arbustos van en el primer sitio del barajado donde caben. La granja no: entre los sitios donde
    // cabe, va en el más cercano al eje de un camino, con la distancia contada en pasos H enteros (roadSteps);
    // a igual número de pasos, el más cercano al centro del campo; y a igualdad, el primero del barajado. No
    // hay saltos a mano: si el primero no sirviera, la regla tiene que descartarlo sola.
    //
    //        camino ══════════════════════
    //                    ⌂  ← a la menor cantidad de pasos del eje, y de esos el más cerca del centro
    //                          ·   ·      ← los demás sitios que también caben
    //                    ·   ✛ centro del campo (desempata)
    const put = (piece: Piece): Prop | null => {
      const scales = LAND_SCALES[piece];
      const first = Math.floor(roll() * scales.length);
      for (let s = first; s >= 0; s--) {
        const half = landHalf(piece, scales[s]);
        let at: Point | undefined;
        if (piece === "farm") {
          farmSpots = order.filter((spot) => !used.has(spot) && fits(label, spot, half));
          const toCenter = (spot: Point) => Math.hypot(spot[0] - center[0], spot[1] - center[1]);
          const ranked = farmSpots
            .map((spot, index) => ({ spot, index, road: roadSteps(toRoad(spot)), middle: toCenter(spot) }))
            .sort((a, b) => a.road - b.road || (Math.abs(a.middle - b.middle) > 1e-9 ? a.middle - b.middle : a.index - b.index));
          at = ranked[0]?.spot;
        } else at = order.find((spot) => !used.has(spot) && fits(label, spot, half));
        if (!at) continue;
        used.add(at);
        placed.push({ at, half });
        return [at[0], at[1], scales[s]];
      }
      return null;
    };
    // La granja va primero y, si quedó, descuenta su caja con aire del área con que se cuentan los árboles
    const farm = label === farmField ? put("farm") : null;
    const room = free - (farm ? FARM_FOOTPRINT : 0);
    const quota = { farm: label === farmField ? 1 : 0, pine: Math.floor(room / landShare("pine")), bush: Math.floor(room / landShare("bush")) };
    const pines: Prop[] = [];
    for (let k = 0; k < quota.pine; k++) {
      const pine = put("pine");
      if (pine) pines.push(pine);
    }
    const bushes: Prop[] = [];
    for (let k = 0; k < quota.bush; k++) {
      const bush = put("bush");
      if (bush) bushes.push(bush);
    }
    return { label, free, center, farmSpots, quota, farm, pines, bushes };
  });
}

// Medir el área libre cuesta (diez mil puntos por campo). Se guarda por loseta
// y también por su contenido: una copia igual ({ ...tileById("D") }) recibe lo
// mismo sin volver a medir, y una copia con otros caminos tiene su propio texto.
const LANDSCAPES = new WeakMap<BaseTile, FieldLand[]>();
const LANDSCAPES_BY_CONTENT = new Map<string, FieldLand[]>();

/** El paisaje de la loseta sin girar, campo por campo, calculado una vez por loseta. */
export function landscapeAt(tile: BaseTile): FieldLand[] {
  const known = LANDSCAPES.get(tile);
  if (known) return known;
  const content = JSON.stringify(tile);
  const found = LANDSCAPES_BY_CONTENT.get(content) ?? placeLandscape(tile);
  LANDSCAPES_BY_CONTENT.set(content, found);
  LANDSCAPES.set(tile, found);
  return found;
}

/** El paisaje de una loseta sin girar, ya juntado: lo que dibuja TileArt. */
export type Landscape = { readonly farm: Prop | null; readonly pines: readonly Prop[]; readonly bushes: readonly Prop[] };

/** Junta los campos en un solo paisaje: la granja (hay una a lo más), y los pinos y arbustos de todos los campos. */
export const landscapeFromFields = (fields: readonly FieldLand[]): Landscape => ({
  farm: fields.find((field) => field.farm)?.farm ?? null,
  pines: fields.flatMap((field) => field.pines),
  bushes: fields.flatMap((field) => field.bushes),
});

// De dónde sale el paisaje que se dibuja:
//
//   pnpm bake ──▶ placeLandscape (la regla) ──▶ baked.ts (LANDSCAPES)
//                                                   │
//   TileArt, drawn.ts ──▶ farmOf / pinesOf / bushesOf ┘  (solo leen)
//
// La regla mira diez mil puntos por campo: en el navegador, la primera vez que
// se dibujaban las 24 losetas eso costaba más de un segundo. Por eso se hornea
// como las anclas, y al dibujar solo se lee la tabla. Dos excepciones, que
// vuelven a la regla:
//   - una loseta que no es la del catálogo (una copia con otros caminos): la
//     tabla no habla de ella;
//   - el levantamiento (tools/survey.ts): llama a `measureLandscape()` para no
//     leer nunca baked.ts, porque la tabla sale de él y no al revés. Si leyera
//     la tabla vieja, las anclas se medirían con el paisaje de antes.
// baked.test.ts avisa si la tabla quedó distinta de lo que da la regla hoy.
let readBaked = true;

/** Desde aquí, el paisaje sale siempre de la regla y nunca de baked.ts. Lo llama el levantamiento. */
export function measureLandscape(): void {
  readBaked = false;
}

/** ¿Es la loseta del catálogo, tal cual? (la misma, o una copia con el mismo contenido) */
function isCatalogTile(tile: BaseTile): boolean {
  const own = BASE_TILES.find((t) => t.id === tile.id);
  return own !== undefined && (own === tile || JSON.stringify(own) === JSON.stringify(tile));
}

/** El paisaje de la loseta sin girar: de la tabla horneada si se puede, si no de la regla. */
export function landscapeOf(tile: BaseTile): Landscape {
  const baked = readBaked ? BAKED_LANDSCAPES[tile.id as TileId] : undefined;
  return baked && isCatalogTile(tile) ? baked : landscapeFromFields(landscapeAt(tile));
}

/** La granja de la loseta girada (con techo de paja), o null si no lleva. */
export const farmOf = (tile: BaseTile, turn: Turn): Prop | null => {
  const { farm } = landscapeOf(tile);
  return farm ? turnProp(farm, turn) : null;
};

/** Los arbustos de la loseta girada. */
export const bushesOf = (tile: BaseTile, turn: Turn): Prop[] =>
  landscapeOf(tile)
    .bushes.map((bush) => turnProp(bush, turn))
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);

/** Los pinos de la loseta girada, del más lejano al más cercano. */
export const pinesOf = (tile: BaseTile, turn: Turn): Prop[] =>
  landscapeOf(tile)
    .pines.map((pine) => turnProp(pine, turn))
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
