import { describe, expect, it } from "vitest";
import { BUSH, bushesOf, bushHalf, FARM_FOOTPRINT, FARM_ROOM, farmable, hasHamlet, roadSteps, LAND, LAND_SCALES, landHalf, landscapeAt, landShare, mulberry32, placeLandscape, seedOf, shuffled, type FieldLand, capTowers, curvePoint, farmOf, FRAME_GAP, GATEHOUSE, gateOf, gateTowersOf, hamletOf, hasGate, HOUSE_HALF, hubOf, KEEP, KEEP_CELLS, keepOf, PINE, PINE_HALF, pinesOf, postsAlong, shieldAt, SIDE_TURN, STEP, TOWER, towersClash, towersOf, turnPoint, TWIN_MEET, turnProp, WALL, wallOf, wallsOf } from "./fixtures";
import { flatten, turnPath } from "./paths";
import { CLS, sceneOf } from "../tools/survey";
import { N, RES } from "../tools/raster";
import { BASE_TILES, capWall, CAP_DEPTH, CORNER_WALL, GATE, layoutOf, TURNS, TWIN_WALL } from "./tiles";

const tile = (id: string) => BASE_TILES.find((t) => t.id === id)!;

describe("fixtures: las piezas salen del módulo de la casa (R6 del brief)", () => {
  //   Un paso a lo ancho es un cuarto del medio ancho de la casa (H = 1,875) y
  //   uno a lo alto, un cuarto de su medio alto (V = 1,4). Toda medida de una
  //   pieza es un número entero de pasos, salvo las dos que la bitácora del
  //   dibujo 0.4 anota con su razón (sección «piezas»): el ancho de una almena
  //   de la puerta (el bloque partido en cinco) y el medio ancho del tronco del
  //   pino (el tronco mide un paso; su mitad, medio).
  const whole = (value: number, step: number) => Math.abs(value / step - Math.round(value / step)) < 1e-9;

  it("el paso es un cuarto de la media casa", () => {
    expect(STEP).toEqual({ x: HOUSE_HALF[0] / 4, y: HOUSE_HALF[1] / 4 });
    expect(STEP).toEqual({ x: 1.875, y: 1.4 });
  });

  it("lo ancho de cada pieza va en pasos H y lo alto en pasos V", () => {
    const across = { TOWER: [TOWER.body, TOWER.eave, TOWER.shade], KEEP: [KEEP.body, KEEP.band, KEEP.eave, KEEP.shade], GATEHOUSE: [GATEHOUSE.block, GATEHOUSE.arch], PINE: [PINE.half, PINE.upper, PINE.step, PINE.trunk * 2] };
    const tall = {
      TOWER: [TOWER.top, TOWER.foot, TOWER.eaveAt, TOWER.tip, TOWER.slit],
      KEEP: [KEEP.top, KEEP.foot, KEEP.sag, KEEP.bandTop, KEEP.bandFoot, KEEP.eaveAt, KEEP.tip, KEEP.slit],
      GATEHOUSE: [GATEHOUSE.top, GATEHOUSE.foot, GATEHOUSE.archRise, GATEHOUSE.notch],
      PINE: [PINE.tier, PINE.stem, PINE.tip, PINE.foot],
    };
    for (const [piece, list] of Object.entries(across)) for (const value of list) expect(whole(value, STEP.x), `${piece}: ${value}`).toBe(true);
    for (const [piece, list] of Object.entries(tall)) for (const value of list) expect(whole(value, STEP.y), `${piece}: ${value}`).toBe(true);
    // Las dos que no: tres almenas y dos huecos iguales parten el bloque en cinco
    expect(GATEHOUSE.merlon * 5).toBeCloseTo(GATEHOUSE.block * 2, 9);
    expect(PINE_HALF).toEqual([PINE.half, PINE.tip]);
  });

  it("las medidas salen de sus razones, no de una tabla", () => {
    // La torre: su cuerpo tapa el adarve y con un paso menos por lado ya no. Hasta la etapa «ubicación»
    // del dibujo 0.4 el adarve medía 6,6 (y esto se escribía con ese número); hoy mide 4 pasos V, 5,6,
    // y la razón se sigue cumpliendo (7,5 > 5,6 y 3,75 < 5,6)
    expect(TOWER.body * 2).toBeGreaterThan(WALL.walk);
    expect(TOWER.body * 2 - STEP.x * 2).toBeLessThan(WALL.walk);
    // Y pasa las almenas y el pie de la cara (5,6 los dos, desde la etapa «ubicación»; eran 5,7 y 6,7)
    expect(TOWER.top).toBeGreaterThanOrEqual(-(WALL.crest - WALL.crestWidth / 2));
    expect(TOWER.foot).toBeGreaterThanOrEqual(WALL.face + WALL.faceWidth / 2);
    expect([TOWER.top, TOWER.foot, TOWER.eave - TOWER.body]).toEqual([7, 7, STEP.x]);
    // El cono mide lo que el alero sobre el punto: el primero de 16,8 → 15,4 → 14 con que pasan
    // las pruebas duras (el equilátero, 16,8, ponía torres bajo el caballero; bitácora 0.4, «piezas»)
    expect(TOWER.tip - TOWER.eaveAt).toBe(TOWER.eaveAt);
    // La del homenaje: un paso más ancha, la galería un paso más, y el cono equilátero sobre el alero:
    // el primer paso V que llega a √3 × 7,5 (12,99), o sea 10 pasos, 14
    expect(KEEP.body - TOWER.body).toBe(STEP.x);
    expect(KEEP.band - KEEP.body).toBe(STEP.x);
    expect(KEEP.tip - KEEP.eaveAt).toBeCloseTo(STEP.y * 10, 9);
    expect(STEP.y * 10).toBeGreaterThanOrEqual(Math.sqrt(3) * KEEP.eave);
    expect(STEP.y * 9).toBeLessThan(Math.sqrt(3) * KEEP.eave);
    // La puerta: el arco deja pasar el relleno del camino y el bloque tapa su borde
    expect(GATEHOUSE.arch * 2).toBeGreaterThan(7.4);
    expect(GATEHOUSE.block * 2).toBeGreaterThan(10.2);
    expect(GATEHOUSE.foot - GATEHOUSE.archRise - GATEHOUSE.arch).toBeGreaterThanOrEqual(0);
    // El pino: tan ancho como el cono de una torre
    expect(PINE.half).toBe(TOWER.eave);
  });

  it("a 36 px (0,36 px por unidad) ningún rasgo esencial mide menos de 1,5 px: el cuerpo de las torres y el arco", () => {
    const least = 1.5 / 0.36;
    for (const size of [TOWER.body * 2, KEEP.body * 2, GATEHOUSE.arch * 2]) expect(size).toBeGreaterThanOrEqual(least);
  });
});

describe("fixtures: lo fijo de cada loseta", () => {
  it("girar un punto cuatro cuartos de vuelta lo deja donde estaba", () => {
    expect(turnPoint([20, 30], 90)).toEqual([70, 20]);
    expect(turnPoint([20, 30], 180)).toEqual([80, 70]);
    expect(turnPoint([20, 30], 270)).toEqual([30, 80]);
    expect(turnPoint(turnPoint([20, 30], 90), 270)).toEqual([20, 30]);
    expect(turnProp([20, 30, 0.7], 90)).toEqual([70, 20, 0.7]);
    expect(SIDE_TURN).toEqual({ N: 0, E: 90, S: 180, W: 270 });
  });

  it("un punto de una curva: sus extremos son los de la curva, sea de dos o de tres puntos de control", () => {
    expect(curvePoint("M0 0Q50 64 100 0", 0)).toEqual([0, 0]);
    expect(curvePoint("M0 0Q50 64 100 0", 0.5)).toEqual([50, 32]);
    expect(curvePoint(CORNER_WALL.NW, 0)).toEqual([100, 0]);
    expect(curvePoint(CORNER_WALL.NW, 1)).toEqual([0, 100]);
  });

  it("las torres de una ciudad de un lado van en la muralla, a los dos lados, y son espejo una de otra", () => {
    // El hondo de siempre y dos que ninguna loseta usa: la regla vale para cualquiera
    for (const depth of [CAP_DEPTH, 25, 30]) {
      const [{ towers }] = wallOf({ kind: "cap", side: "N", depth });
      expect(towers).toHaveLength(2);
      const [[x1, y1], [x2, y2]] = towers;
      expect(x1 + x2).toBeCloseTo(100);
      expect(y1).toBe(y2);
      // Sobre la curva de la muralla, y con sitio para el cono
      expect(y1).toBeCloseTo((4 * depth * x1 * (100 - x1)) / 10000, 0);
      expect(y1).toBeGreaterThanOrEqual(TOWER.tip + 2.5);
    }
    // Girada, la ciudad lleva sus torres consigo
    expect(wallOf({ kind: "cap", side: "E" })[0].towers).toEqual(wallOf({ kind: "cap", side: "N" })[0].towers.map((point) => turnPoint(point, 90)));
    expect(wallOf({ kind: "full" })).toEqual([]);
  });

  it("todas las ciudades de un lado usan la misma curva: la pareja, con el hondo de siempre", () => {
    //   Antes la E y la K llevaban una muralla ladeada, ajustada a la caja. Desde
    //   0.4 no hay murallas ladeadas (brief, R3): las seis losetas con ciudad de un
    //   lado, y las dos ciudades de la H, usan la misma cuadrática, girada.
    let caps = 0;
    for (const t of BASE_TILES)
      for (const city of t.cities ?? []) {
        if (city.kind !== "cap") continue;
        caps++;
        expect(city, t.id).toEqual({ kind: "cap", side: city.side });
        expect(wallOf(city)[0].path, t.id).toBe(turnPath(capWall(CAP_DEPTH), SIDE_TURN[city.side]));
      }
    expect(caps).toBe(7); // D, E, H (dos), J, K, L
  });

  // ── Torres de muralla: a 1/4 y 3/4 del largo de cada tramo (R5 del brief) ──
  //
  // Hasta la etapa «ubicación» del dibujo 0.4 las de la ciudad de un lado iban «lo más afuera que
  // caben» y las demás salían de una tabla con t de la curva. Ahora todas salen de la misma regla, y
  // estas pruebas la miden por su cuenta: el largo de cada tramo con 2000 trozos, sin usar fixtures.ts.

  /** Un punto de una curva de un solo tramo (M…L, M…Q o M…C) a `t` de su recorrido. */
  const pointOn = (path: string, t: number): [number, number] => {
    const n = path.match(/-?\d*\.?\d+/g)!.map(Number);
    const u = 1 - t;
    if (n.length === 4) return [u * n[0] + t * n[2], u * n[1] + t * n[3]];
    if (n.length === 6) return [u * u * n[0] + 2 * u * t * n[2] + t * t * n[4], u * u * n[1] + 2 * u * t * n[3] + t * t * n[5]];
    return [u ** 3 * n[0] + 3 * u * u * t * n[2] + 3 * u * t * t * n[4] + t ** 3 * n[6], u ** 3 * n[1] + 3 * u * u * t * n[3] + 3 * u * t * t * n[5] + t ** 3 * n[7]];
  };
  /** A qué fracción del largo del tramo queda el punto de la curva más cercano a `at`, y a qué distancia de ella está `at`. */
  const fractionOf = (path: string, at: readonly [number, number]) => {
    const parts = 2000;
    let [length, best, off] = [0, 0, Infinity];
    let last = pointOn(path, 0);
    const lengths = [0];
    for (let k = 1; k <= parts; k++) {
      const next = pointOn(path, k / parts);
      length += Math.hypot(next[0] - last[0], next[1] - last[1]);
      lengths.push(length);
      last = next;
    }
    for (let k = 0; k <= parts; k++) {
      const [x, y] = pointOn(path, k / parts);
      const d = Math.hypot(x - at[0], y - at[1]);
      if (d < off) [best, off] = [lengths[k] / length, d];
    }
    return { fraction: best, off, length };
  };
  /** Lo que una torre necesita hasta el marco: su cono (14) y el aire (2,5). */
  const room = TOWER.tip + FRAME_GAP;

  // Las únicas torres que se corren de su cuarto, con cuánto (en largo de curva) y por qué. Cada
  // una está en la bitácora del dibujo 0.4 («ubicación»). Una torre corrida por el marco queda
  // justo a 16,5 de un borde.
  const SLID: Record<string, number> = {
    // La ciudad de un lado (D, E, H, J, K, L): a 1/4 su cono queda a 15,2 del marco; se corre 1,3
    // hacia el medio, a y = 16,5. Es el mismo punto donde la dejaba la regla anterior («lo más
    // afuera que caben»): coincide porque las dos terminan en el borde del aire.
    "cap 1/4": 1.3,
    "cap 3/4": 1.3,
    // La I no tiene excepción propia: desde la etapa «ultima» cada muralla suya es la tapa de la E
    // (la del oeste, espejada), así que sus torres de la regla son las de "cap". Lo que sí cambia en
    // la I (la torre del encuentro en lugar de las dos del 1/4) lo prueba la de más abajo. Hasta esa
    // etapa había cuatro excepciones de la I: las dos del muro común, corridas 16,3 y 2,1 hasta
    // (16,5; 16,5), y la del 3/4 de cada muralla, corrida 2,3.
  };

  it("toda torre de muralla está a 1/4 o 3/4 del largo de su tramo, salvo las corridas por el marco que están anotadas", () => {
    const seen = new Set<string>();
    for (const t of BASE_TILES) {
      if (hasGate(t)) continue;
      for (const wall of wallsOf(t)) {
        const posts = postsAlong(wall.path);
        posts.forEach((post, i) => {
          const quarter = i === 0 ? "1/4" : "3/4";
          const key = t.cities!.some((city) => city.kind === "cap" || city.kind === "twin") ? `cap ${quarter}` : `${t.id} ${quarter}`;
          const name = `${t.id} ${wall.path} ${quarter}`;
          const { fraction, off, length } = fractionOf(wall.path, post.at);
          // La torre cae sobre la curva (al décimo de cada coordenada)
          expect(off, name).toBeLessThan(0.1);
          expect(post.slid, name).toBe(SLID[key] ?? 0);
          if (post.slid === 0) expect(Math.abs(fraction - (i === 0 ? 0.25 : 0.75)) * length, name).toBeLessThan(0.15);
          else {
            seen.add(key);
            // Corrida lo justo: queda en el borde del aire del marco, a `slid` de su cuarto
            expect(Math.min(...post.at, ...post.at.map((value) => 100 - value)), name).toBeCloseTo(room, 1);
            expect(Math.abs(Math.abs(fraction - (i === 0 ? 0.25 : 0.75)) * length - post.slid), name).toBeLessThan(0.2);
          }
        });
      }
    }
    // Ninguna excepción de la lista sobra
    expect([...seen].sort()).toEqual(Object.keys(SLID).sort());
  });

  it("en la ciudad pareja, la regla vale para cualquier hondo: a 1/4 y 3/4 del largo, o en el borde del aire del marco", () => {
    for (const depth of [CAP_DEPTH, 25, 30, 40]) {
      const [left, right] = capTowers({ kind: "cap", side: "N", depth });
      const [first, second] = postsAlong(capWall(depth));
      expect([left, right]).toEqual([first.at, second.at]);
      // Simétricas
      expect(right[0]).toBeCloseTo(100 - left[0], 5);
      expect(right[1]).toBeCloseTo(left[1], 5);
      const { fraction, length } = fractionOf(capWall(depth), left);
      if (first.slid === 0) expect(Math.abs(fraction - 0.25) * length, `hondo ${depth}`).toBeLessThan(0.15);
      else expect(left[1], `hondo ${depth}`).toBeCloseTo(room, 1);
    }
  });

  it("las dos ciudades de la I: la torre del encuentro, sobre la diagonal, en lugar de las dos del 1/4; cada muralla con la de su 3/4", () => {
    // Hasta la etapa «ultima» esta prueba cuidaba el muro común de la I: tres tramos (el muro, el
    // norte y el oeste) con 1, 2 y 2 torres, y la única del muro en (16,5; 16,5), porque las dos
    // suyas chocaban ahí. El muro común ya no existe: cada muralla es la tapa de la E. Ahora cuida
    // la primera opción de la lista que quien dirige escribió antes de probar (fixtures.ts,
    // twinTowers): la torre del encuentro reemplaza a las dos del 1/4, que quedaban pegadas.
    const walls = wallsOf(tile("I"));
    expect(walls.map((wall) => wall.path)).toEqual([TWIN_WALL.N, TWIN_WALL.W]);
    expect(walls.map((wall) => wall.towers.length)).toEqual([2, 1]);
    // La del encuentro: en la diagonal, en el primer punto que cabe en el marco (a `room` de los dos bordes)
    expect(walls[0].towers[0]).toEqual([room, room]);
    expect(TWIN_MEET).toEqual([room, room]);
    // La del 3/4 de cada muralla es la de la regla, y la del 1/4 no se pone
    const [northFirst, northLast] = postsAlong(TWIN_WALL.N);
    const [westFirst, westLast] = postsAlong(TWIN_WALL.W);
    expect(walls[0].towers[1]).toEqual(northLast.at);
    expect(walls[1].towers[0]).toEqual(westLast.at);
    const all = walls.flatMap((wall) => wall.towers);
    for (const skipped of [northFirst.at, westFirst.at]) expect(all, `${skipped}`).not.toContainEqual(skipped);
    // Las dos del 1/4 (24,2; 16,5) y (16,5; 24,2) eran las que chocaban: por eso la lista
    expect(towersClash(northFirst.at, westFirst.at)).toBe(true);
    // Las tres que quedan caben en el marco y no chocan entre ellas
    for (const at of all) expect(Math.min(...at, ...at.map((value) => 100 - value)), `${at}`).toBeGreaterThanOrEqual(room - 1e-9);
    for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) expect(towersClash(all[a], all[b]), `${all[a]} y ${all[b]}`).toBe(false);
    // Y la del oeste es el espejo de la del norte por la diagonal
    expect(westLast.at).toEqual([northLast.at[1], northLast.at[0]]);
  });

  it("solo la S y la T tienen puerta: sin más torres que las dos de la puerta, que nunca tapan el camino", () => {
    for (const t of BASE_TILES) {
      expect(hasGate(t), t.id).toBe(t.id === "S" || t.id === "T");
      for (const turn of TURNS) {
        expect(gateTowersOf(t, turn).length, t.id).toBe(hasGate(t) ? 2 : 0);
        if (!hasGate(t)) continue;
        expect(towersOf(t, turn)).toEqual([]);
        expect(gateOf(t, turn)).toEqual(turnPoint(GATE, turn));
        // El camino llega a la puerta por abajo (0), por la izquierda (90), por arriba (180) o por la derecha (270):
        // ninguna torre se cruza en esa franja de 10 de ancho.
        const [gx, gy] = gateOf(t, turn)!;
        for (const [x, y] of gateTowersOf(t, turn)) {
          const [left, right, top, bottom] = [x - TOWER.eave, x + TOWER.eave, y - TOWER.tip, y + TOWER.foot];
          const crossesColumn = left < gx + 5.1 && right > gx - 5.1;
          const crossesRow = top < gy + 5.1 && bottom > gy - 5.1;
          // (Hasta la etapa «piezas» del dibujo 0.4 estos topes iban escritos a mano, 6, 4,4 y 5,4: eran
          // el pie, lo alto y el medio ancho del bloque de entonces. Ahora se leen del bloque.)
          if (turn === 0) expect(crossesColumn && bottom > gy + GATEHOUSE.foot, `${t.id} ${turn}°`).toBe(false);
          if (turn === 180) expect(crossesColumn && top < gy - GATEHOUSE.top, `${t.id} ${turn}°`).toBe(false);
          if (turn === 90) expect(crossesRow && left < gx - GATEHOUSE.block, `${t.id} ${turn}°`).toBe(false);
          if (turn === 270) expect(crossesRow && right > gx + GATEHOUSE.block, `${t.id} ${turn}°`).toBe(false);
        }
      }
    }
  });

  it("el escudo va en el centro de una celda C de la grilla, la primera en orden de lectura donde cabe", () => {
    // Hasta la etapa «ubicación» del dibujo 0.4 iba escrito a mano en tiles.ts (`shield: {x, y}`).
    // Ahora la loseta solo dice que lo lleva, y la regla elige la celda (fixtures.ts, `shieldAt`).
    const where: Record<string, readonly number[] | null> = {};
    for (const t of BASE_TILES) {
      const at = shieldAt(t);
      where[t.id] = at;
      expect(at !== null, t.id).toBe(t.hasShield);
      if (!at) continue;
      const cells = layoutOf(t.id, 0).flatMap((row, r) => row.map((label, c) => ({ x: 10 + 20 * c, y: 10 + 20 * r, label })));
      const k = cells.findIndex((cell) => cell.x === at[0] && cell.y === at[1]);
      expect(k, `${t.id}: centro de celda`).toBeGreaterThanOrEqual(0);
      expect(cells[k].label[0], `${t.id}: celda de ciudad`).toBe("C");
      // Las celdas de la orilla nunca sirven: con su tinta mide 19,8 × 23, y a 10 del borde se sale del aire del marco
      expect(Math.min(...at, ...at.map((value) => 100 - value)), t.id).toBeGreaterThanOrEqual(30);
    }
    // Lo que da la regla hoy (la bitácora lo anota): (30; 30) para la C, la O, la Q y la S, (30; 50) para la F y (70; 30) para la M
    expect(where).toMatchObject({ C: [30, 30], F: [30, 50], M: [70, 30], O: [30, 30], Q: [30, 30], S: [30, 30] });
  });

  it("la torre del homenaje va en las ciudades de 12 celdas C o más, si su caja cabe en los cuatro giros", () => {
    // Hasta la etapa «ubicación» del dibujo 0.4 era una tabla por letra (la C y la P). Ahora sale de un
    // umbral escrito antes de medir (KEEP_CELLS) y de un punto: el más lejano de la muralla, las torres,
    // la puerta y el escudo, en la retícula de 5, donde su caja cabe. Lo que da hoy: la C, la N y la P.
    // La F, la G, la M, la O, la Q, la R, la S y la T pasan el umbral pero su caja (16 × 33,2) no cabe en
    // los cuatro giros sin tapar la muralla, una torre o el escudo.
    expect(KEEP_CELLS).toBe(12);
    expect(BASE_TILES.filter((t) => keepOf(t, 0)).map((t) => t.id)).toEqual(["C", "N", "P"]);
    const passing: string[] = [];
    for (const t of BASE_TILES) {
      const big = Object.values(
        layoutOf(t.id, 0)
          .flat()
          .filter((label) => label[0] === "C")
          .reduce<Record<string, number>>((count, label) => ({ ...count, [label]: (count[label] ?? 0) + 1 }), {}),
      ).some((cells) => cells >= KEEP_CELLS);
      if (big) passing.push(t.id);
      if (!big) expect(keepOf(t, 0), t.id).toBeNull();
      const keep = keepOf(t, 0);
      if (!keep) continue;
      // En la retícula de 5
      expect(keep.map((value) => value % 5), t.id).toEqual([0, 0]);
    }
    expect(keepOf(tile("C"), 0)).toEqual([70, 70]);
    expect(keepOf(tile("N"), 0)).toEqual([70, 30]);
    expect(keepOf(tile("P"), 0)).toEqual([30, 30]);
    // El umbral es solo una condición necesaria: lo pasan once y llevan tres. Quien dirige decide si eso
    // se acepta así o si la razón del umbral tiene que mirar la forma (bitácora, etapa «ubicación»).
    expect(passing).toEqual(["C", "F", "G", "M", "N", "O", "P", "Q", "R", "S", "T"]);
  });

  it("cada cosa gira con su loseta", () => {
    // Hasta la etapa «paisaje» del dibujo 0.4 esta prueba fijaba qué losetas llevaban granja (J, K) y
    // pinos (J, K, V), de las tablas de 0.2. Ahora los pone la regla: lo prueba «el paisaje por regla»
    for (const t of BASE_TILES)
      for (const turn of TURNS) {
        expect(hubOf(t, turn)).toEqual(turnPoint(t.hub ?? [50, 50], turn));
        // Los pinos se dibujan del más lejano al más cercano
        const pines = pinesOf(t, turn);
        pines.forEach((pine, k) => k && expect(pine[1]).toBeGreaterThanOrEqual(pines[k - 1][1]));
        // El paisaje se decide a 0° y gira con la loseta
        const farm = farmOf(t, 0);
        expect(farmOf(t, turn)).toEqual(farm && turnProp(farm, turn));
        expect(new Set(bushesOf(t, turn).map(String))).toEqual(new Set(bushesOf(t, 0).map((bush) => String(turnProp(bush, turn)))));
        expect(new Set(pines.map(String))).toEqual(new Set(pinesOf(t, 0).map((pine) => String(turnProp(pine, turn)))));
        // Y ningún arbusto se sale de la loseta
        for (const [x, y, scale] of bushesOf(t, turn)) {
          const [hw, hh] = bushHalf(scale);
          expect(Math.min(x - hw, y - hh, 100 - x - hw, 100 - y - hh), `${t.id} ${turn}°: arbusto en ${x},${y}`).toBeGreaterThanOrEqual(0);
        }
      }
  });
});

describe("fixtures: el paisaje por regla (R5 y R6 del brief)", () => {
  //   Granja, pinos y arbustos salen de una regla (bitácora 0.4, «paisaje»): cuota por área libre de
  //   cada campo, sitios de la retícula de 5 barajados con la letra y el campo, y aires escritos. Hasta
  //   esa etapa eran tablas por letra (FARMS, PINES, BUSHES) que 0.2 puso mirando la caja. Estas pruebas
  //   no nombran ninguna loseta: exigen la regla.
  const pieces = (land: FieldLand) => [
    ...(land.farm ? [{ kind: "farm" as const, prop: land.farm }] : []),
    ...land.pines.map((prop) => ({ kind: "pine" as const, prop })),
    ...land.bushes.map((prop) => ({ kind: "bush" as const, prop })),
  ];
  const whole = (value: number, step: number) => Math.abs(value / step - Math.round(value / step)) < 1e-9;

  it("el arbusto se mide con el módulo y conserva la silueta de tres copas de 0.1", () => {
    // La copa es tan ancha como el piso de arriba del pino: 2 pasos H
    expect(BUSH.crown).toBe(PINE.upper);
    // Separación y alzada: la proporción de 0.1 (3,6 y 1,8 de 3,8 de copa), al paso más cercano
    expect(BUSH.spread / STEP.x).toBe(Math.round(((3.6 / 3.8) * BUSH.crown) / STEP.x));
    expect(BUSH.rise / STEP.y).toBeCloseTo(Math.round(((1.8 / 3.8) * BUSH.crown) / STEP.y), 9);
    expect([BUSH.crown, BUSH.spread, BUSH.rise]).toEqual([3.75, 3.75, 1.4]);
    for (const value of [BUSH.crown, BUSH.spread, BUSH.leaf]) expect(whole(value, STEP.x), String(value)).toBe(true);
    for (const value of [BUSH.rise, BUSH.glint[1]]) expect(whole(value, STEP.y), String(value)).toBe(true);
    // El brillo: medio diámetro de copa, como en 0.1, y corrido medio paso H a la izquierda (el paso fino,
    // anotado en la bitácora) y un paso V arriba de la copa de arriba, entero dentro de ella
    expect(BUSH.leaf).toBe(BUSH.crown);
    expect(BUSH.glint).toEqual([-STEP.x / 2, -STEP.y]);
    expect(Math.hypot(...BUSH.glint) + BUSH.leaf / 2).toBeLessThanOrEqual(BUSH.crown);
    expect(bushHalf(1)).toEqual([BUSH.spread + BUSH.crown, BUSH.rise + BUSH.crown]);
  });

  it("tamaños, aires y cuotas salen de sus razones", () => {
    // Por cuartos: el arbusto, dentro del rango de 0.1 (0,6 a 1,1); el pino, desde que su tronco asoma 1 px a 56 px
    expect(LAND_SCALES.bush).toEqual([0.75, 1]);
    expect(LAND_SCALES.pine).toEqual([0.75, 1]);
    expect(PINE.stem * 0.5 * 0.56).toBeLessThan(1);
    // La granja: el primer cuarto de casa más ancho que el camino con su borde
    expect(LAND_SCALES.farm).toEqual([0.75]);
    expect(HOUSE_HALF[0] * 2 * 0.75).toBeGreaterThan(10.2);
    expect(HOUSE_HALF[0] * 2 * 0.5).toBeLessThan(10.2);
    // Entre dos piezas, 1 px de pasto a 56 px: el primer paso H que lo da
    expect(LAND.piece).toBe(STEP.x);
    expect(LAND.piece * 0.56).toBeGreaterThanOrEqual(1);
    // Los dos parámetros libres, elegidos con el paso 4 (brief §11): el primero de cada lista con que pasan
    // las pruebas duras. air: 1, 2, 3… pasos H; k: 4, 5, 6, 7. Pasaron los dos primeros.
    expect(LAND.air).toBe(STEP.x);
    expect(LAND.spacing).toBe(4);
    // Área por pieza: su caja en tamaño 1, con tinta, por k²
    expect(landShare("bush")).toBeCloseTo(4 * bushHalf(1)[0] * bushHalf(1)[1] * 16, 9);
    expect(landShare("pine")).toBeCloseTo((PINE_HALF[0] * 2 + 0.8) * (PINE_HALF[1] * 2 + 0.8) * 16, 9);
    // La granja pide su caja con su aire y la caja más grande del granjero (acostado, talla 34: 28,9 de lado)
    const [hw, hh] = landHalf("farm", 0.75);
    expect(FARM_FOOTPRINT).toBeCloseTo(4 * (hw + LAND.air) * (hh + LAND.air), 9);
    expect(FARM_ROOM).toBeCloseTo(FARM_FOOTPRINT + 28.9 * 28.9, 9);
    // Desde «paisaje-2» la granja pide también la cuota de legibilidad de los árboles: su caja (su único
    // tamaño, 0,75, con tinta: 12,25 × 9,4) por k². Es más que FARM_ROOM, que queda como segunda condición
    expect(landShare("farm")).toBeCloseTo(4 * hw * hh * 16, 9);
    expect(landShare("farm")).toBeCloseTo(1842.4, 9);
    expect(landShare("farm")).toBeGreaterThan(FARM_ROOM);
  });

  it("el azar es estable: mulberry32 sembrado con un hash del texto, y un barajado que no pierde nada", () => {
    const a = mulberry32(seedOf("JF3"));
    const b = mulberry32(seedOf("JF3"));
    const first = Array.from({ length: 20 }, () => a());
    expect(Array.from({ length: 20 }, () => b())).toEqual(first);
    for (const value of first) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    // Otra letra u otro campo, otra semilla
    expect(new Set(["JF3", "KF3", "JF4"].map(seedOf)).size).toBe(3);
    // FNV-1a de 32 bits: del texto vacío sale su base
    expect(seedOf("")).toBe(0x811c9dc5);
    const list = Array.from({ length: 30 }, (_, k) => k);
    const mixed = shuffled(list, mulberry32(7));
    expect([...mixed].sort((x, y) => x - y)).toEqual(list);
    expect(mixed).not.toEqual(list);
    expect(shuffled(list, mulberry32(7))).toEqual(mixed);
    expect(list).toEqual(Array.from({ length: 30 }, (_, k) => k));
  });

  it("la granja solo va en una loseta de puro camino: caminos y ningún otro edificio (tercera regla)", () => {
    // La regla de «junta-paisaje», que decidió quien dirige con las dos anteriores a la vista: la loseta tiene
    // caminos y no tiene ciudad, ni iglesia, ni caserío. Se pregunta aquí con los datos, cada condición por su
    // lado, y se compara con lo que dice el código
    for (const t of BASE_TILES) {
      const expected = (t.roads ?? []).length > 0 && (t.cities ?? []).length === 0 && t.monastery !== true && t.junction !== true;
      expect(farmable(t), t.id).toBe(expected);
      // El caserío es el mismo que dibuja hamletOf: hay caserío exactamente cuando hamletOf da algo
      expect(hasHamlet(t), t.id).toBe(hamletOf(t, 0) !== null);
    }
    // En el catálogo eso da la U y la V (escrito aquí para que un cambio en los datos se note)
    expect(BASE_TILES.filter(farmable).map((t) => t.id)).toEqual(["U", "V"]);
    // Y cada condición pesa: una copia de la U con ciudad, con iglesia o con cruce no puede llevar granja,
    // y una sin caminos tampoco
    const U = BASE_TILES.find((t) => t.id === "U")!;
    expect(farmable({ ...U, cities: [{ kind: "cap", side: "N" }] })).toBe(false);
    expect(farmable({ ...U, monastery: true })).toBe(false);
    expect(farmable({ ...U, junction: true })).toBe(false);
    expect(farmable({ ...U, roads: [] })).toBe(false);
  });

  it("la distancia al camino de la granja se cuenta en pasos H enteros", () => {
    // El múltiplo de H más cercano: 1,875 · 7,49 redondea a 7 y 1,875 · 7,51 a 8
    expect(roadSteps(STEP.x * 7.49)).toBe(7);
    expect(roadSteps(STEP.x * 7.51)).toBe(8);
    expect(roadSteps(0)).toBe(0);
    // Dos distancias que difieren en décimas pueden quedar en el mismo paso
    expect(roadSteps(15.26)).toBe(roadSteps(15.91));
  });

  it("cada campo lleva lo que dice su cuota, y la granja solo donde pasa los dos umbrales", () => {
    let farms = 0;
    let pines = 0;
    let bushes = 0;
    for (const t of BASE_TILES) {
      const lands = landscapeAt(t);
      // Un registro por campo de la loseta, en orden de lectura
      expect(lands.map((land) => land.label), t.id).toEqual([...new Set(layoutOf(t.id, 0).flat())].filter((label) => label[0] === "F"));
      const biggest = Math.max(0, ...lands.map((land) => land.free));
      const farmAt = lands.findIndex((land) => land.free === biggest);
      lands.forEach((land, k) => {
        const name = `${t.id} ${land.label}`;
        expect(land.free, name).toBeGreaterThanOrEqual(0);
        expect(land.free, name).toBeLessThanOrEqual(10_000);
        // Los árboles se cuentan con el área libre menos la caja con aire de la granja, si quedó en este
        // campo (paisaje-2): donde hay granja, hay menos árboles
        const room = land.free - (land.farm ? FARM_FOOTPRINT : 0);
        expect(land.quota.pine, name).toBe(Math.floor(room / landShare("pine")));
        expect(land.quota.bush, name).toBe(Math.floor(room / landShare("bush")));
        // La granja: en una loseta de puro camino (junta-paisaje), en el campo de más área libre (el primero
        // si empatan), pasando los dos umbrales: la cuota de legibilidad (paisaje-2) y que quepa el granjero
        // (FARM_ROOM, de la primera regla)
        const passes = land.free >= landShare("farm") && land.free >= FARM_ROOM;
        expect(land.quota.farm, name).toBe(k === farmAt && farmable(t) && passes ? 1 : 0);
        // La cuota es un tope: lo que no cabe no va
        expect(land.farm ? 1 : 0, name).toBeLessThanOrEqual(land.quota.farm);
        expect(land.pines.length, name).toBeLessThanOrEqual(land.quota.pine);
        expect(land.bushes.length, name).toBeLessThanOrEqual(land.quota.bush);
        // Cada pieza, en la retícula de 5 y con un tamaño de su lista
        for (const { kind, prop } of pieces(land)) {
          expect([prop[0] % 5, prop[1] % 5], `${name} ${kind}`).toEqual([0, 0]);
          expect(LAND_SCALES[kind], `${name} ${kind}`).toContain(prop[2]);
        }
      });
      farms += lands.filter((land) => land.farm).length;
      pines += lands.reduce((sum, land) => sum + land.pines.length, 0);
      bushes += lands.reduce((sum, land) => sum + land.bushes.length, 0);
      // Una granja a lo más por loseta, y nunca fuera de una loseta de puro camino
      expect(lands.filter((land) => land.farm).length, t.id).toBeLessThanOrEqual(farmable(t) ? 1 : 0);
    }
    // La regla no deja el catálogo pelado
    expect([farms > 0, pines > 0, bushes > 0]).toEqual([true, true, true]);
  });

  it("la granja va en el sitio que cabe a menos pasos H del eje de un camino (distancia medida aquí, aparte)", () => {
    // Una cuenta propia de la distancia: los caminos de ROADS de la loseta, aplanados con flatten (la misma
    // curva que se dibuja), y la distancia de un punto a cada tramo recto, escrita aquí y no importada. Los
    // pasos también se cuentan aquí (H = 1,875), sin roadSteps
    const toSegment = ([px, py]: readonly number[], [ax, ay]: readonly number[], [bx, by]: readonly number[]) => {
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(px - ax - dx * t, py - ay - dy * t);
    };
    const H = 1.875;
    // Los sitios que da la regla, escritos aquí aparte (no se leen del código): si cambia la geometría, esto
    // se vuelve a medir. Desde «junta-paisaje» ninguna letra salta sitios (FARM_PASS ya no existe).
    // En «caminos del 0.3» (2026-12-29) la V volvió a su curva de 0.3 (trazo de 0.3, repuesto tal cual
    // por decisión del dueño; 0.2 lo ajustó midiendo el arte del juego original) y la misma regla, sin
    // tocarla, le da otro sitio: (60, 75) → (50, 25). La U no cambia
    const expectedAt: Record<string, number[]> = { U: [30, 50], V: [50, 25] };
    const seen: Record<string, number[]> = {};
    for (const t of BASE_TILES) {
      const roads = (t.roads ?? []).map((path) => flatten(path));
      const toRoad = (p: readonly number[]) => Math.min(...roads.flatMap((line) => line.slice(1).map((end, k) => toSegment(p, line[k], end))));
      for (const land of landscapeAt(t)) {
        if (!land.farm) {
          expect(land.farmSpots, `${t.id} ${land.label}`).toEqual([]);
          continue;
        }
        const name = `${t.id} ${land.label}: granja en ${land.farm[0]},${land.farm[1]}`;
        seen[t.id] = [land.farm[0], land.farm[1]];
        // La lista, ordenada aquí: menos pasos H enteros hasta el camino; a igual número de pasos, más cerca
        // del centro del campo; a igualdad, el orden del barajado (el de farmSpots)
        const toCenter = (p: readonly number[]) => Math.hypot(p[0] - land.center[0], p[1] - land.center[1]);
        const ranked = land.farmSpots
          .map((spot, index) => ({ spot, index, steps: Math.round(toRoad(spot) / H) }))
          .sort((a, b) => {
            if (a.steps !== b.steps) return a.steps - b.steps;
            const middle = toCenter(a.spot) - toCenter(b.spot);
            return Math.abs(middle) > 1e-9 ? middle : a.index - b.index;
          });
        expect(ranked[0], name).toBeDefined();
        // Va el primero de la lista, sin saltos
        expect([land.farm[0], land.farm[1]], name).toEqual([...ranked[0].spot]);
      }
    }
    expect(seen).toEqual(expectedAt);
  });

  it("con los pasos enteros, la granja de la U no se va al borde por décimas", () => {
    // Medido en «junta-paisaje»: sin redondear, el sitio más cercano al camino de la U es (30, 15), a 15,26
    // del eje, junto al borde norte; (30, 50) queda a 15,91. Los dos son 8 pasos H, y (30, 50) está más
    // cerca del centro del campo F3. Si la regla volviera a comparar la distancia sin redondear, la granja
    // iría a (30, 15) y esta prueba fallaría
    const U = BASE_TILES.find((t) => t.id === "U")!;
    const land = landscapeAt(U).find((field) => field.farm)!;
    expect(land.farmSpots.map((spot) => spot.join(","))).toEqual(expect.arrayContaining(["30,15", "30,50"]));
    expect([land.farm![0], land.farm![1]]).toEqual([30, 50]);
  });

  it("sale lo mismo en dos corridas, y lo guardado es la cuenta de nuevo", () => {
    for (const t of BASE_TILES) {
      expect(placeLandscape(t), t.id).toEqual(placeLandscape(t));
      expect(landscapeAt(t), t.id).toEqual(placeLandscape(t));
      // Una copia igual recibe lo mismo
      expect(landscapeAt({ ...t }), t.id).toEqual(landscapeAt(t));
    }
  });

  it("toda pieza cae en su campo, con sus aires, en los cuatro giros (medido sobre el levantamiento)", () => {
    // Una vara aparte de la del código: la escena pintada de tools/survey.ts, a media unidad por celda.
    // Alrededor de cada pieza, en su aire (menos una celda, lo que corre el pintado), no hay camino,
    // ciudad, muralla ni nada construido; bajo su caja todo es de su campo; y dos piezas no se tocan.
    const allowed = new Set<number>([CLS.grass, CLS.tree, CLS.farm]);
    const cell = 1 / RES;
    for (const t of BASE_TILES) {
      const all = landscapeAt(t).flatMap((land) => pieces(land).map((piece) => ({ ...piece, label: land.label })));
      for (const turn of TURNS) {
        const scene = sceneOf(t, turn);
        const boxes = all.map(({ kind, prop, label }) => {
          const [x, y] = turnPoint([prop[0], prop[1]], turn);
          const [hw, hh] = landHalf(kind, prop[2]);
          return { kind, label, box: [x - hw, y - hh, x + hw, y + hh] as const };
        });
        for (const { kind, label, box } of boxes) {
          const name = `${t.id} ${turn}° ${label} ${kind} en ${box.map((v) => v.toFixed(1))}`;
          expect(Math.min(box[0], box[1], 100 - box[2], 100 - box[3]), `${name}: marco`).toBeGreaterThanOrEqual(FRAME_GAP - 1e-9);
          const own = scene.fields.indexOf(label) + 1;
          const air = LAND.air - cell;
          // Se junta lo que falla y se pregunta una vez por pieza (un expect por celda tarda)
          const wrong: string[] = [];
          for (let row = 0; row < N; row++)
            for (let col = 0; col < N; col++) {
              const [cx, cy] = [(col + 0.5) * cell, (row + 0.5) * cell];
              const i = row * N + col;
              if (cx > box[0] - air && cx < box[2] + air && cy > box[1] - air && cy < box[3] + air && !allowed.has(scene.cls[i])) wrong.push(`toca ${scene.cls[i]} en ${cx},${cy}`);
              if (cx > box[0] + cell && cx < box[2] - cell && cy > box[1] + cell && cy < box[3] - cell && scene.field[i] !== own) wrong.push(`fuera de su campo en ${cx},${cy}`);
            }
          expect(wrong.slice(0, 3), name).toEqual([]);
        }
        boxes.forEach((a, k) =>
          boxes.slice(k + 1).forEach((b) => {
            const gap = Math.max(b.box[0] - a.box[2], a.box[0] - b.box[2], b.box[1] - a.box[3], a.box[1] - b.box[3]);
            expect(gap, `${t.id} ${turn}°: ${a.kind} y ${b.kind}`).toBeGreaterThanOrEqual(LAND.piece - 1e-9);
          }),
        );
      }
    }
  });
});
