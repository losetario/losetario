import { describe, expect, it } from "vitest";
import { VILLAGES } from "./baked";
import { HOUSE_HALF, type Point } from "./fixtures";
import { meepleBox, poseOf } from "./meeple";
import { N, RES } from "../tools/raster";
import { fewHousesOf, housesOf, type House } from "./scenery";
import { allowSlowTests } from "./slow.fixture";
import { anchorOf } from "./spots";
import { CLS, farthest, fillLot, growEvenly, HOUSE_GAP, lotFrom, lotOf, roomOf, sceneOf, settleCity, settleTile, spread, VILLAGE, villageOf, villageQuota, villagesOf, type Box, type Home, type Lot } from "../tools/survey";
import { BASE_TILES, layoutOf, TURNS, type BaseTile, type TileId, type Turn } from "./tiles";

// Vuelve a repartir las aldeas de las 18 losetas con ciudad, giro por giro.
allowSlowTests();

// La aldea: las pocas casas que lleva una ciudad cuando la loseta se ve chica
// (detalle "micro"). Aquí se cuidan sus reglas, loseta por loseta y giro por
// giro, sobre la tabla guardada, que es lo que de verdad se dibuja.
//
//      ╭────────────────────────────╮
//      │  ⌂ ←─4─→ ⌂       ┌───┐     │    entre dos casas           VILLAGE.apart
//      │                  │ ♞ │←4,5→⌂    de la caja de un meeple   VILLAGE.clear
//      │  ⌂               └───┘     │    de la muralla y lo demás  VILLAGE.wall
//      ╰──↑ 1,2 ────────────────────╯    del borde de la loseta    VILLAGE.edge
//
// Las cajas de los meeples se piden como las pide un sitio (anchorOf y
// meepleBox), no como las calcula survey.ts por dentro: lo que se promete es
// que el meeple DIBUJADO no queda encima de una casa.
const CITY_TILES = BASE_TILES.filter((t) => t.cities);
const every = CITY_TILES.flatMap((t) => TURNS.map((turn) => ({ t, turn, name: `${t.id} ${turn}°` })));
const tileOf = (id: string) => BASE_TILES.find((t) => t.id === id)!;
const labelsOf = (id: TileId) => [...new Set(layoutOf(id, 0).flat())].filter((label) => "CRFM".includes(label[0]));

const boxAt = (x: number, y: number, scale: number): Box => ({ left: x - HOUSE_HALF[0] * scale, right: x + HOUSE_HALF[0] * scale, top: y - HOUSE_HALF[1] * scale, bottom: y + HOUSE_HALF[1] * scale });
const houseBox = ([x, y, scale]: House): Box => boxAt(x, y, scale);
/** La caja de una casa del tamaño con que se le busca sitio, antes de crecer. */
const baseBox = ([x, y]: readonly [number, number, ...number[]]): Box => boxAt(x, y, VILLAGE.size);
/** El aire entre dos cajas: lo que las separa en el eje donde están más lejos (negativo si se montan). */
const gapOf = (a: Box, b: Box) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
/** La caja de cada figura que puede ir en la loseta girada: caballeros, ladrones, granjeros y el monje. */
const figuresOf = (t: BaseTile, turn: Turn) =>
  labelsOf(t.id).map((label) => {
    const { x, y, width, height } = meepleBox(anchorOf(t.id, turn, label)!, poseOf(label));
    return { label, box: { left: x, right: x + width, top: y, bottom: y + height } };
  });
/** De qué ciudad (1, 2…) es el suelo en un punto de la loseta girada; 0 si no es de ninguna. */
const cityAt = (scene: ReturnType<typeof sceneOf>, x: number, y: number) => scene.city[Math.floor(y * RES) * N + Math.floor(x * RES)];
/** Una milésima de holgura: 100 − 97,5 no da 2,5 justo en coma flotante. */
const EPS = 1e-6;

/**
 * El aire entre una caja y lo más cercano que no es suelo de ciudad (muralla,
 * torre, puerta, escudo). Se mira celda por celda, sin las sumas ni los
 * redondeos del paquete, y con la misma vara que las otras reglas: el aire
 * por eje entre la caja y el cuadrito de cada celda.
 *
 *        ┌─────────┐
 *        │  casa   │ ←─ aire ─→ ▒▒      ▒ una celda que no es ciudad (media unidad de lado)
 *        └─────────┘
 *
 * Más allá de `reach` no se busca: si no hay nada, responde `reach`.
 */
function wallAirOf(cls: Uint8Array, box: Box, reach: number): number {
  let air = reach;
  for (let j = Math.max(0, Math.floor((box.top - reach) * RES)); j < Math.min(N, Math.ceil((box.bottom + reach) * RES)); j++)
    for (let k = Math.max(0, Math.floor((box.left - reach) * RES)); k < Math.min(N, Math.ceil((box.right + reach) * RES)); k++)
      if (cls[j * N + k] !== CLS.city) air = Math.min(air, gapOf(box, { left: k / RES, right: (k + 1) / RES, top: j / RES, bottom: (j + 1) / RES }));
  return air;
}

/**
 * ¿Puede ir una casa en esta caja? Lo que promete la aldea, armado aquí con
 * las piezas públicas y sin preguntarle a survey.ts: lejos del borde, entera
 * sobre suelo de ciudad con su aire, y fuera del claro de toda figura.
 */
function fitsOf(t: BaseTile, turn: Turn) {
  const { cls } = sceneOf(t, turn);
  const figures = figuresOf(t, turn);
  return (box: Box) =>
    Math.min(box.left, box.top, 100 - box.right, 100 - box.bottom) >= VILLAGE.edge &&
    wallAirOf(cls, box, VILLAGE.wall + 1) >= VILLAGE.wall - EPS &&
    figures.every((figure) => gapOf(box, figure.box) >= VILLAGE.clear);
}

/** Los centros donde se le busca sitio a una casa: los enteros de 3 a 97. */
const CENTERS = Array.from({ length: 95 }, (_, k) => k + 3);
/** Los sitios de una ciudad donde cabe una casa del tamaño de base, además de las cajas que ya están. */
function freeSites(t: BaseTile, turn: Turn, city: number, taken: readonly Box[]): Point[] {
  const fits = fitsOf(t, turn);
  const scene = sceneOf(t, turn);
  const sites: Point[] = [];
  for (const y of CENTERS)
    for (const x of CENTERS) {
      const box = baseBox([x, y]);
      if (cityAt(scene, x, y) === city && fits(box) && taken.every((other) => gapOf(box, other) >= VILLAGE.apart)) sites.push([x, y]);
    }
  return sites;
}
/** El suelo de una ciudad en la loseta girada, en unidades². */
function groundOf(t: BaseTile, turn: Turn, city: number): number {
  const scene = sceneOf(t, turn);
  let cells = 0;
  for (let i = 0; i < scene.cls.length; i++) if (scene.city[i] === city && scene.cls[i] === CLS.city) cells++;
  // La grilla de medir tiene RES×RES celdas por unidad²
  return cells / (RES * RES);
}
/** Las casas de la aldea que caen en una ciudad de la loseta girada. */
const housesIn = (t: BaseTile, turn: Turn, city: number) => fewHousesOf(t, turn).filter(([x, y]) => cityAt(sceneOf(t, turn), x, y) === city);

const WALLS = new Map<string, Float64Array>();
/**
 * A cuánto queda, de cada celda de la loseta girada, lo que no es suelo de
 * ciudad (en unidades). Es la cuenta hecha aquí a mano, sin las pasadas de
 * raster.ts: para cada celda se mira cada columna, lo más cerca que hay algo
 * en esa columna y lo lejos que queda la columna.
 *
 *         columna c
 *            █       lo que no es ciudad, a `up` filas
 *            ·
 *      ●─────┘       distancia² = (c − k)² + up²
 *   celda k
 */
function wallField(t: BaseTile, turn: Turn): Float64Array {
  const key = `${t.id}${turn}`;
  const known = WALLS.get(key);
  if (known) return known;
  const { cls } = sceneOf(t, turn);
  // Por columna: a cuántas filas queda, hacia arriba o hacia abajo, la celda más cercana que no es ciudad
  const up = new Float64Array(N * N);
  for (let k = 0; k < N; k++) {
    let last = -Infinity;
    for (let j = 0; j < N; j++) {
      if (cls[j * N + k] !== CLS.city) last = j;
      up[j * N + k] = j - last;
    }
    last = Infinity;
    for (let j = N - 1; j >= 0; j--) {
      if (cls[j * N + k] !== CLS.city) last = j;
      up[j * N + k] = Math.min(up[j * N + k], last - j);
    }
  }
  const field = new Float64Array(N * N);
  for (let j = 0; j < N; j++)
    for (let k = 0; k < N; k++) {
      let best = Infinity;
      for (let c = 0; c < N; c++) {
        const far = (c - k) * (c - k) + up[j * N + c] * up[j * N + c];
        if (far < best) best = far;
      }
      // La grilla tiene RES celdas por unidad
      field[j * N + k] = Math.sqrt(best) / RES;
    }
  WALLS.set(key, field);
  return field;
}
/**
 * Qué tan sola queda una casa en la loseta girada, según la regla (roomOf),
 * con la muralla y las figuras medidas aquí y no por el reparto. Un punto se
 * mira en la celda donde cae; el borde derecho y el de abajo, en la última.
 */
function roomIn(t: BaseTile, turn: Turn) {
  const field = wallField(t, turn);
  const figures = figuresOf(t, turn).map(({ box }) => box);
  const wallAt = (x: number, y: number) => field[Math.min(N - 1, Math.floor(y * RES)) * N + Math.min(N - 1, Math.floor(x * RES))];
  return { wallAt, figures, room: (box: Box, others: readonly Box[]) => roomOf(box, wallAt, [...figures, ...others]) };
}

describe("la aldea: lo guardado es lo que se dibuja", () => {
  it("fewHousesOf entrega la tabla tal cual (que la tabla esté al día lo cuida baked.test.ts)", () => {
    for (const { t, turn, name } of every) expect(fewHousesOf(t, turn), name).toBe(VILLAGES[t.id]![turn / 90]);
  });

  it("repartir de nuevo da lo mismo: no hay azar suelto ni estado escondido", () => {
    // Una de cada tipo: entera, de banda, de esquina sin casas y de tres lados. El reparto se
    // les pide dos veces a las piezas (lotes recién medidos y settleTile), no a villagesOf,
    // que recuerda lo que ya repartió.
    for (const id of ["C", "G", "O", "S"]) {
      const t = tileOf(id);
      const deal = () => settleTile(TURNS.map((turn) => lotOf(t, turn)), t.cities!.length);
      const first = deal();
      expect(deal(), id).toEqual(first);
      // Y es lo guardado: las mismas casas, del mismo tamaño, en el orden en que se dibujan
      TURNS.forEach((turn, k) => {
        const dealt = [...first[k]].sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).map((home) => [...home.at, home.scale]);
        expect(dealt, `${id} ${turn}°`).toEqual(VILLAGES[id as TileId]![k].map(([x, y, scale]) => [x, y, scale]));
        expect(villageOf(t, turn), `${id} ${turn}°`).toEqual(VILLAGES[id as TileId]![k]);
      });
    }
  });

  it("los cuatro giros se reparten una sola vez por loseta, y la loseta se reconoce por su letra", () => {
    const tile = tileOf("P");
    const first = villagesOf(tile);
    expect(villagesOf(tile)).toBe(first);
    for (const turn of TURNS) expect(villageOf(tile, turn)).toBe(first[turn / 90]);
    // Una copia con la misma letra es la misma loseta, igual que para la escena y los sitios
    expect(villagesOf({ ...tile })).toBe(first);
  });

  it("una loseta sin ciudad no tiene aldea, ni medida ni guardada", () => {
    const plain = BASE_TILES.filter((t) => !t.cities);
    expect(plain.map((t) => t.id)).toEqual(["A", "B", "U", "V", "W", "X"]);
    for (const t of plain) {
      expect(villagesOf(t), t.id).toEqual([[], [], [], []]);
      for (const turn of TURNS) {
        expect(villageOf(t, turn), `${t.id} ${turn}°`).toEqual([]);
        expect(fewHousesOf(t, turn), `${t.id} ${turn}°`).toEqual([]);
      }
    }
  });

  it("una loseta que no está en la tabla tampoco falla: se queda sin casas", () => {
    for (const id of ["Z", "constructor", "__proto__", "toString"]) expect(fewHousesOf({ ...BASE_TILES[2], id: id as TileId }, 0), id).toEqual([]);
  });
});

describe("la aldea: sus reglas, en las 18 losetas con ciudad y en los cuatro giros", () => {
  it("ninguna casa se acerca a la caja de un meeple: ni al caballero ni a un ladrón, un granjero o un monje", () => {
    let pairs = 0;
    let closest = Infinity;
    for (const { t, turn, name } of every) {
      const figures = figuresOf(t, turn);
      // Toda loseta con ciudad tiene por lo menos un caballero que cuidar
      expect(figures.some(({ label }) => label[0] === "C"), name).toBe(true);
      for (const house of fewHousesOf(t, turn))
        for (const { label, box } of figures) {
          const air = gapOf(houseBox(house), box);
          expect(air, `${name}: casa en ${house[0]},${house[1]} y ${label}`).toBeGreaterThanOrEqual(VILLAGE.clear - EPS);
          closest = Math.min(closest, air);
          pairs++;
        }
    }
    // La prueba mira de verdad: cientos de pares casa-figura, y alguna casa quedó cerca del límite
    expect(pairs).toBeGreaterThan(300);
    expect(closest).toBeLessThan(VILLAGE.clear + 1);
  });

  it("cada casa cae entera sobre suelo de ciudad, con su aire: ni muralla, ni torre, ni puerta, ni escudo", () => {
    let [closest, houses] = [Infinity, 0];
    for (const { t, turn, name } of every) {
      const { cls } = sceneOf(t, turn);
      for (const house of fewHousesOf(t, turn)) {
        const air = wallAirOf(cls, houseBox(house), VILLAGE.wall + 5);
        expect(air, `${name}: casa en ${house[0]},${house[1]}`).toBeGreaterThanOrEqual(VILLAGE.wall - EPS);
        closest = Math.min(closest, air);
        houses++;
      }
    }
    // La prueba mira de verdad: todas las casas, y alguna quedó a menos de media unidad del límite.
    // Eran 124 hasta el 2026-12-29: con la envolvente de tools/envelope.ts se movieron los
    // granjeros F3 de la S (a 0°, 90° y 270°; a 90° sube de y = 34 a 33), la caja del granjero le
    // quita sitio a la quinta casa en algún giro, y la S pasó de 5 a 4 por giro (la T, que tiene
    // los mismos granjeros, sigue con 5).
    // Son 132 desde el 2026-12-29 (dibujo 0.4, etapa murallas-y-caminos): la muralla de esquina
    // nueva, recta de esquina a esquina, le deja a la O sitio para 2 casas por giro (antes 0) y a
    // la P para 3 (antes 2). 120 + 4 × 2 + 4 × 1 = 132.
    // Son 148 desde la vuelta de arreglos de esa misma etapa: la muralla de esquina es la misma
    // recta, pero con sus controles en (80, 20) y (20, 80) en vez de (60, 40) y (40, 60). Las
    // torres van a una fracción del recorrido de la curva, así que se corrieron hacia las puntas,
    // y a la M y la N (la esquina en espejo) les quedó sitio para 2 casas por giro (antes 0).
    // 132 + 4 × 2 + 4 × 2 = 148.
    // Son 160 desde la etapa caminos-y-esquina del 2026-12-29: la esquina se abulta hacia el campo
    // (`C90 20 20 90`) y la ciudad de la M, la O y la P gana sitio para una casa más por giro (M de 2
    // a 3, O de 2 a 3, P de 3 a 4); la N se queda en 2. 148 + 4 × 1 + 4 × 1 + 4 × 1 = 160.
    // Siguen siendo 160 tras la etapa piezas (las medidas nuevas de torres, puerta, torre del homenaje,
    // pino e iglesia): la G gana una casa por giro y la R pierde una. 160 + 4 × 1 − 4 × 1 = 160.
    // Son 168 desde la vuelta de arreglos de esa etapa: la R se quedó sin torre del homenaje (con el
    // cono equilátero tapaba la muralla a 180°; se dejó para la etapa de ubicación, que no se la
    // devolvió: con la regla del umbral la R no tiene un punto donde quepa) y en su sitio caben
    // dos casas más por giro (de 3 a 5). 160 + 4 × 2 = 168.
    // Son 188 desde la etapa «ubicación» (docs/bitacora-0.4.md): la muralla mide menos (su pie, de 6,7
    // a 5,6 de la línea) y sus torres van a 1/4 y 3/4 de cada tramo (la M, la N, la Q y la R pasaron
    // de tres a dos; la O y la P ya tenían dos, que se corrieron hacia el medio de la curva).
    // La M, la N, la O, la Q y la S ganan una casa por giro (M 3 → 4, N 2 → 3,
    // O 3 → 4, Q 4 → 5, S 4 → 5); la N gana la suya aunque ahora lleva torre del homenaje.
    // 168 + 5 × 4 = 188.
    expect(houses).toBe(188);
    expect(closest).toBeLessThan(VILLAGE.wall + 0.5);
    // En ese aire cabe la tinta de la casa (medio trazo hacia afuera), igual que en el pueblo
    expect(VILLAGE.wall).toBeGreaterThanOrEqual(HOUSE_GAP);
  });

  it("ninguna casa llega al borde de la loseta", () => {
    for (const { t, turn, name } of every)
      for (const house of fewHousesOf(t, turn)) {
        const { left, top, right, bottom } = houseBox(house);
        expect(Math.min(left, top, 100 - right, 100 - bottom), `${name}: casa en ${house[0]},${house[1]}`).toBeGreaterThanOrEqual(VILLAGE.edge - EPS);
      }
  });

  it("entre dos casas queda aire: no se tocan ni se montan", () => {
    let pairs = 0;
    for (const { t, turn, name } of every) {
      const boxes = fewHousesOf(t, turn).map(houseBox);
      boxes.forEach((box, k) =>
        boxes.slice(k + 1).forEach((other) => {
          expect(gapOf(box, other), name).toBeGreaterThanOrEqual(VILLAGE.apart - EPS);
          pairs++;
        }),
      );
    }
    expect(pairs).toBeGreaterThan(200);
  });

  it("son casas que se ven: ninguna más chica que el tamaño de base (ni una miga), ni más grande que el tope", () => {
    for (const { t, turn, name } of every)
      for (const [x, y, scale, facing] of fewHousesOf(t, turn)) {
        expect(scale, name).toBeGreaterThanOrEqual(VILLAGE.size);
        expect(scale, name).toBeLessThanOrEqual(VILLAGE.grow);
        // Crecen de a 0,05, y su centro cae en un punto entero de la loseta
        expect(Math.abs(scale * 20 - Math.round(scale * 20)), name).toBeLessThan(EPS);
        expect([x, y].every(Number.isInteger), name).toBe(true);
        expect([1, -1], name).toContain(facing);
      }
    expect(VILLAGE.grow).toBeGreaterThan(VILLAGE.size);
  });

  it("miran a los dos lados: ni todas a la izquierda ni todas a la derecha", () => {
    const facings = every.flatMap(({ t, turn }) => fewHousesOf(t, turn).map(([, , , facing]) => facing));
    const right = facings.filter((facing) => facing === 1).length;
    expect(right / facings.length).toBeGreaterThan(0.35);
    expect(right / facings.length).toBeLessThan(0.65);
  });

  it("las reglas son las que se eligieron mirando mesas de verdad", () => {
    // Estos números salieron de comparar a ciegas mesas reales de 36 a 64 px (ver el README,
    // "Detalle"). No son intocables, pero cambiarlos cambia cómo se lee una ciudad de lejos:
    // si los mueves, vuelve a mirar una mesa a 36 px antes de hornear, y actualiza esto.
    expect(VILLAGE).toEqual({ area: 1200, least: 2, size: 1.1, grow: 1.4, clear: 4.5, wall: 1.2, apart: 4, edge: 2.5, step: 1 });
  });

  it("van en el orden en que se dibujan: de la más lejana a la más cercana, y de izquierda a derecha en la misma fila", () => {
    for (const { t, turn, name } of every) {
      const houses = fewHousesOf(t, turn);
      houses.forEach((house, k) => {
        if (!k) return;
        const before = houses[k - 1];
        expect(house[1] > before[1] || (house[1] === before[1] && house[0] > before[0]), `${name}: casa ${k}`).toBe(true);
      });
      // Y toda casa es de alguna ciudad de la loseta
      for (const [x, y] of houses) expect(cityAt(sceneOf(t, turn), x, y), `${name}: casa en ${x},${y}`).toBeGreaterThan(0);
    }
  });
});

describe("la aldea: cuántas casas lleva cada ciudad", () => {
  it("la misma cantidad en los cuatro giros: la loseta no cambia de cara al girarla", () => {
    for (const t of CITY_TILES)
      t.cities!.forEach((_, index) => {
        const counts = TURNS.map((turn) => housesIn(t, turn, index + 1).length);
        expect(new Set(counts).size, `${t.id}, ciudad ${index + 1}: ${counts}`).toBe(1);
      });
  });

  it("nunca una sola: o ninguna, o dos y más", () => {
    for (const t of CITY_TILES) t.cities!.forEach((_, index) => expect(housesIn(t, 0, index + 1).length, `${t.id}, ciudad ${index + 1}`).not.toBe(1));
    expect(VILLAGE.least).toBe(2);
  });

  it("una casa por cada 1200 unidades² de suelo, redondeando", () => {
    expect([0, 599, 600, 1799, 1800, 2999, 3000, 9296].map(villageQuota)).toEqual([0, 0, 1, 1, 2, 2, 3, 8]);
  });

  //   por qué cada ciudad lleva las que lleva:
  //
  //     cuota       llegó a las que le tocan por su suelo
  //     llena       le tocaban más, pero en algún giro no cabe ni una casa más
  //     una sola    le tocaban dos o más, pero en algún giro no caben dos juntas
  //     franja      por su suelo le toca una, y una sola no se pone
  it("ni una de más ni una de menos: cada ciudad llega a su cuota, o hay un giro donde no cabe otra", () => {
    const why: Record<string, string> = {};
    for (const t of CITY_TILES) {
      const reasons = t.cities!.map((_, index) => {
        const city = index + 1;
        const name = `${t.id}, ciudad ${city}`;
        const count = housesIn(t, 0, city).length;
        // La cuota es la del giro que menos suelo midió
        const quota = Math.min(...TURNS.map((turn) => villageQuota(groundOf(t, turn, city))));
        expect(quota, name).toBeGreaterThanOrEqual(1);
        expect(count, name).toBeLessThanOrEqual(quota);
        if (count === quota) return `${count} cuota`;
        if (quota < VILLAGE.least) return `${count} franja`;
        // Las casas de las ciudades anteriores ya estaban cuando se repartió esta, con su tamaño final
        const earlier = (turn: Turn) =>
          fewHousesOf(t, turn)
            .filter(([x, y]) => cityAt(sceneOf(t, turn), x, y) < city)
            .map(houseBox);
        if (count === 0) {
          // No caben dos: hay un giro donde ningún par de sitios queda con su aire
          const full = TURNS.some((turn) => {
            const boxes = freeSites(t, turn, city, earlier(turn)).map(baseBox);
            return !boxes.some((box, k) => boxes.slice(k + 1).some((other) => gapOf(box, other) >= VILLAGE.apart));
          });
          expect(full, `${name}: caben dos en los cuatro giros y no lleva ninguna`).toBe(true);
          return `${count} una sola`;
        }
        // No cabe otra: hay un giro donde, con las casas donde quedaron, no hay sitio para una más
        const full = TURNS.some((turn) => freeSites(t, turn, city, [...earlier(turn), ...housesIn(t, turn, city).map(baseBox)]).length === 0);
        expect(full, `${name}: lleva ${count} de ${quota} y cabe otra en los cuatro giros`).toBe(true);
        return `${count} llena`;
      });
      why[t.id] = reasons.join(" + ");
    }
    // Lo que da el juego base hoy. Si cambias el dibujo de una ciudad o una regla, esto cambia:
    // mira una mesa a 36 px, y actualiza aquí y en el README ("Detalle").
    expect(why).toEqual({
      C: "8 cuota",
      D: "0 franja",
      E: "0 franja",
      F: "0 una sola",
      // G: "3 cuota" hasta el 2026-12-29; con la banda nueva lleva las mismas 3, pero en un giro ya no cabe otra.
      // "4 cuota" desde la etapa piezas: las torres nuevas (fixtures.ts, «El módulo») le dejan sitio a una más
      G: "4 cuota",
      H: "0 franja + 0 franja",
      I: "0 franja + 0 franja",
      J: "0 franja",
      K: "0 franja",
      L: "0 franja",
      // M y N: "0 una sola" hasta la vuelta de arreglos del 2026-12-29; ver la cuenta de 132 → 148 casas.
      // M: "2 llena" hasta la etapa caminos-y-esquina; ver la cuenta de 148 → 160
      // "3 llena" hasta la etapa «ubicación»: la muralla más delgada y dos torres en vez de tres (ver la cuenta de 188)
      M: "4 cuota",
      // "2 llena" hasta la etapa «ubicación» (ver la cuenta de 188)
      N: "3 llena",
      // O y P: "0 una sola" y "2 llena" hasta el 2026-12-29; ver la cuenta de 120 → 132 casas más arriba.
      // Luego "2 llena" y "3 cuota" hasta la etapa caminos-y-esquina; ver la cuenta de 148 → 160
      // "3 llena" hasta la etapa «ubicación» (ver la cuenta de 188)
      O: "4 cuota",
      P: "4 cuota",
      // "4 llena" hasta la etapa «ubicación» (ver la cuenta de 188)
      Q: "5 cuota",
      // R: "4 llena" hasta la etapa piezas; "3 llena" a mitad de ella, con la torre del homenaje más ancha.
      // "5 cuota" desde su vuelta de arreglos: la R ya no lleva torre del homenaje (ver la cuenta de 168)
      R: "5 cuota",
      // S llevaba "5 cuota" hasta el 2026-12-29; ver la cuenta de 124 → 120 casas más arriba
      // y "4 llena" hasta la etapa «ubicación» (ver la cuenta de 188)
      S: "5 cuota",
      T: "5 cuota",
    });
  });

  it("donde la ciudad es una franja que el caballero llena (D, E, H, I, J, K y L) no cabe ni una casa: no hay sitio", () => {
    // No es una regla aparte: es lo que dan el claro del meeple y el tamaño de base. Si un día
    // cambia el dibujo y ahí cabe una casa de verdad, esta prueba se actualiza con gusto.
    const strips = CITY_TILES.filter((t) => t.cities!.every((city) => city.kind === "cap" || city.kind === "twin"));
    expect(strips.map((t) => t.id).join("")).toBe("DEHIJKL");
    for (const t of strips)
      for (const turn of TURNS) {
        expect(fewHousesOf(t, turn), `${t.id} ${turn}°`).toEqual([]);
        t.cities!.forEach((_, index) => expect(freeSites(t, turn, index + 1, []), `${t.id} ${turn}°, ciudad ${index + 1}`).toEqual([]));
      }
  });
});

describe("la aldea: cómo quedan las casas", () => {
  it("crecen hasta donde pueden: una casa bajo el tope no cabe un paso más grande", () => {
    let [stopped, topped] = [0, 0];
    for (const { t, turn, name } of every) {
      const fits = fitsOf(t, turn);
      const scene = sceneOf(t, turn);
      const houses = fewHousesOf(t, turn);
      for (const house of houses) {
        const [x, y, scale] = house;
        if (scale >= VILLAGE.grow - EPS) {
          topped++;
          continue;
        }
        stopped++;
        const bigger = boxAt(x, y, Math.round((scale + 0.05) * 100) / 100);
        // Le estorban las demás casas de su ciudad y las de las ciudades repartidas antes
        const others = houses.filter((other) => other !== house && cityAt(scene, other[0], other[1]) <= cityAt(scene, x, y)).map(houseBox);
        const couldGrow = fits(bigger) && others.every((other) => gapOf(bigger, other) >= VILLAGE.apart);
        expect(couldGrow, `${name}: la casa en ${x},${y} se quedó en ${scale} y cabía más grande`).toBe(false);
      }
    }
    // Hay de las dos: casas que llegaron al tope y casas que se toparon antes con algo
    expect(topped).toBeGreaterThan(15);
    expect(stopped).toBeGreaterThan(60);
  });

  it("quedan repartidas: ninguna estaría más sola en otro sitio", () => {
    //   "más sola" se mira como dice la regla (roomOf): se compara primero la casa más
    //   apretada de cada opción; si empatan, la que sigue, y así. La muralla, las figuras
    //   y los sitios se miden aquí (roomIn, freeSites): no se le pregunta al reparto cómo
    //   los midió él, porque entonces la prueba le daría la razón aunque midiera mal.
    const roomier = (a: number[], b: number[]) => {
      const [x, y] = [[...a].sort((p, q) => p - q), [...b].sort((p, q) => p - q)];
      for (let k = 0; k < x.length; k++) if (Math.abs(x[k] - y[k]) > 1e-9) return x[k] > y[k];
      return false;
    };
    let moves = 0;
    for (const { t, turn, name } of every) {
      const homes = fewHousesOf(t, turn);
      if (!homes.length) continue;
      // Hoy toda loseta con casas tiene una sola ciudad: si eso cambia, esta prueba tiene que mirar ciudad por ciudad
      expect(t.cities, name).toHaveLength(1);
      const { room } = roomIn(t, turn);
      const sites = freeSites(t, turn, 1, []);
      const boxes = homes.map(baseBox);
      const roomsWith = (mine: number, box: Box) => boxes.map((other, k) => room(k === mine ? box : other, boxes.flatMap((b, j) => (j === k ? [] : [j === mine ? box : b]))));
      homes.forEach((home, mine) => {
        const now = roomsWith(mine, boxes[mine]);
        const rest = boxes.filter((_, k) => k !== mine);
        for (const site of sites) {
          const box = baseBox(site);
          if (!rest.every((other) => gapOf(box, other) >= VILLAGE.apart)) continue;
          moves++;
          expect(roomier(roomsWith(mine, box), now), `${name}: la casa en ${home[0]},${home[1]} quedaría más sola en ${site}`).toBe(false);
        }
      });
    }
    expect(moves).toBeGreaterThan(10000);
  });
});

describe("la aldea: para qué sirve", () => {
  it("son menos casas que las del pueblo, en toda loseta y en todo giro", () => {
    for (const { t, turn, name } of every) expect(fewHousesOf(t, turn).length, name).toBeLessThan(housesOf(t, turn).length);
  });

  it("y más grandes: la más chica de la aldea le gana a la más grande del pueblo", () => {
    const village = every.flatMap(({ t, turn }) => fewHousesOf(t, turn).map(([, , scale]) => scale));
    const town = every.flatMap(({ t, turn }) => housesOf(t, turn).map(([, , scale]) => scale));
    expect(village.length).toBeGreaterThan(100);
    // Hasta la etapa «pueblo» del dibujo 0.4 pedía 5 veces más casas en el pueblo (eran 1000 contra
    // 188, 5,32). Desde ahí el pueblo sale de su regla y lleva 868 (4,62 veces la aldea, que no
    // cambió): el tope pasa a 4,5. En la etapa «pueblo-2» el pueblo sale de una cuota por área y
    // lleva 752 (4,00 veces la aldea, que sigue en 188): el tope pasa a 3,9. Al pedir que lo que
    // se pinta de dos casas no se toque (revisión de «pueblo-2») quedan 744 (3,96): el tope no cambia.
    // Desde «pueblo-montado» las casas del pueblo pueden montarse y son 864 (4,60 veces la aldea, que
    // no cambió): el tope se pega al peor caso nuevo, a la décima de abajo, de 3,9 a 4,5.
    expect(town.length).toBeGreaterThan(village.length * 4.5);
    expect(Math.min(...village)).toBeGreaterThan(Math.max(...town));
  });
});

// ── Las piezas del reparto, una por una, sobre un terreno de mentira ──
//
// Un cuadrado abierto de 100×100, sin muralla ni figuras, con los sitios en
// una sola fila (y = 50). Ahí las cuentas se pueden hacer a mano: una casa del
// tamaño de base mide 16,5 de ancho, así que dos casas de la fila necesitan
// sus centros a 20,5 o más (16,5 + 4 de aire).
//
//      0        25                  75        100
//      ║         ⌂ ←───── 33,5 ─────→ ⌂         ║
//      ║←─16,75─→                     ←─16,75──→║     el borde cuenta doble: 33,5
describe("la aldea: las piezas del reparto", () => {
  const row = (from: number, to: number): Point[] => Array.from({ length: to - from + 1 }, (_, k): Point => [from + k, 50]);
  const inTile = (box: Box) => Math.min(box.left, box.top, 100 - box.right, 100 - box.bottom) >= 0;
  const open = (sites: readonly Point[], quota = 9): Lot => ({ stands: inTile, room: (box, others) => roomOf(box, () => 999, others), sites: [sites], quota: [quota] });
  const byX = (homes: readonly Point[]) => [...homes].sort((a, b) => a[0] - b[0]);

  describe("roomOf: qué tan sola queda una casa", () => {
    const box: Box = { left: 10, right: 26.5, top: 40, bottom: 52.32 };
    const far = () => 999;

    it("el borde de la loseta cuenta doble, por el lado que quede más cerca", () => {
      expect(roomOf(box, far, [])).toBe(20);
      expect(roomOf({ left: 40, right: 56.5, top: 3, bottom: 15.32 }, far, [])).toBe(6);
      expect(roomOf({ left: 80, right: 96.5, top: 40, bottom: 52.32 }, far, [])).toBe(7);
      expect(roomOf({ left: 40, right: 56.5, top: 85.68, bottom: 98 }, far, [])).toBe(4);
    });

    it("la muralla cuenta por donde esté más cerca: se mira en las cuatro esquinas y en el medio de los cuatro lados", () => {
      const probes: Point[] = [];
      roomOf(box, (x, y) => (probes.push([x, y]), 999), []);
      expect(probes).toHaveLength(8);
      expect(new Set(probes.map(String)).size).toBe(8);
      for (const x of [box.left, box.right]) for (const y of [box.top, box.bottom]) expect(probes.map(String)).toContain(String([x, y]));
      // Una muralla a 3 de uno solo de esos puntos basta para que la casa quede a 3
      for (const [px, py] of probes) expect(roomOf(box, (x, y) => (x === px && y === py ? 3 : 999), [])).toBe(3);
    });

    it("otra casa o una figura cuentan por el aire que dejan; si se montan, sale negativo", () => {
      expect(roomOf(box, far, [{ left: 29, right: 45, top: 40, bottom: 52 }])).toBe(2.5);
      const below: Box = { left: 10, right: 26, top: 56, bottom: 66 };
      expect(roomOf(box, far, [{ left: 60, right: 70, top: 40, bottom: 52 }, below])).toBeCloseTo(3.68, 10);
      expect(roomOf(box, far, [{ left: 20, right: 40, top: 45, bottom: 60 }])).toBe(-6.5);
    });
  });

  describe("fillLot: cuántas casas caben", () => {
    it("llena la fila de punta a punta, y no pasa del tope que se le pide", () => {
      expect(fillLot(row(10, 90), [], 9)).toEqual([
        [10, 50],
        [31, 50],
        [52, 50],
        [73, 50],
      ]);
      expect(fillLot(row(10, 90), [], 2)).toHaveLength(2);
      expect(fillLot(row(10, 90), [], 0)).toEqual([]);
      expect(fillLot([], [], 3)).toEqual([]);
    });

    it("respeta lo que ya está: una caja en el medio deja menos lugar", () => {
      // La caja ocupa de 30 a 70: a cada lado queda lugar para una sola casa, con sus 4 de aire
      const block: Box = { left: 30, right: 70, top: 40, bottom: 60 };
      expect(fillLot(row(10, 90), [block], 9)).toEqual([
        [10, 50],
        [83, 50],
      ]);
      // Y si la caja está en otra fila, no estorba
      expect(fillLot(row(10, 90), [{ left: 30, right: 70, top: 70, bottom: 90 }], 9)).toHaveLength(4);
    });

    //      ⌂ X           el barrido de arriba abajo parte por X, que les estorba
    //   ⌂ L   ⌂ R        a las otras dos; el de abajo arriba toma L y después R
    it("prueba los ocho barridos y se queda con el que más mete", () => {
      const sites: Point[] = [
        [30, 10],
        [15, 14],
        [45, 14],
      ];
      expect(byX(fillLot(sites, [], 9))).toEqual([
        [15, 14],
        [45, 14],
      ]);
      // Con tope 1 se queda con la primera que encuentra el primer barrido
      expect(fillLot(sites, [], 1)).toEqual([[30, 10]]);
    });

    it("si caben dos, las encuentra: es lo que decide si una ciudad lleva casas", () => {
      // Dos casas separadas solo a lo alto, con otras dos en el medio que les estorban a ambas
      const tall: Point[] = [
        [50, 20],
        [52, 28],
        [48, 30],
        [50, 37],
      ];
      expect(fillLot(tall, [], 9)).toHaveLength(2);
      // Y lo mismo acostado: separadas solo a lo ancho
      const wide: Point[] = [
        [20, 50],
        [30, 52],
        [32, 48],
        [41, 50],
      ];
      expect(fillLot(wide, [], 9)).toHaveLength(2);
    });
  });

  describe("farthest: de un plan, las más separadas", () => {
    //      10                 50                 90
    //      ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂        el plan: toda la fila
    //            17           50           83
    //            ⌂ ←─ 16,5 ─→ ⌂ ←─ 16,5 ─→ ⌂               las tres que quedan
    it("parte por la que queda más sola, y cada una que sigue cuenta a las que ya eligió", () => {
      // La del medio es la más lejana a los bordes; las otras dos quedan a 16,5 de ella y a 17,5 (8,75 × 2) del borde
      expect(farthest(open(row(10, 90)), row(10, 90), 3, [])).toEqual([
        [50, 50],
        [17, 50],
        [83, 50],
      ]);
      // Con una sola, la del medio
      expect(farthest(open(row(10, 90)), row(10, 90), 1, [])).toEqual([[50, 50]]);
    });

    it("se aleja de las cajas que ya están", () => {
      // Una caja ocupa la izquierda hasta 30: lo más solo queda a 35,75 de ella y a 17,75 del borde derecho,
      // que cuenta doble (35,5): ese es el límite
      const block: Box = { left: 0, right: 30, top: 40, bottom: 60 };
      expect(farthest(open(row(10, 90)), row(10, 90), 1, [block])).toEqual([[74, 50]]);
    });

    it("no inventa sitios: con menos sitios que casas se queda con todos, y sin sitios o sin casas, con ninguno", () => {
      expect(byX(farthest(open(row(10, 12)), row(10, 12), 9, []))).toEqual(row(10, 12));
      expect(farthest(open(row(10, 90)), row(10, 90), 0, [])).toEqual([]);
      expect(farthest(open([]), [], 2, [])).toEqual([]);
    });
  });

  describe("spread: separar las casas", () => {
    it("dos casas juntas en un rincón terminan a un cuarto y a tres cuartos de la fila", () => {
      const lot = open(row(10, 90));
      const homes: Point[] = [
        [12, 50],
        [34, 50],
      ];
      expect(byX(spread(lot, lot.sites[0], homes, []))).toEqual([
        [25, 50],
        [75, 50],
      ]);
      // La lista que se le pasó queda como estaba
      expect(homes).toEqual([
        [12, 50],
        [34, 50],
      ]);
    });

    it("si ya están lo mejor repartidas, no las mueve", () => {
      const lot = open(row(10, 90));
      const homes: Point[] = [
        [25, 50],
        [75, 50],
      ];
      expect(spread(lot, lot.sites[0], homes, [])).toEqual(homes);
      expect(spread(lot, lot.sites[0], [], [])).toEqual([]);
    });

    it("respeta lo que ya está: nunca deja una casa a menos de 4 de una caja ajena", () => {
      const block: Box = { left: 45, right: 55, top: 40, bottom: 60 };
      const lot: Lot = { ...open(row(10, 90)), room: (box, others) => roomOf(box, () => 999, [block, ...others]) };
      const start: Point[] = [
        [12, 50],
        [80, 50],
      ];
      const homes = byX(spread(lot, lot.sites[0], start, [block]));
      for (const home of homes) expect(gapOf(baseBox(home), block)).toBeGreaterThanOrEqual(VILLAGE.apart);
      // Una a cada lado de la caja, a la misma distancia de ella
      expect(homes[0][0] + homes[1][0]).toBe(100);
      expect(homes[0][0]).toBeLessThan(45);
    });
  });

  describe("settleCity: cuántas van y dónde, en los cuatro giros", () => {
    const wide = open(row(10, 90));
    const none: Box[][] = [[], [], [], []];

    it("con lugar de sobra, van las de la cuota, repartidas", () => {
      const plan: Point[] = [
        [10, 50],
        [31, 50],
        [52, 50],
        [73, 50],
      ];
      const homes = settleCity([wide, wide, wide, wide], 0, none, [plan, plan, plan, plan], 2);
      expect(homes).toHaveLength(4);
      for (const turn of homes)
        expect(byX(turn)).toEqual([
          [25, 50],
          [75, 50],
        ]);
    });

    it("manda el giro más apretado: si en uno caben dos, van dos en los cuatro", () => {
      const narrow = open(row(10, 40));
      const lots = [wide, wide, narrow, wide];
      const plans = lots.map((lot) => fillLot(lot.sites[0], [], 4));
      expect(plans.map((plan) => plan.length)).toEqual([4, 4, 2, 4]);
      const homes = settleCity(lots, 0, none, plans, 4);
      expect(homes.map((turn) => turn.length)).toEqual([2, 2, 2, 2]);
      // En el giro apretado la de la izquierda no se pega al borde: el borde cuenta doble
      expect(byX(homes[2])).toEqual([
        [13, 50],
        [40, 50],
      ]);
    });

    it("si al separarlas se abre lugar para otra en los cuatro giros, la suma: hasta la cuota", () => {
      // El plan trae una sola casa por giro, pero en la fila caben tres
      const plan: Point[] = [[50, 50]];
      const homes = settleCity([wide, wide, wide, wide], 0, none, [plan, plan, plan, plan], 3);
      for (const turn of homes)
        expect(byX(turn)).toEqual([
          [17, 50],
          [50, 50],
          [83, 50],
        ]);
    });

    it("y se detiene cuando en algún giro ya no cabe otra, aunque no llegue a la cuota", () => {
      const plan: Point[] = [[50, 50]];
      const homes = settleCity([wide, wide, wide, wide], 0, none, [plan, plan, plan, plan], 9);
      // Bien repartidas quedan tres, y entre ellas no entra otra
      expect(homes.map((turn) => turn.length)).toEqual([3, 3, 3, 3]);
      for (const turn of homes) expect(fillLot(wide.sites[0], turn.map(baseBox), 1)).toEqual([]);
    });

    it("sin sitios, o sin cuota, no va ninguna", () => {
      const empty = open([]);
      expect(settleCity([empty, empty, empty, empty], 0, none, [[], [], [], []], 3)).toEqual([[], [], [], []]);
      expect(settleCity([wide, wide, empty, wide], 0, none, [[], [], [], []], 3)).toEqual([[], [], [], []]);
      const plan: Point[] = [[50, 50]];
      expect(settleCity([wide, wide, wide, wide], 0, none, [plan, plan, plan, plan], 0)).toEqual([[], [], [], []]);
    });

    it("respeta las casas de la ciudad anterior, giro por giro", () => {
      const block: Box = { left: 45, right: 55, top: 40, bottom: 60 };
      const taken = [[block], [], [], []];
      const plans = taken.map((boxes) => fillLot(wide.sites[0], boxes, 2));
      const homes = settleCity([wide, wide, wide, wide], 0, taken, plans, 2);
      expect(homes.map((turn) => turn.length)).toEqual([2, 2, 2, 2]);
      for (const home of homes[0]) expect(gapOf(baseBox(home), block)).toBeGreaterThanOrEqual(VILLAGE.apart);
    });

    //           ┌──────────┐
    //           │ la ajena │                          una casa de la otra ciudad, arriba a la izquierda
    //           └──────────┘
    //      ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂      los sitios: toda la fila
    //      10        31        52                     el plan trae tres, y van dos
    //                             59           86     las dos se van lejos de la ajena
    it("ya al elegir por cuáles partir cuenta las casas de la otra ciudad: ninguna queda justo debajo de la ajena", () => {
      const block: Box = { left: 16, right: 40, top: 20, bottom: 38 };
      // En los otros tres giros caben dos casas: van dos en los cuatro
      const narrow = open(row(10, 40));
      const lots = [wide, narrow, narrow, narrow];
      const taken = [[block], [], [], []];
      const plans = lots.map((lot, k) => fillLot(lot.sites[0], taken[k], 3));
      expect(plans.map((plan) => plan.map(([x]) => x))).toEqual([[10, 31, 52], [10, 31], [10, 31], [10, 31]]);
      const [homes] = settleCity(lots, 0, taken, plans, 3);
      // Quedan a 10,5 una de otra y a 10,75 de la ajena. Si al elegir no se la contara, partiría por la de 52 (la que
      // más lejos queda de los bordes) y seguiría con la de 31, justo debajo de la ajena (a 5,84); al separarlas, la
      // de 31 se quedaría ahí y la otra se iría a 77
      expect(byX(homes)).toEqual([
        [59, 50],
        [86, 50],
      ]);
      for (const home of homes) expect(gapOf(baseBox(home), block)).toBeGreaterThan(10);
    });

    //              ┌─────────────────────────────┐
    //              │           la ajena          │      una casa de la otra ciudad, justo encima de la fila
    //              └─────────────────────────────┘
    //      ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂ ⌂                 los sitios: una fila corta, de 10 a 40
    //      10                                           debajo de la ajena no cabe ninguna: solo queda la de 10
    it("al sumar otra casa también cuenta las de la otra ciudad: si por ella no cabe en un giro, no la suma en ninguno", () => {
      const narrow = open(row(10, 40));
      // La ajena pasa a 1,84 por encima de la fila y empieza en 23: la casa de 10 queda a 4,75 de ella, y la de 11 ya no cabe
      const block: Box = { left: 23, right: 60, top: 30, bottom: 42 };
      const lots = [narrow, narrow, narrow, narrow];
      const taken = [[block], [], [], []];
      const plans = lots.map((lot, k) => fillLot(lot.sites[0], taken[k], 2));
      expect(plans.map((plan) => plan.map(([x]) => x))).toEqual([[10], [10, 31], [10, 31], [10, 31]]);
      const homes = settleCity(lots, 0, taken, plans, 2);
      // En los otros tres giros cabría una segunda, pero en este no: va una en los cuatro. Si al buscar la que se
      // suma no se contara la ajena, entraría una en 31, justo debajo de ella (a 1,84), y quedarían dos por giro
      expect(homes).toEqual([[[10, 50]], [[40, 50]], [[40, 50]], [[40, 50]]]);
      for (const home of homes[0]) expect(gapOf(baseBox(home), block)).toBeGreaterThanOrEqual(VILLAGE.apart);
    });
  });

  describe("growEvenly: crecer parejo", () => {
    it("una casa sola crece hasta el tope, y no más", () => {
      expect(growEvenly(open([]), [[50, 50]], [])).toEqual([VILLAGE.grow]);
      expect(growEvenly(open([]), [], [])).toEqual([]);
    });

    it("dos vecinas crecen de a un paso cada una: nunca se llevan más de un paso", () => {
      // Centros a 23: con las dos a 1,25 quedan a 4,25 una de otra; un paso más de cualquiera y quedarían a menos de 4
      const even: Point[] = [
        [25, 50],
        [48, 50],
      ];
      expect(growEvenly(open([]), even, [])).toEqual([1.25, 1.25]);
      // Centros a 21: queda lugar para un solo paso, y se lo lleva la primera
      const tight: Point[] = [
        [25, 50],
        [46, 50],
      ];
      expect(growEvenly(open([]), tight, [])).toEqual([1.15, 1.1]);
    });

    it("la que se topa con algo se queda, y las demás siguen", () => {
      // Las dos primeras ya están a 4 justos una de otra: no crecen. La tercera está lejos y llega al tope
      const homes: Point[] = [
        [20, 50],
        [40.5, 50],
        [80, 50],
      ];
      expect(growEvenly(open([]), homes, [])).toEqual([1.1, 1.1, 1.4]);
    });

    it("no crece hacia donde no puede pararse, ni contra una caja ajena", () => {
      const fenced: Lot = { ...open([]), stands: (box) => box.right <= 60 };
      expect(growEvenly(fenced, [[50, 50]], [])).toEqual([1.3]);
      expect(growEvenly(open([]), [[50, 50]], [{ left: 62, right: 70, top: 40, bottom: 60 }])).toEqual([1.1]);
      expect(growEvenly(open([]), [[50, 50]], [{ left: 63.5, right: 70, top: 40, bottom: 60 }])).toEqual([1.25]);
    });
  });

  describe("lotOf: lo que se mide de una loseta girada", () => {
    it("la cuota de cada ciudad sale de su suelo, y los sitios son los de esa ciudad", () => {
      // Una loseta de cada forma de ciudad: entera, tapa, banda, dos tapas, gemelas, esquina, esquina con camino y de tres lados
      for (const id of ["C", "D", "G", "H", "I", "N", "P", "S"])
        for (const turn of TURNS) {
          const t = tileOf(id);
          const name = `${id} ${turn}°`;
          const lot = lotOf(t, turn);
          expect(lot.quota, name).toEqual(t.cities!.map((_, index) => villageQuota(groundOf(t, turn, index + 1))));
          expect(lot.sites, name).toHaveLength(t.cities!.length);
          // Los mismos sitios que se encuentran aquí con las piezas públicas, y en el mismo orden
          lot.sites.forEach((sites, index) => expect(sites, `${name}, ciudad ${index + 1}`).toEqual(freeSites(t, turn, index + 1, [])));
        }
    });

    it("no deja parar una casa en el borde, sobre la muralla ni en el claro del caballero", () => {
      const t = tileOf("C");
      const lot = lotOf(t, 0);
      const knight = figuresOf(t, 0).find(({ label }) => label[0] === "C")!.box;
      const [x, y] = lot.sites[0][0];
      expect(lot.stands(baseBox([x, y]))).toBe(true);
      expect(lot.stands(baseBox([9, y]))).toBe(false);
      expect(lot.stands(baseBox([x, 7]))).toBe(false);
      expect(lot.stands(baseBox([92, y]))).toBe(false);
      expect(lot.stands(baseBox([x, 93]))).toBe(false);
      expect(lot.stands(baseBox([(knight.left + knight.right) / 2, (knight.top + knight.bottom) / 2]))).toBe(false);
      // En la G hay muralla arriba y abajo: una casa a caballo de ella no se para
      const band = lotOf(tileOf("G"), 0);
      const [bx, by] = band.sites[0][0];
      expect(band.stands(baseBox([bx, by]))).toBe(true);
      expect([10, 90].some((edge) => band.stands(baseBox([bx, edge])))).toBe(false);
    });

    it("lo sola que queda una casa cuenta las figuras de la loseta y las casas que se le digan", () => {
      const t = tileOf("C");
      const lot = lotOf(t, 0);
      const knight = figuresOf(t, 0).find(({ label }) => label[0] === "C")!.box;
      const home = baseBox(lot.sites[0][0]);
      const alone = lot.room(home, []);
      expect(alone).toBeLessThanOrEqual(gapOf(home, knight));
      const near: Box = { left: home.right + 1, right: home.right + 9, top: home.top, bottom: home.bottom };
      expect(lot.room(home, [near])).toBe(Math.min(alone, 1));
    });

    //   lo más cercano a una casa puede ser la muralla, el borde de la loseta o la caja
    //   de una figura. En cada sitio manda una de las tres:
    //
    //      ║muralla║ ←a→ ⌂ ←b→ ┌♞┐         si a es lo menor, manda la muralla;
    //                    ↕ c               si b, la figura; si 2·c, el borde
    //      ══════ borde ══════
    it("lo sola que queda una casa es lo que dice la regla, medida aquí por otro camino: en unidades de loseta y contando la muralla, el borde y las figuras", () => {
      const leads = { wall: 0, edge: 0, figure: 0 };
      for (const [id, turn] of [["C", 0], ["G", 90], ["P", 180], ["S", 270]] as const) {
        const t = tileOf(id);
        const lot = lotOf(t, turn);
        const { wallAt, figures, room } = roomIn(t, turn);
        expect(lot.sites[0].length, `${id} ${turn}°`).toBeGreaterThan(50);
        for (const site of lot.sites[0]) {
          const box = baseBox(site);
          expect(lot.room(box, []), `${id} ${turn}°, sitio ${site}`).toBeCloseTo(room(box, []), 9);
          // Quién manda en este sitio: la figura, la muralla o el borde
          const edge = roomOf(box, () => Infinity, []);
          const walled = roomOf(box, wallAt, []);
          const figure = Math.min(...figures.map((other) => gapOf(box, other)));
          leads[figure < walled ? "figure" : walled < edge ? "wall" : "edge"]++;
        }
      }
      // Las tres mandan en muchos sitios: si el reparto dejara de contar una, o la midiera en otra escala, aquí se nota
      expect(leads.wall).toBeGreaterThan(500);
      expect(leads.edge).toBeGreaterThan(500);
      expect(leads.figure).toBeGreaterThan(500);
    });
  });

  // En el juego base ninguna loseta tiene dos ciudades con casas (la H y la I
  // son dos franjas angostas). Para que el día que llegue una no se mezclen,
  // se prueba con un suelo pintado a mano: dos ciudades y pasto al medio.
  //
  //      ┌──────────┬───┬──────────┐
  //      │ ciudad 1 │   │ ciudad 2 │
  //      │  0 a 45  │   │ 55 a 100 │
  //      └──────────┴───┴──────────┘
  describe("lotFrom: un suelo con dos ciudades", () => {
    const twin = () => {
      const cls = new Uint8Array(N * N).fill(CLS.grass);
      const city = new Uint8Array(N * N);
      const paint = (from: number, to: number, index: number) => {
        for (let y = 0; y < N; y++)
          for (let x = from * RES; x < to * RES; x++) {
            cls[y * N + x] = CLS.city;
            city[y * N + x] = index;
          }
      };
      paint(0, 45, 1);
      paint(55, 100, 2);
      return { cls, city };
    };

    it("cada sitio queda en la lista de su ciudad, y cada ciudad con la cuota de su propio suelo", () => {
      const lot = lotFrom(twin(), [], 2);
      expect(lot.sites).toHaveLength(2);
      expect(lot.sites[0].length).toBeGreaterThan(100);
      expect(lot.sites[1].length).toBe(lot.sites[0].length);
      expect(lot.sites[0].every(([x]) => x < 45)).toBe(true);
      expect(lot.sites[1].every(([x]) => x > 55)).toBe(true);
      // 45 × 100 unidades² cada una
      expect(lot.quota).toEqual([villageQuota(4500), villageQuota(4500)]);
      expect(lot.quota).toEqual([4, 4]);
    });

    it("una ciudad más chica lleva menos, y un suelo sin ciudad no tiene sitios", () => {
      const ground = twin();
      // A la ciudad 2 se le deja solo la franja de arriba: 45 × 30
      for (let y = 30 * RES; y < N; y++) for (let x = 55 * RES; x < N; x++) ground.cls[y * N + x] = CLS.grass;
      const lot = lotFrom(ground, [], 2);
      expect(lot.quota).toEqual([4, villageQuota(1350)]);
      expect(lot.sites[1].every(([x, y]) => x > 55 && y < 30)).toBe(true);
      expect(lot.sites[1].length).toBeGreaterThan(0);
      const bare = lotFrom({ cls: new Uint8Array(N * N).fill(CLS.grass), city: new Uint8Array(N * N) }, [], 1);
      expect(bare.sites).toEqual([[]]);
      expect(bare.quota).toEqual([0]);
    });

    it("alrededor de la caja de una figura no hay sitios, y lejos de ella sí", () => {
      const figure: Box = { left: 15, right: 30, top: 40, bottom: 60 };
      const free = lotFrom(twin(), [], 2);
      const lot = lotFrom(twin(), [figure], 2);
      expect(lot.sites[0].length).toBeLessThan(free.sites[0].length);
      for (const at of lot.sites[0]) expect(gapOf(baseBox(at), figure)).toBeGreaterThanOrEqual(VILLAGE.clear);
      // La figura está en la ciudad 1: a la 2 no le quita nada
      expect(lot.sites[1]).toEqual(free.sites[1]);
    });

    //             ▒           una celda que no es ciudad, de 32 a 32,5
    //             ↓ 1,06
    //        ┌───────────┐
    //        │  la casa  │   arriba llega a 33,56
    //        └───────────┘
    it("el aire hasta lo que no es ciudad se asegura entero: basta que la casa con su aire tape media celda", () => {
      const withPeg = (row: number) => {
        const cls = new Uint8Array(N * N).fill(CLS.city);
        cls[row * N + 38] = CLS.shield;
        return lotFrom({ cls, city: new Uint8Array(N * N).fill(1) }, [], 1);
      };
      // La casa de la S a 0° que quedaba a 1,06 del escudo
      const box = boxAt(24, 40, 1.15);
      expect(box.top).toBeCloseTo(33.56, 9);
      // Con su aire de 1,2 alcanza a tapar la celda entre 32,36 y 32,5: no puede ir
      expect(withPeg(64).stands(box)).toBe(false);
      // Con la celda una fila más arriba (de 31,5 a 32) queda a 1,56: ahí sí
      expect(withPeg(63).stands(box)).toBe(true);
      // Y un paso más chica (1,1) queda a 1,34 de la celda de antes: también
      expect(withPeg(64).stands(boxAt(24, 40, 1.1))).toBe(true);
      // El aire es el de la regla, ni más ni menos: una caja a 1,19 de la celda no puede ir, y a 1,21 sí
      const under = (top: number): Box => ({ left: 16, right: 32, top, bottom: 46 });
      expect(VILLAGE.wall).toBe(1.2);
      expect(withPeg(64).stands(under(33.69))).toBe(false);
      expect(withPeg(64).stands(under(33.71))).toBe(true);
    });
  });

  describe("settleTile: todas las ciudades de la loseta", () => {
    const boxOf = (home: Home) => boxAt(home.at[0], home.at[1], home.scale);
    // Dos ciudades en la misma fila, una al lado de la otra, cada una con sus sitios y su cuota
    const pair = (left: readonly Point[], right: readonly Point[], quota: readonly number[]): Lot => ({ stands: inTile, room: (box, others) => roomOf(box, () => 999, others), sites: [left, right], quota });

    it("la segunda ciudad respeta las casas de la primera: entre todas queda el aire de siempre", () => {
      const lot = pair(row(10, 40), row(55, 90), [2, 2]);
      const turns = settleTile([lot, lot, lot, lot], 2);
      expect(turns).toHaveLength(4);
      for (const homes of turns) {
        expect(homes).toHaveLength(4);
        // Las dos primeras son de la ciudad 1 y las otras dos de la 2
        expect(homes.map((home) => home.at[0] < 50)).toEqual([true, true, false, false]);
        homes.forEach((a, i) => homes.forEach((b, j) => i < j && expect(gapOf(boxOf(a), boxOf(b)), `${a.at} y ${b.at}`).toBeGreaterThanOrEqual(VILLAGE.apart - EPS)));
        for (const home of homes) expect(inTile(boxOf(home))).toBe(true);
      }
      // Sin la primera ciudad, la segunda se habría puesto más a la izquierda: aquí tuvo que correrse
      const alone = settleTile([pair([], row(55, 90), [0, 2])], 2)[0];
      expect(Math.min(...alone.map((home) => home.at[0]))).toBeLessThan(Math.min(...turns[0].slice(2).map((home) => home.at[0])));
    });

    //      ciudad 1: sitios de 10 a 45        ciudad 2: sitios de 50 a 90
    //      ⌂ 15                  ⌂ 45  ←4,25→  ⌂ 68        ⌂ 89
    it("ni con las dos ciudades pegadas se montan: el plan de la segunda ya cuenta las casas de la primera", () => {
      const lot = pair(row(10, 45), row(50, 90), [2, 3]);
      const [homes] = settleTile([lot], 2);
      // A la segunda le tocan tres, pero con la primera ya puesta caben dos
      expect(homes.map((home) => [home.at[0], home.scale])).toEqual([
        [45, 1.4],
        [15, 1.4],
        [89, 1.15],
        [68, 1.1],
      ]);
      homes.forEach((a, i) => homes.forEach((b, j) => i < j && expect(gapOf(boxOf(a), boxOf(b)), `${a.at} y ${b.at}`).toBeGreaterThanOrEqual(VILLAGE.apart - EPS)));
      for (const home of homes) expect(inTile(boxOf(home))).toBe(true);
    });

    //      ciudad 1            ciudad 2
    //      ⌂        ⌂ ←4,25→ ⌂ ←──── 8,5 ────→ ⌂
    //                        63                88
    it("y tampoco crece contra ellas: la casa que quedó a 4,25 de la ciudad vecina se queda del tamaño de base", () => {
      const lot = pair(row(10, 40), [[63, 50], [88, 50], [89, 50], [90, 50]], [2, 2]);
      const [homes] = settleTile([lot], 2);
      expect(homes).toHaveLength(4);
      const scaleAt = (x: number) => homes.find((home) => home.at[0] === x)?.scale;
      // La 63 no tiene para dónde crecer; su compañera sí, hacia el borde
      expect(scaleAt(63)).toBe(VILLAGE.size);
      expect(scaleAt(88)).toBe(VILLAGE.grow);
      homes.forEach((a, i) => homes.forEach((b, j) => i < j && expect(gapOf(boxOf(a), boxOf(b)), `${a.at} y ${b.at}`).toBeGreaterThanOrEqual(VILLAGE.apart - EPS)));
    });

    it("cada ciudad con su cuota, y la que no llega a dos casas queda sin ninguna en los cuatro giros", () => {
      const roomy = pair(row(10, 40), row(55, 90), [2, 2]);
      // En un giro, a la ciudad 2 le cabe una sola
      const tight = pair(row(10, 40), row(80, 90), [2, 2]);
      const turns = settleTile([roomy, roomy, tight, roomy], 2);
      for (const homes of turns) {
        expect(homes).toHaveLength(2);
        expect(homes.every((home) => home.at[0] < 50)).toBe(true);
      }
      // Y si la cuota es de una sola, tampoco: nunca una sola
      expect(settleTile([roomy, roomy, roomy, roomy].map((lot) => ({ ...lot, quota: [1, 2] })), 2).map((homes) => homes.every((home) => home.at[0] > 50) && homes.length)).toEqual([2, 2, 2, 2]);
    });

    it("las casas salen crecidas, y sin lotes o sin ciudades no hay casas", () => {
      const lot = pair(row(10, 40), [], [2, 0]);
      const [homes] = settleTile([lot], 2);
      expect(homes).toHaveLength(2);
      for (const home of homes) expect(home.scale).toBeGreaterThan(VILLAGE.size);
      expect(settleTile([lot, lot], 0)).toEqual([[], []]);
      expect(settleTile([], 2)).toEqual([]);
    });
  });
});
