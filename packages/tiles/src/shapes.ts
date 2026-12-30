// Las piezas de TileArt como trazos SVG, con nuestra tinta.
// Todo lo de un mismo color va en un solo trazo por loseta: así una mesa de
// 72 losetas pesa poco aunque cada ciudad tenga quince techos. La excepción son
// las casas del pueblo que tapan el muro de otra: van en capas aparte, un trío
// de trazos por capa (townLayers), para que se pinten de atrás hacia adelante.
//
//   casa            torre           torre del homenaje    pino
//     ___             /\                 /\                 /\
//    /__/\           /__\               /  \               /__\
//    |__|_|          |  |              /____\             /____\
//                    |__|              |    |               ||
//                                      |____|
//
// De dónde sale cada una. La casa viene del dibujo 0.1, y el arbusto de tres
// copas también: 0.2 le cambió las medidas y la etapa «paisaje» del dibujo
// 0.4 se las rehízo por el módulo, con la proporción de 0.1. Los
// motivos de la torre con cono, la torre del homenaje, la puerta y el pino
// entraron en 0.2 (el «dibujo v3») mirando el arte oficial del juego; en 0.4
// se conservan los motivos y sus medidas y su forma se rehacen con la regla R6
// del brief: todo sale del módulo de la casa (fixtures.ts, «El módulo»). Lo
// dicho entero está en docs/brief-dibujo-0.4.md (§2 y §9) y en la bitácora,
// sección «piezas».
//
// Las medidas de cada pieza están en fixtures.ts: aquí se dibujan y en
// tools/survey.ts se miden, y las dos cosas leen los mismos números.
import { BUSH, GATEHOUSE, HOUSE_HALF, INK, KEEP, PINE, SHIELD, TOWER, type Point, type Prop } from "./fixtures";
import type { Turn } from "./tiles";

/**
 * Un número corto para un trazo: un decimal y sin el cero de adelante.
 *
 *    3.14 → "3.1"     0.25 → ".3"     -0.25 → "-.2"     -0.04 → "0"     12 → "12"
 *
 * Se llama por cada número de cada trazo (miles por mesa), así que se arma con
 * aritmética entera y sin expresiones regulares. Da exactamente lo mismo que
 * `String(Math.round(v * 10) / 10)` sin el "0" de adelante: el mismo
 * Math.round (los medios van hacia arriba, -0.05 → "0") y nunca "-0".
 *
 * Fuera de ±10¹⁴ (o con NaN o infinito) usa esa forma larga tal cual, para que
 * hasta esos casos raros salgan iguales (String los escribe con exponente).
 */
export function shortNumber(value: number): string {
  const tenths = Math.round(value * 10);
  // NaN cae aquí también: toda comparación con NaN da false
  if (!(tenths > -1e15 && tenths < 1e15)) return String(tenths / 10).replace(/^(-?)0\./, "$1.");
  // -0 no es menor que 0: queda como positivo y sale "0", nunca "-0"
  const negative = tenths < 0;
  const size = negative ? -tenths : tenths;
  const decimal = size % 10;
  const whole = (size - decimal) / 10;
  //   1234 décimos → "123" + ".4"       4 décimos → "" + ".4"       30 décimos → "3"
  const head = whole === 0 ? (decimal === 0 ? "0" : "") : String(whole);
  const tail = decimal === 0 ? "" : DECIMALS[decimal];
  return negative ? `-${head}${tail}` : head + tail;
}
const n = shortNumber;
const DECIMALS = ["", ".1", ".2", ".3", ".4", ".5", ".6", ".7", ".8", ".9"];

// Los códigos de los caracteres que importan al juntar números.
const ZERO = 48;
const NINE = 57;
const DOT = 46;
const MINUS = 45;

/**
 * Une pares "comando + números" en un trazo compacto. Entre dos números hace
 * falta un espacio, salvo que el segundo empiece con "-" (el signo ya separa):
 *
 *   ["M", 3, 4, "l", 1, -2]  →  "M3 4l1-2"
 */
export function draw(parts: readonly (string | number)[]): string {
  let path = "";
  for (const part of parts) {
    if (typeof part === "string") path += part;
    else {
      const text = n(part);
      const last = path.charCodeAt(path.length - 1); // NaN si el trazo está vacío
      const afterNumber = (last >= ZERO && last <= NINE) || last === DOT;
      path += afterNumber && text.charCodeAt(0) !== MINUS ? ` ${text}` : text;
    }
  }
  return path;
}

/**
 * Casas vistas de tres cuartos: el muro del frente, el del costado y un techo
 * grande. `shade` es el muro del costado: se pinta encima, apenas más oscuro,
 * y le da volumen sin un color nuevo.
 */
export function houses(list: readonly (readonly [number, number, number, number?])[]): { walls: string; roofs: string; shade: string } {
  let walls = "";
  let roofs = "";
  let shade = "";
  list.forEach(([x, y, s, facing], index) => {
    const f = (facing ?? (index % 2 ? -1 : 1)) * s; // una sí y una no, miran al otro lado
    walls += outline([[x - 7.2 * f, y + 5.4 * s], [x - 7.2 * f, y + 1.8 * s], [x - 4.4 * f, y - 4.8 * s], [x - 1.4 * f, y + 1.8 * s], [x + 6.8 * f, y + 1.8 * s], [x + 6.8 * f, y + 5.4 * s]]);
    roofs += outline([[x - 4.4 * f, y - 5.4 * s], [x + 3.8 * f, y - 5.4 * s], [x + 7.5 * f, y + 2.2 * s], [x - 1.5 * f, y + 2.2 * s]]);
    shade += outline([[x - 1.4 * f, y + 2.2 * s], [x + 6.8 * f, y + 2.2 * s], [x + 6.8 * f, y + 5.4 * s], [x - 1.4 * f, y + 5.4 * s]]);
  });
  return { walls, roofs, shade };
}

/** Una casa como la pinta houses(): centro, escala y hacia dónde mira (1 o −1). */
type DrawnHouse = readonly [x: number, y: number, scale: number, facing: number];

/**
 * El pie de la caja de una casa (y + 5,6·s, HOUSE_HALF), sin la cola de la coma
 * flotante. Es lo que dice cuál va atrás: la de pie más arriba se pinta primero.
 */
export const houseFoot = ([, y, scale]: readonly [number, number, number, ...unknown[]]): number => Math.round((y + HOUSE_HALF[1] * scale) * 1e6) / 1e6;

/**
 * Lo que pinta una casa, en tres piezas convexas: el techo, el hastial (el
 * triángulo del muro del frente que sube bajo el techo) y el muro de abajo,
 * donde va también la sombra. Son las mismas esquinas que traza houses():
 * tools/town.test.ts las compara, esquina por esquina. tools/survey.ts las usa
 * para decidir dónde cabe una casa, y townLayers, para el orden de pintado.
 *
 *          ┌───────┐            techo: un paralelogramo de y − 5,4·s a y + 2,2·s
 *         /╱╲     /
 *        /╱  ╲   /              hastial: de y − 4,8·s a y + 1,8·s
 *       ╱────╲──/
 *       │    ▒▒▒▒▒▒│            muro: de y + 1,8·s a y + 5,4·s (▒ la sombra)
 *       └──────────┘            el muro mide 14·s de ancho
 *
 * El hastial y el muro de abajo son «el muro»; el paralelogramo, «el techo».
 */
export function housePieces([x, y, s, facing]: DrawnHouse): [roof: Point[], gable: Point[], wall: Point[]] {
  const f = facing * s;
  return [
    [[x - 4.4 * f, y - 5.4 * s], [x + 3.8 * f, y - 5.4 * s], [x + 7.5 * f, y + 2.2 * s], [x - 1.5 * f, y + 2.2 * s]],
    [[x - 7.2 * f, y + 1.8 * s], [x - 4.4 * f, y - 4.8 * s], [x - 1.4 * f, y + 1.8 * s]],
    [[x - 7.2 * f, y + 1.8 * s], [x + 6.8 * f, y + 1.8 * s], [x + 6.8 * f, y + 5.4 * s], [x - 7.2 * f, y + 5.4 * s]],
  ];
}

/**
 * ¿Quedan dos piezas convexas a `gap` o más? Se prueba con las caras de las
 * dos, más lo ancho y lo alto: si en la dirección perpendicular a alguna lo que
 * cubren queda a `gap`, están a esa distancia o más. Con `gap` = 0 la respuesta
 * es exacta; con más, si ninguna cara lo muestra se dan por juntas aunque tal
 * vez no lo estén (dos esquinas que se miran de punta): la duda va del lado de
 * juntarlas.
 */
export function piecesApart(a: readonly Point[], b: readonly Point[], gap: number): boolean {
  // Las caras de las dos, más lo ancho y lo alto (el techo no tiene cara vertical)
  const axes: Point[] = [[1, 0], [0, 1]];
  for (const shape of [a, b])
    for (let i = 0; i < shape.length; i++) {
      const [x1, y1] = shape[i];
      const [x2, y2] = shape[(i + 1) % shape.length];
      const len = Math.hypot(x2 - x1, y2 - y1);
      axes.push([(y2 - y1) / len, (x1 - x2) / len]);
    }
  return axes.some(([nx, ny]) => {
    const along = (points: readonly Point[]) => points.map(([px, py]) => px * nx + py * ny);
    const [pa, pb] = [along(a), along(b)];
    return Math.min(...pb) - Math.max(...pa) >= gap || Math.min(...pa) - Math.max(...pb) >= gap;
  });
}

/** ¿Se pinta una casa encima de la otra? Lo pintado de las dos, con su tinta (medio trazo cada una), se toca. */
export const housesTouch = (a: DrawnHouse, b: DrawnHouse): boolean => {
  const pb = housePieces(b);
  return !housePieces(a).every((pa) => pb.every((piece) => piecesApart(pa, piece, INK.building)));
};

/**
 * Las casas del pueblo en capas de profundidad, para pintarlas de atrás hacia
 * adelante sin un trazo por casa. `list` viene ya de atrás hacia adelante
 * (housesOf: por el pie de la caja y, al mismo pie, por x).
 *
 * Cada casa va en la capa 1 + la mayor capa de las casas de atrás con las que
 * se pinta encima (housesTouch); si no toca a ninguna, en la capa 0. Cada capa
 * es un trío de trazos (muros, techos, sombras) y las capas se pintan en orden:
 *
 *      capa 0            capa 1              lo que se ve
 *    ┌────┐  ┌────┐                        ┌────┐  ┌────┐
 *    │ A  │  │ C  │     ┌────┐             │ A ┌────┐ C │   B tapa el muro de A,
 *    └────┘  └────┘  +  │ B  │      =      └───│ B  │───┘   nunca su techo
 *                       └────┘                 └────┘
 *
 * Dentro de una capa ninguna casa toca a otra, así que el orden entre ellas no
 * se ve; y una casa que tapa a otra va siempre en una capa de después. La capa 0
 * es la de siempre: si nada se monta, el dibujo sale como antes.
 */
export function townLayers(list: readonly DrawnHouse[]): { walls: string; roofs: string; shade: string }[] {
  const depth: number[] = [];
  list.forEach((house, i) => {
    let layer = 0;
    for (let j = 0; j < i; j++) if (depth[j] + 1 > layer && housesTouch(list[j], house)) layer = depth[j] + 1;
    depth.push(layer);
  });
  const count = depth.length ? Math.max(...depth) + 1 : 1;
  return Array.from({ length: count }, (_, layer) => houses(list.filter((_, i) => depth[i] === layer)));
}

/**
 * Un contorno cerrado, dado por sus esquinas, escrito con pasos relativos (que
 * ocupan menos que las coordenadas enteras).
 *
 * Cada esquina se redondea al décimo EN SU LUGAR, y el paso es la resta de dos
 * esquinas ya redondeadas. Así el error no se junta: redondeando paso por
 * paso, la cuarta esquina de una casa podía quedar corrida más de un décimo, y
 * la casa se salía de la caja que survey.ts le reserva (HOUSE_HALF).
 *
 *   las esquinas, ideales       10,04  →  12,88  →  15,92
 *   redondeando los pasos       10     →  12,8   →  15,8     (0,12 corrida)
 *   redondeando las esquinas    10     →  12,9   →  15,9     (nunca más de 0,05)
 */
function outline(corners: readonly Point[]): string {
  const tenth = (value: number) => Math.round(value * 10) / 10;
  let [fromX, fromY] = [tenth(corners[0][0]), tenth(corners[0][1])];
  const parts: (string | number)[] = ["M", fromX, fromY];
  for (let k = 1; k < corners.length; k++) {
    const [x, y] = [tenth(corners[k][0]), tenth(corners[k][1])];
    const [dx, dy] = [tenth(x - fromX), tenth(y - fromY)];
    if (dy === 0) parts.push("h", dx);
    else if (dx === 0) parts.push("v", dy);
    else parts.push("l", dx, dy);
    [fromX, fromY] = [x, y];
  }
  parts.push("z");
  return draw(parts);
}

/** El centro de cada copa de un arbusto: dos abajo y una arriba, al medio. */
export const bushCrowns = ([x, y, s]: Prop): Point[] => [
  [x - BUSH.spread * s, y + BUSH.rise],
  [x + BUSH.spread * s, y + BUSH.rise],
  [x, y - BUSH.rise],
];

/**
 * Arbustos: tres copas juntas y el brillo de arriba. Cada copa es un tramo de
 * largo casi cero con punta redonda: el grueso del trazo la vuelve un círculo.
 */
export function bushes(list: readonly Prop[]): { crowns: string; leaves: string } {
  let crowns = "";
  let leaves = "";
  const dot = (x: number, y: number) => `${draw(["M", x, y])}h.1`;
  for (const bush of list) {
    for (const [x, y] of bushCrowns(bush)) crowns += dot(x, y);
    // El brillo, desde la copa de arriba (BUSH.glint, en fixtures.ts)
    leaves += dot(bush[0] + BUSH.glint[0], bush[1] - BUSH.rise + BUSH.glint[1]);
  }
  return { crowns, leaves };
}
/** El grueso del trazo de las copas (su diámetro) y el del brillo (BUSH.leaf). */
export const BUSH_WIDTH = BUSH.crown * 2;
export const LEAF_WIDTH = BUSH.leaf;

export type Tower = { bodies: string; cones: string; shade: string; slits: string };

/**
 * El radio de un arco de medio círculo, escrito en un décimo que no pase del
 * radio de verdad. Un arco SVG cuyo radio no alcanza a cubrir su cuerda se
 * agranda solo hasta cubrirla justo: así un radio de 3,75 escrito "3.7"
 * sigue dibujando medio círculo de 3,75. Escrito "3.8" (lo que da redondear),
 * el arco saldría más bajo que medio círculo.
 *
 *     radio 3,7 escrito    ╭──╮    medio círculo justo (SVG lo agranda)
 *     radio 3,8 escrito    ╭──╮    arco más chato: sube 3,2 y no 3,75
 *                          ╰  ╯
 */
const arcRadius = (radius: number): number => Math.floor(radius * 10 + 1e-9) / 10;

/**
 * Torres de la muralla: cuerpo de piedra y cono de pizarra azul, siempre
 * derechas. Las medidas son las de TOWER (fixtures.ts), que salen del módulo
 * de la casa; aquí no hay ningún número suelto.
 */
export function towers(list: readonly Point[]): Tower {
  const out: Tower = { bodies: "", cones: "", shade: "", slits: "" };
  const { body, top, foot, eave, eaveAt, tip, shade, slit } = TOWER;
  for (const [x, y] of list) {
    out.bodies += outline([[x - body, y + foot], [x - body, y - top], [x + body, y - top], [x + body, y + foot]]);
    out.cones += outline([[x - eave, y - eaveAt], [x, y - tip], [x + eave, y - eaveAt]]);
    // La mitad derecha del cono y el paso de la derecha del cuerpo
    out.shade += outline([[x, y - tip], [x + eave, y - eaveAt], [x, y - eaveAt]]) + outline([[x + shade, y - eaveAt], [x + body, y - eaveAt], [x + body, y + foot], [x + shade, y + foot]]);
    // La saetera, en el eje, centrada entre la curva de la muralla y el alero
    out.slits += draw(["M", x, y - (eaveAt + slit) / 2, "v", slit]);
  }
  return out;
}

/**
 * La torre del homenaje: redonda, más alta, con su galería y el cono grande.
 *
 * La base es una curva (una cuadrática con su control al medio): baja `sag`
 * en el centro. La sombra es el paso de la derecha del cuerpo, y su borde de
 * abajo es el mismo trozo de esa curva, sacado con de Casteljau:
 *
 *       ├──── body × 2 ────┤
 *       │            │▒▒▒▒▒│      el paso de la derecha (desde body − shade)
 *       │            │▒▒▒▒▒│
 *        ╲___________│▒▒▒▒╱       la curva, cortada donde empieza la sombra
 */
export function keeps(list: readonly Point[]): Tower & { bands: string } {
  const out = { bodies: "", cones: "", shade: "", slits: "", bands: "" };
  const { body, top, foot, sag, band, bandTop, bandFoot, eave, eaveAt, tip, shade, slit } = KEEP;
  // Dónde corta la sombra a la curva de la base (u, de 0 a 1 de izquierda a derecha),
  // y el trozo de curva que va de ahí a la derecha, recorrido de vuelta (de la
  // esquina hacia el corte): su control y su punto final, medidos desde la esquina
  const u = (2 * body - shade) / (2 * body);
  const control: Point = [u * body - body, 2 * sag * (1 - u)];
  const end: Point = [-shade, 4 * sag * u * (1 - u)];
  for (const [x, y] of list) {
    out.bodies += draw(["M", x - body, y - top, "V", y + foot, "Q", x, y + foot + sag * 2, x + body, y + foot, "V", y - top, "z"]);
    out.bands += outline([[x - band, y - bandTop], [x + band, y - bandTop], [x + band, y - bandFoot], [x - band, y - bandFoot]]);
    out.cones += outline([[x - eave, y - eaveAt], [x, y - tip], [x + eave, y - eaveAt]]);
    out.shade +=
      outline([[x, y - tip], [x + eave, y - eaveAt], [x, y - eaveAt]]) +
      draw(["M", x + body - shade, y - bandFoot, "H", x + body, "V", y + foot, "q", control[0], control[1], end[0], end[1], "z"]);
    out.slits += draw(["M", x, y - (bandFoot + slit) / 2, "v", slit]);
  }
  return out;
}

/**
 * La puerta de la ciudad: un bloque almenado con su arco, entre dos torres.
 * El bloque y las torres van derechos, como todo edificio; el arco mira hacia
 * el camino, que llega por abajo (giro 0), por la izquierda (90) o por la
 * derecha (270). Con la loseta de cabeza (180) el camino llega por detrás y el
 * arco que se ve es el del lado de la ciudad.
 *
 *     giro 0 y 180        giro 90          giro 270
 *       ┌┐┌┐┌┐            ┌┐┌┐┌┐           ┌┐┌┐┌┐
 *       │ ╭╮ │            ▄▄▄  │           │  ▄▄▄
 *       │ ██ │            ▀▀▀  │           │  ▀▀▀
 */
export function gatehouse([x, y]: Point, turn: Turn, sides: readonly Point[]): Tower & { arch: string } {
  const { block, top, foot, arch, archRise, merlon, notch } = GATEHOUSE;
  // Tres almenas y dos huecos, los cinco del mismo ancho: el bloque partido en cinco
  const left = x - block;
  const crest: Point[] = [];
  for (let k = 0; k < 5; k++) {
    const high = k % 2 === 0;
    crest.push([left + k * merlon, y - top + (high ? 0 : notch)], [left + (k + 1) * merlon, y - top + (high ? 0 : notch)]);
  }
  const walls = outline([[left, y + foot], ...crest, [x + block, y + foot]]);
  const r = arcRadius(arch);
  const door =
    turn === 90
      ? draw(["M", x - block, y - arch, "h", archRise, "a", r, r, 0, 0, 1, 0, arch * 2, "h", -archRise, "z"])
      : turn === 270
        ? draw(["M", x + block, y - arch, "h", -archRise, "a", r, r, 0, 0, 0, 0, arch * 2, "h", archRise, "z"])
        : draw(["M", x - arch, y + foot, "v", -archRise, "a", r, r, 0, 0, 1, arch * 2, 0, "v", archRise, "z"]);
  const posts = towers(sides);
  return { ...posts, bodies: walls + posts.bodies, arch: door };
}

/**
 * Pinos: dos pisos de copa y el tronco. El punto del pino es el centro de su
 * caja; las medidas son las de PINE (fixtures.ts), por el tamaño `s`.
 *
 *            ▲            (0, −tip)
 *           ╱ ╲
 *          ╱___╲          el piso de arriba: ±upper
 *           ╱ ╲           el de abajo arranca en ±step…
 *          ╱   ╲
 *         ╱_____╲         …y abre hasta ±half
 *            ┃            el tronco: ±trunk, hasta foot
 *
 * La mitad de la izquierda va además en el verde claro (la luz).
 */
export function pines(list: readonly Prop[]): { trees: string; light: string } {
  let trees = "";
  let light = "";
  const { half, upper, step, trunk, tier, stem, tip } = PINE;
  for (const [x, y, s] of list) {
    const at = (dx: number, dy: number): Point => [x + dx * s, y + dy * s];
    const eave = -tip + tier; // la base del piso de arriba
    const base = eave + tier; // la del piso de abajo
    trees += outline([
      at(0, -tip), at(upper, eave), at(step, eave), at(half, base), at(trunk, base), at(trunk, base + stem),
      at(-trunk, base + stem), at(-trunk, base), at(-half, base), at(-step, eave), at(-upper, eave),
    ]);
    light += outline([at(0, -tip), at(-upper, eave), at(-step, eave), at(-half, base), at(0, base)]);
  }
  return { trees, light };
}

/** El escudo: su contorno y los dos cuarteles azules. */
export function shield([x, y]: Point): { outline: string; quarters: string } {
  const { half, top, foot, bend } = SHIELD;
  return {
    outline: draw(["M", x - half, y - top, "h", half * 2, "v", top, "q", 0, bend, -half, foot, "q", -half, bend - foot, -half, -foot, "Z"]),
    quarters: draw(["M", x - half, y - top, "h", half, "v", top, "h", -half, "ZM", x, y, "h", half, "q", 0, bend, -half, foot, "Z"]),
  };
}

/** Cuánto se alejan de su punta los controles de una cúbica que dibuja un cuarto de círculo: 4/3 × (√2 − 1). */
const QUARTER = (4 / 3) * (Math.SQRT2 - 1);

/**
 * Un cuadrado de esquinas redondeadas, con centro en (x, y): `half` es su medio
 * lado y `corner` el radio de cada esquina. Cada esquina es una cúbica que
 * dibuja un cuarto de círculo (se aparta de él menos de 0,03 % del radio), y
 * todo va en órdenes absolutas (M, L, C, Z): así lo leen igual paths.ts y
 * tools/raster.ts, sin arcos.
 *
 *         ├── half − corner ──┤
 *      ╭──────────────────────╮
 *      │                      │   la plaza del cruce (fixtures.ts, PLAZA)
 *      │           ·          │
 *      │                      │
 *      ╰──────────────────────╯
 */
export function roundedSquare(x: number, y: number, half: number, corner: number): string {
  const core = half - corner;
  const pull = corner * QUARTER;
  return draw([
    "M", x - core, y - half,
    "L", x + core, y - half,
    "C", x + core + pull, y - half, x + half, y - core - pull, x + half, y - core,
    "L", x + half, y + core,
    "C", x + half, y + core + pull, x + core + pull, y + half, x + core, y + half,
    "L", x - core, y + half,
    "C", x - core - pull, y + half, x - half, y + core + pull, x - half, y + core,
    "L", x - half, y - core,
    "C", x - half, y - core - pull, x - core - pull, y - half, x - core, y - half,
    "Z",
  ]);
}

/** Matas de pasto: dos trazos cortos en V. */
export const tufts = (list: readonly Point[]): string => list.map(([x, y]) => draw(["M", x - 1.8, y, "l", 1, -2.4, "l", 1, 2.4, "m", 0.9, 0, "l", 0.8, -1.7, "l", 0.8, 1.7])).join("");

/** Piedritas del suelo de la ciudad: puntos sueltos (trazo de punta redonda). */
export const specks = (list: readonly Point[]): string => list.map(([x, y]) => `${draw(["M", x, y])}h.1`).join("");

/**
 * Una mancha de pasto (o de tierra): un óvalo inclinado, hecho con dos arcos.
 * Pesa la tercera parte que un polígono blando y a tamaño de tablero se ve igual.
 */
export function oval([cx, cy]: Point, rx: number, ry: number, tilt = 0): string {
  const angle = (tilt * Math.PI) / 180;
  const dx = Math.cos(angle) * rx;
  const dy = Math.sin(angle) * rx;
  return draw(["M", cx - dx, cy - dy, "a", rx, ry, tilt, 1, 0, dx * 2, dy * 2, "a", rx, ry, tilt, 1, 0, -dx * 2, -dy * 2, "z"]);
}
