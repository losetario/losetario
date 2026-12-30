import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FRAME_GAP, HOUSE_HALF, INK, STEP, turnPoint, type Point } from "../src/fixtures";
import { housesOf, type House } from "../src/scenery";
import { houseFoot, houses, piecesApart } from "../src/shapes";
import { allowSlowTests } from "../src/slow.fixture";
import { TileArt, type TileDetail } from "../src/TileArt";
import { BASE_TILES, TURNS, type BaseTile } from "../src/tiles";
import { N, polygonsOf, RES, rowSums, touches } from "./raster";
import { CLS, drawnApart, HOUSE_GAP, houseShapes, mountsWell, sceneOf, sitsWell, TOWN, TOWN_BOX, townLeast, townOf, townQuota, townShares, VILLAGE, wallCovered, wallWidth } from "./survey";

// El pueblo: las casas de la ciudad en `full` y `mini` (R5 del brief, etapa
// «pueblo-2» del dibujo 0.4; la regla está en docs/bitacora-0.4.md, sección «pueblo»,
// la retocó «ajustes-pueblo»: quién elige c y adónde va el resto de los tercios;
// y desde «pueblo-montado», docs/bitacora-0.4.md, «etapa extra: pueblo montado», las casas se
// montan y se pintan de atrás hacia adelante).
//
//   tamaños 1, 3/4 y 1/2, de mayor a menor, en candidatos barajados
//      ┌────────┐
//      │ techo  │                 la de adelante (pie más abajo) le puede tapar
//      │‾‾‾‾‾‾‾‾│                 a la de atrás hasta medio muro, nunca el
//      │ muro ┌────────┐          techo; con los pies a menos de un paso V, lo
//      └──────│ techo  │          pintado de las dos no se toca. Se pintan una
//             │‾‾‾‾‾‾‾‾│          por una, de atrás hacia adelante
//             └────────┘
//
// Estas pruebas rehacen la regla con las piezas de la escena (sceneOf) y con
// los trazos que dibuja houses(), sin preguntarle a survey.ts dónde cabe una
// casa: solo le leen las medidas.

// Vuelve a repartir el pueblo con cada c de la lista, y mira cada par de casas en cada giro.
allowSlowTests();

/** Lo que el redondeo al décimo puede correr una casa guardada. */
const TENTH = 0.1 + 1e-9;
const withCities = BASE_TILES.filter((t) => t.cities);

/** ¿Cabe aquí una casa de escala `scale` de la ciudad `city` (1, 2…), en los cuatro giros? La regla, rehecha. */
function fitsOf(t: BaseTile, city: number) {
  const scenes = TURNS.map((turn) => sceneOf(t, turn));
  const notCity = scenes.map((scene) => rowSums(scene.cls.map((value) => (value === CLS.city ? 0 : 1))));
  return ([x0, y0]: Point, scale: number) => {
    const [hw, hh] = [HOUSE_HALF[0] * scale, HOUSE_HALF[1] * scale];
    const cell = Math.min(N - 1, Math.floor(y0 * RES)) * N + Math.min(N - 1, Math.floor(x0 * RES));
    return (
      scenes[0].city[cell] === city &&
      scenes[0].cls[cell] === CLS.city &&
      TURNS.every((turn, k) => {
        const [x, y] = turnPoint([x0, y0], turn);
        if (Math.min(x - hw, y - hh, 100 - x - hw, 100 - y - hh) < FRAME_GAP) return false;
        return !touches(notCity[k], x - hw - HOUSE_GAP, y - hh - HOUSE_GAP, x + hw + HOUSE_GAP, y + hh + HOUSE_GAP);
      })
    );
  };
}

/** El suelo de ciudad de `city`, en unidades², en el giro que menos mide. */
function groundOf(t: BaseTile, city: number): number {
  return Math.min(
    ...TURNS.map((turn) => {
      const scene = sceneOf(t, turn);
      let cells = 0;
      for (let i = 0; i < N * N; i++) if (scene.city[i] === city && scene.cls[i] === CLS.city) cells++;
      return cells / (RES * RES);
    }),
  );
}

/** Las casas (loseta a 0°) de cada ciudad: la ciudad la dice la celda del centro. */
function byCity(t: BaseTile, list: readonly House[]): House[][] {
  const scene = sceneOf(t, 0);
  return (t.cities ?? []).map((_, k) => list.filter(([x, y]) => scene.city[Math.floor(y * RES) * N + Math.floor(x * RES)] === k + 1));
}

/** El techo de una casa tal como se dibuja: [izquierda, arriba, derecha, abajo]. */
function roofOf(x: number, y: number, scale: number, facing: number): [number, number, number, number] {
  const points = polygonsOf(houses([[x, y, scale, facing]]).roofs).flat();
  return [Math.min(...points.map(([px]) => px)), Math.min(...points.map(([, py]) => py)), Math.max(...points.map(([px]) => px)), Math.max(...points.map(([, py]) => py))];
}

/** ¿Está el punto dentro del polígono? (par o impar de cruces, a la derecha del punto) */
function inside([px, py]: Point, poly: readonly Point[]): boolean {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [poly[i], poly[j]];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) odd = !odd;
  }
  return odd;
}

/** La distancia del punto al tramo de a a b. */
function toSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/**
 * Lo que una casa pinta, leído de los trazos que dibuja houses() (muros, techo y
 * sombra), no de survey.ts: el relleno, más medio trazo de tinta alrededor.
 */
function paintOf(house: readonly [number, number, number, number]) {
  const drawn = houses([house]);
  const polys = [drawn.walls, drawn.roofs, drawn.shade].flatMap((d) => polygonsOf(d)) as Point[][];
  return (at: Point) => polys.some((poly) => inside(at, poly) || poly.some((corner, i) => toSegment(at, corner, poly[(i + 1) % poly.length]) <= INK.building / 2));
}

/** ¿Pintan dos casas algún mismo punto? Se mira cada décimo donde se cruzan sus cajas, con la tinta. */
function paintOverlaps(a: readonly [number, number, number, number], b: readonly [number, number, number, number]): boolean {
  const reach = (h: readonly number[]) => [h[0] - HOUSE_HALF[0] * h[2] - 1, h[1] - HOUSE_HALF[1] * h[2] - 1, h[0] + HOUSE_HALF[0] * h[2] + 1, h[1] + HOUSE_HALF[1] * h[2] + 1];
  const [ra, rb] = [reach(a), reach(b)];
  const [left, top, right, bottom] = [Math.max(ra[0], rb[0]), Math.max(ra[1], rb[1]), Math.min(ra[2], rb[2]), Math.min(ra[3], rb[3])];
  const [pa, pb] = [paintOf(a), paintOf(b)];
  for (let x = left; x <= right; x += 0.1) for (let y = top; y <= bottom; y += 0.1) if (pa([x, y]) && pb([x, y])) return true;
  return false;
}

/** Los puntos de la región donde se cruzan las cajas (con su tinta) de dos casas, cada décimo. */
function* sharedPoints(a: readonly number[], b: readonly number[]): Generator<Point> {
  const reach = (h: readonly number[]) => [h[0] - HOUSE_HALF[0] * h[2] - 1, h[1] - HOUSE_HALF[1] * h[2] - 1, h[0] + HOUSE_HALF[0] * h[2] + 1, h[1] + HOUSE_HALF[1] * h[2] + 1];
  const [ra, rb] = [reach(a), reach(b)];
  for (let x = Math.max(ra[0], rb[0]); x <= Math.min(ra[2], rb[2]); x += 0.1) for (let y = Math.max(ra[1], rb[1]); y <= Math.min(ra[3], rb[3]); y += 0.1) yield [x, y];
}

/**
 * ¿Pinta `front` algo del techo de `back`, con su tinta? Leído de los trazos de
 * houses(): el techo con medio trazo alrededor, contra todo lo que pinta la otra.
 */
function roofUnder(back: House, front: House): boolean {
  const roof = polygonsOf(houses([back]).roofs) as Point[][];
  const onRoof = (at: Point) => roof.some((poly) => inside(at, poly) || poly.some((corner, i) => toSegment(at, corner, poly[(i + 1) % poly.length]) <= INK.building / 2));
  const paint = paintOf(front);
  for (const at of sharedPoints(back, front)) if (onRoof(at) && paint(at)) return true;
  return false;
}

/**
 * Cuánto del ancho del muro de `back` (el contorno de muros de houses(), sin su
 * tinta) pinta `front`: del punto tapado más a la izquierda al más a la
 * derecha, cada décimo. null si no le tapa nada.
 */
function wallUnder(back: House, front: House): number | null {
  const wall = polygonsOf(houses([back]).walls) as Point[][];
  const paint = paintOf(front);
  let [from, to] = [Infinity, -Infinity];
  for (const at of sharedPoints(back, front))
    if (wall.some((poly) => inside(at, poly)) && paint(at)) [from, to] = [Math.min(from, at[0]), Math.max(to, at[0])];
  return to >= from ? to - from : null;
}

/** Lo que pesan las 72 losetas de la caja, en el peor de los cuatro giros (como tile-art.test.ts). */
const weigh = (detail: TileDetail) =>
  Math.max(...TURNS.map((turn) => BASE_TILES.reduce((sum, t) => sum + t.count * renderToStaticMarkup(createElement(TileArt, { t, turn, uid: "u", detail })).length, 0)));

/** Las ciudades que con este c no llegan a su mínimo (townLeast de su cuota). */
function shortOf(fill: number): string[] {
  return withCities.flatMap((t) =>
    byCity(t, townOf(t, fill)).flatMap((homes, k) => {
      const least = townLeast(townQuota(groundOf(t, k + 1), fill));
      return homes.length < least ? [`${t.id}${k + 1}: ${homes.length} de ${least}`] : [];
    }),
  );
}

describe("el pueblo: las medidas salen de la regla", () => {
  it("los tamaños son la lista 1, 3/4 y 1/2, y a 96 px el techo de la de 1/2 todavía se lee (1,5 px o más de rojo)", () => {
    expect(TOWN.sizes).toEqual([1, 3 / 4, 1 / 2]);
    const [left, top, right, bottom] = roofOf(50, 50, 1 / 2, 1);
    // Sin la tinta: medio trazo por lado
    const [wide, tall] = [(right - left - INK.building) * 0.96, (bottom - top - INK.building) * 0.96];
    expect(Math.min(wide, tall)).toBeGreaterThanOrEqual(1.5);
  });

  it("la caja media es el promedio de las cajas de la lista: 168 × (1 + 9/16 + 1/4) / 3 = 101,5", () => {
    expect(TOWN_BOX).toBeCloseTo(101.5, 9);
    expect(TOWN_BOX).toBeCloseTo(TOWN.sizes.reduce((sum, s) => sum + 2 * HOUSE_HALF[0] * s * 2 * HOUSE_HALF[1] * s, 0) / 3, 9);
  });

  it("cuota = redondeo(suelo / (caja media × c)), en tercios: un tercio a cada tamaño y lo que sobra, primero a la grande y después a la mediana", () => {
    for (const ground of [0, 500, 839, 4398, 9250]) expect(townQuota(ground, 3.5), `${ground}`).toBe(Math.round(ground / (101.5 * 3.5)));
    //   Hasta «ajustes-pueblo» el resto iba a las chicas (2 → 0/0/2, 13 → 4/4/5, 26 → 8/8/10)
    expect(townShares(2)).toEqual([1, 1, 0]);
    expect(townShares(3)).toEqual([1, 1, 1]);
    expect(townShares(4)).toEqual([2, 1, 1]);
    expect(townShares(13)).toEqual([5, 4, 4]);
    expect(townShares(26)).toEqual([9, 9, 8]);
    for (let quota = 0; quota <= 60; quota++) {
      const [big, mid, small] = townShares(quota);
      expect(big + mid + small, `${quota}`).toBe(quota);
      expect(big >= mid && mid >= small && big - small <= 1, `${quota}`).toBe(true);
    }
  });

  it("el mínimo de cada ciudad: el 90 % con cuota de 6 o más, la cuota menos una con menos, y nunca menos de 2", () => {
    expect(TOWN.share).toBe(0.9);
    expect(TOWN.fullFrom).toBe(6);
    const table = Object.fromEntries([2, 3, 4, 5, 6, 7, 9, 10, 13, 26].map((quota) => [quota, townLeast(quota)]));
    expect(table).toEqual({ 2: 2, 3: 2, 4: 3, 5: 4, 6: 6, 7: 7, 9: 9, 10: 9, 13: 12, 26: 24 });
  });

  it("c es el primero de la lista 2; 2,5; 3; 3,5; 4 con que toda ciudad llega a su mínimo y el peso cabe en el presupuesto (paso 4)", () => {
    //   Lo que dio la lista desde «pueblo-montado» (bitácora de la etapa): con c = 2 no llegaban 19
    //   ciudades; desde la etapa «ultima» no llegan 17 (las dos de la I, ahora dos tapas como la de
    //   la E, sí llegan con c = 2; no es un umbral, es el recuento, y c sigue saliendo 3); con 2,5, la F (13 de 16), la G (16 de 17), la N (16 de 17) y la O (15 de 16);
    //   con 3 todas llegan, y el peso queda bajo el presupuesto. Hasta «pueblo-montado» salía 3,5:
    //   con lo pintado sin tocarse nunca, la F, la N y la P frenaban el 3.
    expect(TOWN.fills).toEqual([2, 2.5, 3, 3.5, 4]);
    const chosen = TOWN.fills.indexOf(TOWN.fill);
    expect(chosen).toBeGreaterThanOrEqual(0);
    for (const fill of TOWN.fills.slice(0, chosen)) expect(shortOf(fill), `c = ${fill}`).not.toEqual([]);
    expect(shortOf(TOWN.fill)).toEqual([]);
    // Lo de arriba, comprobado
    expect(TOWN.fill).toBe(3);
    expect(shortOf(2).length).toBe(17);
    expect(shortOf(2.5)).toEqual(["F1: 13 de 16", "G1: 16 de 17", "N1: 16 de 17", "O1: 15 de 16"]);
    // El peso de la caja con el c elegido (la tabla horneada es townOf con ese c: ver «sale igual
    // en una pasada»). Los c de antes ya no valen por su mínimo, así que no hace falta pesarlos.
    expect(TOWN.budget).toEqual({ full: 280_000, mini: 160_000 });
    expect(weigh("full")).toBeLessThanOrEqual(TOWN.budget.full);
    expect(weigh("mini")).toBeLessThanOrEqual(TOWN.budget.mini);
  });
});

describe("el pueblo: montarse, solo muro y a lo más medio muro, y lado a lado sin tocarse", () => {
  // La de atrás, de tamaño 1, en (50, 50): su techo baja hasta 52,2 y su muro va de x = 42,8 a 56,8
  // (mirando a la derecha), 14 de ancho.
  it("el ancho del muro sale de la silueta: 14·s (de x − 7,2·s a x + 6,8·s); se puede tapar la mitad", () => {
    expect(wallWidth(1)).toBeCloseTo(14, 9);
    expect(wallWidth(3 / 4)).toBeCloseTo(10.5, 9);
    expect(wallWidth(1 / 2)).toBeCloseTo(7, 9);
  });

  it("con los pies a menos de un paso V, lado a lado: lo pintado no se toca", () => {
    // Al mismo pie: los dos techos llegan al borde de su caja y sus tintas se pisan; con un punto de aire, no
    expect(sitsWell([50, 50, 1], [65, 50, 1])).toBe(false);
    expect(sitsWell([50, 50, 1], [66, 50, 1])).toBe(true);
    // A 1,3 de pie (menos que V = 1,4): manda drawnApart
    expect(sitsWell([50, 50, 1], [60, 51.3, 1])).toBe(drawnApart([50, 50, 1], [60, 51.3, 1]));
    expect(sitsWell([50, 50, 1], [60, 51.3, 1])).toBe(false);
    // Da lo mismo en qué orden se le pasen
    expect(sitsWell([66, 50, 1], [50, 50, 1])).toBe(true);
  });

  it("montada en diagonal, sobre el muro: va, mire cada una a donde mire", () => {
    for (const front of [[59, 59, 1], [60, 59, 1], [57, 60, 1]] as const) {
      expect(mountsWell([50, 50, 1], front), `${front}`).toBe(true);
      expect(sitsWell([50, 50, 1], front), `${front}`).toBe(true);
      expect(sitsWell(front, [50, 50, 1]), `${front}`).toBe(true);
      // De verdad se pintan encima: no es un par suelto
      expect([1, -1].some((fa) => [1, -1].some((fb) => paintOverlaps([50, 50, 1, fa], [front[0], front[1], 1, fb]))), `${front}`).toBe(true);
    }
  });

  it("si le pisa el techo (o su tinta), no va", () => {
    const front = [58, 55, 1] as const;
    expect([1, -1].some((fb) => houseShapes(front, 1).some((piece) => !piecesApart(piece, houseShapes([50, 50, 1], fb)[0], INK.building)))).toBe(true);
    expect(mountsWell([50, 50, 1], front)).toBe(false);
    expect(sitsWell([50, 50, 1], front)).toBe(false);
  });

  it("si le tapa más de medio muro, no va, aunque el techo quede libre", () => {
    // Casi delante: el techo de atrás queda a 2,4 del de adelante, pero el muro se tapa casi entero
    const front = [52, 60, 1] as const;
    expect([1, -1].every((fb) => [1, -1].every((ff) => houseShapes(front, ff).every((piece) => piecesApart(piece, houseShapes([50, 50, 1], fb)[0], INK.building))))).toBe(true);
    expect(Math.max(...[1, -1].flatMap((fb) => [1, -1].map((ff) => wallCovered([50, 50, 1], fb, front, ff))))).toBeGreaterThan(wallWidth(1) / 2);
    expect(mountsWell([50, 50, 1], front)).toBe(false);
  });

  it("las piezas con que survey.ts mide una casa son las esquinas que dibuja houses(), mire a donde mire", () => {
    for (const scale of TOWN.sizes)
      for (const facing of [1, -1]) {
        const drawn = houses([[50, 50, scale, facing]]);
        const corners = [drawn.walls, drawn.roofs, drawn.shade].flatMap((d) => polygonsOf(d)).flat();
        const pieces = houseShapes([50, 50, scale], facing).flat();
        // Cada esquina dibujada cae dentro de alguna pieza o en su borde (al décimo, como redondea outline)
        const shapes = houseShapes([50, 50, scale], facing);
        const onOrIn = (at: Point) => shapes.some((shape) => inside(at, shape) || shape.some((corner, i) => toSegment(at, corner, shape[(i + 1) % shape.length]) <= 0.05 + 1e-9));
        for (const [x, y] of corners) expect(onOrIn([x, y]), `× ${scale}, ${facing}: ${x},${y}`).toBe(true);
        // Y las piezas no salen de lo dibujado: cada esquina suya es una esquina dibujada
        for (const [px, py] of pieces) expect(corners.some(([x, y]) => Math.abs(px - x) <= 0.05 + 1e-9 && Math.abs(py - y) <= 0.05 + 1e-9), `× ${scale}, ${facing}: ${px},${py}`).toBe(true);
      }
  });

  it("cada par de casas de verdad, en los cuatro giros y como se dibuja: lado a lado sin tocarse, o montada sobre el muro, nunca el techo, a lo más medio muro", () => {
    let pairs = 0;
    let mounted = 0;
    for (const t of withCities)
      for (const turn of TURNS) {
        const list = housesOf(t, turn);
        list.forEach((back, i) =>
          list.slice(i + 1).forEach((front) => {
            pairs++;
            const [bx, by, bs] = back;
            const [fx, fy, fs] = front;
            if (Math.abs(fx - bx) >= HOUSE_HALF[0] * (bs + fs) + 1 || Math.abs(fy - by) >= HOUSE_HALF[1] * (bs + fs) + 1) return;
            const name = `${t.id} ${turn}°: ${fx},${fy} sobre ${bx},${by}`;
            // housesOf entrega de atrás hacia adelante: el pie de la de adelante no queda más arriba
            expect(houseFoot(front), name).toBeGreaterThanOrEqual(houseFoot(back));
            if (houseFoot(front) - houseFoot(back) < STEP.y - 1e-9) {
              expect(paintOverlaps(back, front), name).toBe(false);
              return;
            }
            // El techo de la de atrás, con su tinta, no lo pinta la de adelante
            expect(roofUnder(back, front), name).toBe(false);
            const covered = wallUnder(back, front);
            if (covered === null) return;
            mounted++;
            // Y a lo ancho le tapa a lo más medio muro (con un décimo por el redondeo de los trazos)
            expect(covered, name).toBeLessThanOrEqual(wallWidth(bs) / 2 + 0.1 + 1e-9);
          }),
        );
      }
    expect(pairs).toBeGreaterThan(5000);
    // Que la regla se ejercite: hay casas montadas de verdad (pares que se tapan muro, sumados en
    // los cuatro giros: 54 al cerrar «pueblo-montado»). Antes de «pueblo-montado» no había ninguna.
    expect(mounted).toBeGreaterThan(50);
  });
});

describe("el pueblo: se pinta de atrás hacia adelante", () => {
  /**
   * Los trazos de las casas, en el orden del marcado: [color, subtrazos]. Van
   * del primer muro hasta la piedra de las torres, que se pinta después.
   */
  const builtPaths = (svg: string) => {
    const from = svg.indexOf('fill="var(--tg-building)"');
    const group = svg.slice(svg.lastIndexOf("<path", from), svg.indexOf('fill="var(--tg-stone)"', from));
    return [...group.matchAll(/<path d="([^"]*)" fill="(var\(--tg-(?:building|roof|shade)\))"/g)].map(([, d, fill]) => ({ fill, parts: d.split(/(?=M)/) }));
  };

  it("en el marcado de cada loseta, cada casa sale entera (muro, techo y sombra) antes que cualquier casa que la tape, y nunca en el mismo trazo", () => {
    let checked = 0;
    let layered = 0;
    for (const detail of ["full", "mini"] as const)
      for (const t of withCities)
        for (const turn of TURNS) {
          const name = `${t.id} ${turn}° ${detail}`;
          const paths = builtPaths(renderToStaticMarkup(createElement(TileArt, { t, turn, uid: "u", detail })));
          const list = housesOf(t, turn);
          // Dónde quedó cada pieza de cada casa: el número de trazo en el marcado
          const where = list.map((house) => {
            const drawn = houses([house]);
            const pieces = [["var(--tg-building)", drawn.walls], ["var(--tg-roof)", drawn.roofs], ...(detail === "full" ? [["var(--tg-shade)", drawn.shade]] : [])];
            return pieces.map(([fill, part]) => {
              const at = paths.flatMap((path, k) => (path.fill === fill ? path.parts.filter((p) => p === part).map(() => k) : []));
              expect(at, `${name}: ${part}`).toHaveLength(1);
              return at[0];
            });
          });
          // Muro, techo y sombra de una casa, en ese orden
          where.forEach((ks) => expect([...ks].sort((a, b) => a - b), name).toEqual(ks));
          list.forEach((back, i) =>
            list.slice(i + 1).forEach((front, j) => {
              if (!paintOverlaps(back, front)) return;
              checked++;
              // Lo que se pinta encima va después: lo último de la de atrás antes que lo primero de la de adelante
              expect(Math.max(...where[i]), `${name}: ${front} tapa a ${back}`).toBeLessThan(Math.min(...where[i + 1 + j]));
              if (where[i][0] !== where[0][0] || where[i + 1 + j][0] !== where[0][0]) layered++;
            }),
          );
          // Dentro de un mismo trazo, las casas van de atrás hacia adelante
          paths.forEach((path) => {
            const order = list.map((house, i) => ({ i, at: path.parts.indexOf(houses([house])[path.fill === "var(--tg-building)" ? "walls" : path.fill === "var(--tg-roof)" ? "roofs" : "shade"]) })).filter(({ at }) => at >= 0);
            expect(order.map(({ i }) => i), name).toEqual([...order].sort((a, b) => a.at - b.at).map(({ i }) => i));
          });
        }
    // La prueba mira de verdad: hay casas cuyo dibujo se toca (198 pares entre full y mini, en los
    // cuatro giros, al cerrar «pueblo-montado»), y algunas van en capas aparte
    expect(checked).toBeGreaterThan(190);
    expect(layered).toBeGreaterThan(0);
  });

  it("una loseta donde nada se monta sale con los tres trazos de siempre", () => {
    // La D: dos casas que no se tocan; el pueblo cabe en el trío de la iglesia, la granja y el caserío
    const t = withCities.find((tile) => tile.id === "D")!;
    for (const turn of TURNS) {
      const paths = builtPaths(renderToStaticMarkup(createElement(TileArt, { t, turn, uid: "u", detail: "full" })));
      expect(paths.map(({ fill }) => fill), `${turn}°`).toEqual(["var(--tg-building)", "var(--tg-roof)", "var(--tg-shade)"]);
    }
  });
});

describe("el pueblo: dónde van", () => {
  it("cada casa es de un tamaño de la lista, va en un punto de la retícula (i·H, j·V) y cabe entera en su ciudad en los cuatro giros, sin tocar nada y a FRAME_GAP del marco", () => {
    let count = 0;
    for (const t of withCities)
      byCity(t, housesOf(t, 0)).forEach((homes, k) => {
        const fits = fitsOf(t, k + 1);
        for (const [x, y, scale] of homes) {
          const name = `${t.id}, ciudad ${k + 1}: casa en ${x},${y}`;
          expect(TOWN.sizes, name).toContain(scale);
          expect(Math.abs(x - Math.round(x / STEP.x) * STEP.x), name).toBeLessThanOrEqual(TENTH / 2);
          expect(Math.abs(y - Math.round(y / STEP.y) * STEP.y), name).toBeLessThanOrEqual(TENTH / 2);
          expect(fits([x, y], scale), name).toBe(true);
          count++;
        }
      });
    // La prueba mira de verdad: todas las casas del catálogo
    expect(count).toBeGreaterThan(150);
  });

  it("no son hileras: en las ciudades grandes ninguna fila junta muchas casas, como en una plantación", () => {
    //   El pueblo en hileras ponía varias casas por fila (5 en la última calle de la C). Aquí, en
    //   una ciudad de 10 casas o más, ninguna fila (misma y) junta más de 3.
    for (const t of withCities)
      byCity(t, housesOf(t, 0)).forEach((homes, k) => {
        if (homes.length < 10) return;
        const rows = new Map<number, number>();
        for (const [, y] of homes) rows.set(y, (rows.get(y) ?? 0) + 1);
        expect(Math.max(...rows.values()), `${t.id}, ciudad ${k + 1}`).toBeLessThanOrEqual(3);
      });
  });
});

describe("el pueblo: cuántas", () => {
  it("cada ciudad llega a su mínimo sin pasar su cuota, y de mayor a menor: nunca más grandes ni más medianas que lo que les toca", () => {
    for (const t of withCities)
      byCity(t, housesOf(t, 0)).forEach((homes, k) => {
        const name = `${t.id}, ciudad ${k + 1}`;
        const quota = townQuota(groundOf(t, k + 1));
        const [big, mid] = townShares(quota);
        const of = (scale: number) => homes.filter(([, , s]) => s === scale).length;
        expect(homes.length, name).toBeLessThanOrEqual(quota);
        expect(homes.length, name).toBeGreaterThanOrEqual(townLeast(quota));
        // Lo que una talla no pone pasa a la siguiente, nunca a una más grande
        expect(of(1), name).toBeLessThanOrEqual(big);
        expect(of(1) + of(3 / 4), name).toBeLessThanOrEqual(big + mid);
      });
  });

  it("la pasada de relleno: en una ciudad que no llega a su cuota, ningún candidato que queda admite una casa de 1/2", () => {
    //   La regla 3 de «ajustes-pueblo»: lo que falta se intenta de nuevo con 1/2 sobre los
    //   candidatos que quedan. Se rehace aquí desde afuera, con la retícula y la regla de cabida
    //   de esta prueba: si encontrara un sitio, townOf estaría dejando casas sin poner. Desde
    //   «pueblo-montado» (c = 3) les falta a la F (13 de 14) y a las de un lado de cuota 3 que
    //   ponen 2 (D, E, H, K, L).
    let short = 0;
    for (const t of withCities) {
      const all = housesOf(t, 0);
      byCity(t, all).forEach((homes, k) => {
        if (homes.length >= townQuota(groundOf(t, k + 1))) return;
        short++;
        const fits = fitsOf(t, k + 1);
        const taken = new Set(homes.map(([x, y]) => `${x} ${y}`));
        for (let j = 0; j * STEP.y <= 100; j++)
          for (let i = 0; i * STEP.x <= 100; i++) {
            const at: Point = [Math.round(i * STEP.x * 10) / 10, Math.round(j * STEP.y * 10) / 10];
            if (taken.has(`${at[0]} ${at[1]}`) || !fits(at, 1 / 2)) continue;
            const sits = all.every(([x, y, s]) => TURNS.every((turn) => sitsWell([...turnPoint([x, y], turn), s], [...turnPoint(at, turn), 1 / 2])));
            expect(sits, `${t.id}, ciudad ${k + 1}: cabría una de 1/2 en ${at}`).toBe(false);
          }
      });
    }
    // La prueba mira de verdad: hay ciudades a las que les falta
    expect(short).toBeGreaterThan(0);
  });

  it("toda ciudad lleva dos casas o más: nunca una sola", () => {
    for (const t of withCities) byCity(t, housesOf(t, 0)).forEach((homes, k) => expect(homes.length, `${t.id}, ciudad ${k + 1}`).toBeGreaterThanOrEqual(VILLAGE.least));
  });

  it("cuántas lleva cada loseta, y de qué tamaño (grandes/medianas/chicas; si cambias una ciudad o una regla, esto te dice cuál cambió)", () => {
    const counts = Object.fromEntries(
      withCities.map((t) => [t.id, byCity(t, housesOf(t, 0)).map((homes) => TOWN.sizes.map((scale) => homes.filter(([, , s]) => s === scale).length).join("/")).join(" + ")]),
    );
    expect(counts).toEqual({
      C: "10/10/10",
      D: "0/2/0",
      E: "0/1/1",
      F: "5/3/5",
      G: "5/5/5",
      H: "0/1/1 + 0/1/1",
      // Desde la etapa «ultima» la ciudad del norte de la I es la tapa de la E (hasta ahí, 0/1/2)
      I: "0/2/1 + 0/1/2",
      J: "0/1/2",
      K: "0/1/1",
      L: "0/2/0",
      M: "5/5/4",
      N: "4/2/9",
      O: "5/5/4",
      P: "3/3/9",
      Q: "7/6/6",
      R: "7/7/7",
      S: "7/6/6",
      T: "7/7/6",
    });
  });

  it("sale igual en una pasada: repartir dos veces da lo mismo, y es lo que guarda la tabla", () => {
    for (const t of withCities) {
      const once = townOf(t);
      expect(townOf(t), t.id).toEqual(once);
      expect(housesOf(t, 0).map(([x, y, scale]) => `${x} ${y} ${scale}`).sort(), t.id).toEqual(once.map(([x, y, scale]) => `${x} ${y} ${scale}`).sort());
    }
  });
});
