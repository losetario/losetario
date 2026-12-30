import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SAVED_EDGES from "../test/base-edges.json?raw";
import { CHURCH, FRAME_GAP, gateTowersOf, HAMLET_GAP, HAMLET_SCALE, hamletOf, HOUSE_HALF, INK, inkAttr, KEEP, keepOf, PLAZA, plazaGap, ROAD, SHIELD, shieldOf, STEP, TOWER, towersOf, turnPoint, TWIN_MEET, WALL, type Point } from "./fixtures";
import { abbeyRoadOf, CHURCH_ART, fixedLayers } from "./layers";
import { flatten, inside, steps, turnPath, type Pt } from "./paths";
import { boxSum, N, polygonsOf, RES, rowSums } from "../tools/raster";
import { fewHousesOf, gateOf, housesOf, tuftsOf, wallsOf } from "./scenery";
import { houseFoot, houses, townLayers } from "./shapes";
import { allowSlowTests } from "./slow.fixture";
import { drawnAt } from "./spots";
import { CLS, HOUSE_GAP, sceneOf, VILLAGE } from "../tools/survey";
import { BASE_TILES, CITY_PATH, ROADS, tileById, TURNS, type BaseTile, type Edge, type TileId, type Turn } from "./tiles";
import { detailFor, MICRO_BELOW_PX, MINI_BELOW_PX, TileArt, tileDrawing, TileSvg, type FieldTint, type TileDetail } from "./TileArt";
import { fieldLabels } from "./tints";

// Revisa qué tapa cada pieza del dibujo, celda por celda, en los cuatro giros.
allowSlowTests();

const SIDES = ["n", "e", "s", "w"] as const;
const KINDS: readonly Edge[] = ["ciudad", "camino", "campo"];

/**
 * Los lados de una loseta ya girada, leídos del archivo congelado
 * test/base-edges.json (no de BASE_TILES, que es lo que se prueba) y girados a
 * mano: cada cuarto de vuelta, lo del oeste pasa al norte. src/base-edges.test.ts
 * fija que el archivo no cambie sin querer.
 */
const FROZEN = new Map((JSON.parse(SAVED_EDGES) as { id: TileId; edges: Edge[] }[]).map(({ id, edges }) => [id, edges]));
function frozenEdges(letter: TileId, turn: Turn): Record<(typeof SIDES)[number], Edge> {
  let [n, e, s, w] = FROZEN.get(letter)!;
  for (let k = 0; k < turn / 90; k++) [n, e, s, w] = [w, n, e, s];
  return { n, e, s, w };
}
const render = (t: BaseTile, turn: Turn, uid = "u", detail: TileDetail = "full", tints?: readonly FieldTint[]) => renderToStaticMarkup(createElement("svg", null, createElement(TileArt, { t, turn, uid, detail, tints })));
const every = BASE_TILES.flatMap((t) => TURNS.map((turn) => ({ t, turn, name: `${t.id} ${turn}°` })));

/** Los bordes que quedan dibujados: se leen del SVG, no de los datos. */
const attribute = (tag: string, name: string) => new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1];
const pathWith = (svg: string, name: string, value: string) => (svg.match(/<path[^>]*>/g) ?? []).find((tag) => attribute(tag, name) === value);

/** Los puntos donde un trazo empieza o termina cada tramo (sus nudos, sin los puntos de control). */
function knots(path: string): Point[] {
  const out: Point[] = [];
  let [x, y] = [0, 0];
  for (const [, command, body] of path.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const values = (body.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === "Z") continue;
    if (command === "H") x = values[0];
    else if (command === "V") y = values[0];
    else [x, y] = values.slice(-2);
    out.push([x, y]);
  }
  return out;
}
const spun = ([x, y]: Point, turn: Turn): Point => {
  let point: Point = [x, y];
  for (let k = 0; k < turn / 90; k++) point = [100 - point[1], point[0]];
  return point;
};
const has = (points: Point[], [x, y]: Point) => points.some((point) => Math.hypot(point[0] - x, point[1] - y) < 0.01);
const CORNERS = { n: [[0, 0], [100, 0]], e: [[100, 0], [100, 100]], s: [[100, 100], [0, 100]], w: [[0, 100], [0, 0]] } as const;
const MIDDLE = { n: [50, 0], e: [100, 50], s: [50, 100], w: [0, 50] } as const;

describe("losetas: la geometría manda", () => {
  it("por cada lado sale lo que dice el archivo congelado de lados, en el mismo punto, en los cuatro giros", () => {
    for (const { t, turn, name } of every) {
      // El dibujo sale ya girado: los nudos se leen tal cual del SVG
      const svg = render(t, turn);
      const roadTag = pathWith(svg, "stroke", "var(--tg-road)");
      const cityTag = pathWith(svg, "fill", "var(--tg-city)");
      expect(Boolean(roadTag), name).toBe(Boolean(t.roads));
      expect(Boolean(cityTag), name).toBe(Boolean(t.cities));
      const roads = roadTag ? knots(attribute(roadTag, "d")!) : [];
      const cityKnots = cityTag ? knots(attribute(cityTag, "d")!) : [];
      expect(FROZEN.has(t.id), `${name}: falta en test/base-edges.json`).toBe(true);
      const edges = frozenEdges(t.id, turn);
      for (const side of SIDES) {
        const kind = edges[side];
        expect(KINDS, `${name}: test/base-edges.json trae un borde desconocido`).toContain(kind);
        expect(has(roads, MIDDLE[side]), `${name} ${side}: camino`).toBe(kind === "camino");
        const middle = MIDDLE[side];
        const inside: Point = [middle[0] * 0.96 + 2, middle[1] * 0.96 + 2];
        const drawn = drawnAt(t.id, turn, ...inside);
        expect(drawn, `${name} ${side}`).toBe({ ciudad: "city", camino: "road", campo: "field" }[kind]);
        if (kind === "ciudad") for (const corner of CORNERS[side]) expect(has(cityKnots, corner), `${name} ${side}: la ciudad llena el lado`).toBe(true);
      }
    }
  });

  it("girar la loseta gira su dibujo punto por punto, sin ningún transform adentro", () => {
    for (const { t, turn, name } of every) {
      const svg = render(t, turn);
      expect(svg, name).not.toMatch(/transform/i);
      const near = (drawn: Point[], wanted: Point[]) => drawn.length === wanted.length && wanted.every((point) => has(drawn, point));
      const cityTag = pathWith(svg, "fill", "var(--tg-city)");
      if (cityTag) {
        const wanted = knots((t.cities ?? []).map(CITY_PATH).join("")).map((point) => spun(point, turn));
        expect(near(knots(attribute(cityTag, "d")!), wanted), `${name}: ciudad`).toBe(true);
      }
      const roadTag = pathWith(svg, "stroke", "var(--tg-road)");
      if (roadTag) {
        // El camino de la abadía es el único que no gira entero: se corta donde entra a la iglesia, que no gira
        const wanted = t.monastery ? knots(t.roads!.map((road) => abbeyRoadOf(road, turn)).join("")) : knots(t.roads!.join("")).map((point) => spun(point, turn));
        expect(near(knots(attribute(roadTag, "d")!), wanted), `${name}: camino`).toBe(true);
      }
    }
  });

  it("la muralla va por el borde de la ciudad y termina en las esquinas", () => {
    const tokens = (path: string) => (path.match(/[A-Z]|-?\d*\.?\d+/g) ?? []).join(" ");
    for (const t of BASE_TILES) {
      const walls = wallsOf(t);
      const outline = tokens((t.cities ?? []).map(CITY_PATH).join(""));
      for (const { path } of walls) {
        // Cada extremo está en una esquina de la loseta. (Hasta la etapa «ultima» se aceptaba también el
        // punto donde se separaban las dos murallas de la I, (20, 20): desde ahí la I son dos tapas que
        // salen de la esquina (0, 0), y ese punto ya no existe.)
        for (const [x, y] of knots(path)) expect([0, 100].includes(x) && [0, 100].includes(y), `${t.id} ${x},${y}`).toBe(true);
        // Y su curva es la misma del contorno de la ciudad: los mismos puntos de control. Toda muralla
        // tiene curva (el muro recto que compartían las dos ciudades de la I ya no está).
        const curve = /[QC][^A-Z]*/.exec(path)?.[0];
        expect(curve, `${t.id}: ${path}`).toBeDefined();
        if (!curve) continue;
        const numbers = tokens(curve).split(" ");
        expect(outline, `${t.id}: ${path}`).toContain(numbers.slice(0, numbers.length - 2).join(" "));
      }
    }
  });

  it("mantiene escudos, monasterios, cruces y puertas", () => {
    for (const { t, turn, name } of every) {
      const svg = render(t, turn);
      expect(svg.includes("var(--tg-shield)"), name).toBe(Boolean(t.shield));
      expect(svg.includes(`d="${CHURCH_ART.lines}"`), name).toBe(Boolean(t.monastery));
      expect(gateOf(t, turn) !== null, name).toBe(t.id === "S" || t.id === "T");
      // La puerta y el caserío se leen del SVG, no de los datos: el arco en tinta y la plaza con su borde
      // El arco de la puerta mide 3,75 de radio (GATEHOUSE.arch) y se escribe "3.7": un décimo que no pasa del
      // radio, para que SVG lo agrande justo a medio círculo (shapes.ts, arcRadius). Hasta 0.3 era "2.9".
      expect(/<path d="M[^"]*a3\.7 3\.7[^"]*" fill="var\(--tg-edge\)" stroke="none"/.test(svg), `${name}: arco de la puerta`).toBe(t.id === "S" || t.id === "T");
      // La plaza es camino ensanchado (etapa «ultima»): relleno de camino y borde de camino. Hasta ahí era
      // de --tg-city-deep, el suelo de la ciudad, y de noche se confundía con ella
      expect(svg.includes('fill="var(--tg-road)" stroke="var(--tg-road-edge)"'), `${name}: plaza`).toBe(Boolean(t.junction));
      expect(svg, `${name}: la plaza ya no es del color de la ciudad`).not.toContain('fill="var(--tg-city-deep)" stroke="var(--tg-road-edge)"');
      // La plaza ya no lleva pozo (etapa «ajustes de la comparación»: el disco con un punto al centro se leía
      // como rotonda). El pozo era la única piedra rellena de la W y la X, que no tienen torres ni puerta.
      if (t.id === "W" || t.id === "X") expect(svg, `${name}: pozo`).not.toContain('fill="var(--tg-stone)"');
    }
  });

  it("una loseta copiada que pide escudo donde la regla no le encuentra celda se dibuja sin escudo, sin reventar", () => {
    // Desde la etapa «ubicación» del dibujo 0.4 el escudo lo ubica una regla (fixtures.ts, `shieldAt`). La
    // D no tiene ninguna celda C donde quepa: antes de este arreglo, pedirle escudo lanzaba un Error dentro
    // del render. También con la forma vieja, `{ x, y }`, que alguien en JS podría seguir pasando.
    const d = BASE_TILES.find((t) => t.id === "D")!;
    for (const shield of [true, { x: 50, y: 20 }])
      for (const turn of TURNS) {
        const copy = { ...d, shield } as BaseTile;
        expect(shieldOf(copy, turn), `D con escudo ${JSON.stringify(shield)} a ${turn}°`).toBeNull();
        expect(render(copy, turn).includes("var(--tg-shield)")).toBe(false);
      }
    // Una que sí tiene dónde (la N, sin escudo en el catálogo) lo recibe en una celda de ciudad
    const n = { ...BASE_TILES.find((t) => t.id === "N")!, shield: true } as BaseTile;
    expect(shieldOf(n, 0)).not.toBeNull();
    expect(render(n, 0).includes("var(--tg-shield)")).toBe(true);
  });
});


/** Lo que no es de una clase, sumado por filas: para saber si una caja cae entera sobre esa clase. */
const outside = (t: BaseTile, turn: Turn, cls: number) => rowSums(sceneOf(t, turn).cls.map((value) => (value === cls ? 0 : 1)));

/** La distancia de un punto a una línea quebrada. */
function reach([x, y]: Point, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let k = 1; k < line.length; k++) {
    const [ax, ay] = line[k - 1];
    const [bx, by] = line[k];
    const span = (bx - ax) ** 2 + (by - ay) ** 2;
    const along = span ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / span)) : 0;
    best = Math.min(best, Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay)));
  }
  return best;
}

/** La caja [izquierda, arriba, derecha, abajo] de unos trazos, tal como se dibujan. */
function boxOfPaths(...paths: string[]): [number, number, number, number] {
  const points = paths.flatMap((path) => polygonsOf(path).flat());
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

describe("losetas: las medidas a mano calzan con lo que se dibuja", () => {
  /**
   * Una casa dibujada, contra la caja que survey.ts le reserva (HOUSE_HALF × su
   * escala). Las esquinas se redondean al décimo, así que puede pasarse de su
   * caja en media décima y nada más.
   */
  const ROUNDING = 0.05 + 1e-9;
  function checkHouse(x: number, y: number, scale: number, facing: number, name: string) {
    const { walls, roofs, shade } = houses([[x, y, scale, facing]]);
    const [left, top, right, bottom] = boxOfPaths(walls, roofs, shade);
    const [halfWidth, halfHeight] = [Math.max(x - left, right - x), Math.max(y - top, bottom - y)];
    // Cabe en la caja…
    expect(halfWidth, name).toBeLessThanOrEqual(HOUSE_HALF[0] * scale + ROUNDING);
    expect(halfHeight, name).toBeLessThanOrEqual(HOUSE_HALF[1] * scale + ROUNDING);
    // …y la caja no le queda grande: si alguien achica la casa, la caja tiene que seguirla
    expect(halfWidth, name).toBeGreaterThan((HOUSE_HALF[0] - 0.3) * scale);
    expect(halfHeight, name).toBeGreaterThan((HOUSE_HALF[1] - 0.3) * scale);
    // Con su tinta (medio grosor hacia afuera) no pasa del aire que survey.ts deja alrededor
    expect(halfWidth + INK.building / 2, name).toBeLessThanOrEqual(HOUSE_HALF[0] * scale + HOUSE_GAP);
    expect(halfHeight + INK.building / 2, name).toBeLessThanOrEqual(HOUSE_HALF[1] * scale + HOUSE_GAP);
  }

  it("la caja de una casa (HOUSE_HALF) es la de la casa que se dibuja, mire a donde mire y del tamaño que sea", () => {
    for (const facing of [1, -1]) for (const scale of [0.6, 0.87, 1, 1.15, 1.4]) checkHouse(50, 50, scale, facing, `casa × ${scale}, mirando a ${facing}`);
  });

  it("y lo mismo cada casa de verdad: las de las 24 losetas, en los cuatro giros, donde caen", () => {
    let count = 0;
    for (const { t, turn, name } of every)
      housesOf(t, turn).forEach(([x, y, scale, facing], index) => {
        // Sin `facing`, una sí y una no miran al otro lado: igual que al dibujarlas
        checkHouse(x, y, scale, facing ?? (index % 2 ? -1 : 1), `${name}: casa en ${x},${y}`);
        count++;
      });
    // Hasta la etapa «pueblo-2» del dibujo 0.4 pedía más de 800 (eran 868 en hileras, 1000 antes).
    // Desde ahí el pueblo sale de una cuota por área y lleva 752 en los cuatro giros: pasa a 700.
    // Con lo pintado sin tocarse (revisión de «pueblo-2») son 744; el tope no cambia. Desde
    // «pueblo-montado» las casas pueden montarse y c baja de 3,5 a 3: 864 en los cuatro giros, y
    // el tope se pega al peor caso nuevo, a la decena de abajo: de 700 a 860.
    expect(count).toBeGreaterThan(860);
  });

  it("y las de la aldea, que llegan a medir casi el doble: la misma caja les sirve", () => {
    let count = 0;
    for (const { t, turn, name } of every)
      for (const [x, y, scale, facing] of fewHousesOf(t, turn)) {
        checkHouse(x, y, scale, facing, `${name}: casa de la aldea en ${x},${y}`);
        count++;
      }
    expect(count).toBeGreaterThan(100);
  });

  it("la caja de la iglesia (CHURCH.box) es la caja real de sus trazos, con su cruz y su tinta", () => {
    //   Hasta la etapa «piezas» del dibujo 0.4 esta prueba dejaba hasta un punto
    //   de aire por lado: CHURCH.box era una tabla aparte que solo tenía que
    //   contener a la iglesia. Desde ahí la caja sale de los trazos y tiene que
    //   ser justo la de ellos (con una centésima por la coma flotante).
    //
    //        ┌──── box ────┐   arriba: la punta de la cruz (su palo termina recto)
    //        │      ┼      │   a los lados y abajo: piedra, pared y techos
    //        │     ╱_╲     │   más medio trazo de tinta
    //        │ ___│_│____  │
    //        └─────────────┘
    const [left, top, right, bottom] = boxOfPaths(CHURCH_ART.stone, CHURCH_ART.building, CHURCH_ART.roofs);
    const [, crossTop] = boxOfPaths(CHURCH_ART.lines);
    const ink = INK.building / 2;
    expect(crossTop).toBeLessThan(top);
    const real = [left - ink, crossTop, right + ink, bottom + ink];
    CHURCH.box.forEach((value, k) => expect(value, `box[${k}]`).toBeCloseTo(real[k], 2));
    // Las dos cajas de drawnAt (CHURCH.parts) también salen de los trazos, más medio trazo de
    // tinta por lado:
    //   campanario        su cuerpo (el primer trazo de stone), su techo (el primero de roofs) y la cruz
    //   nave y frente     la pared de la nave, el frente con su hastial y el techo de la nave
    //   y entre las dos dan la caja entera
    const [stoneTower, stoneFront] = CHURCH_ART.stone.split(/(?=M)/);
    const [roofTower, roofNave] = CHURCH_ART.roofs.split(/(?=M)/);
    const [tl, , tr, tb] = boxOfPaths(stoneTower, roofTower);
    const [nl, nt, nr, nb] = boxOfPaths(CHURCH_ART.building, stoneFront, roofNave);
    const parts = [
      [tl - ink, crossTop, tr + ink, tb + ink],
      [nl - ink, nt - ink, nr + ink, nb + ink],
    ];
    CHURCH.parts.forEach((part, p) => part.forEach((value, k) => expect(value, `parts[${p}][${k}]`).toBeCloseTo(parts[p][k], 2)));
    CHURCH.box.forEach((value, k) =>
      expect(value, `box[${k}] = la unión de parts`).toBeCloseTo(k < 2 ? Math.min(...CHURCH.parts.map((part) => part[k])) : Math.max(...CHURCH.parts.map((part) => part[k])), 2),
    );
    // La iglesia no gira, así que basta mirarla una vez: nada de ella roza el marco
    expect(Math.min(CHURCH.box[0], CHURCH.box[1], 100 - CHURCH.box[2], 100 - CHURCH.box[3])).toBeGreaterThanOrEqual(FRAME_GAP);
  });

  it("la puerta de la iglesia va sobre el eje del camino de la A, y el monje se para en su umbral", () => {
    //   Hasta la etapa «a pedido del dueño» del dibujo 0.4 la prueba pedía la caja del edificio
    //   centrada en (50, 50), y la puerta quedaba 15 a la derecha del camino. El dueño del dibujo
    //   pidió que el camino llegue a la puerta (docs/bitacora-0.4.md). Ahora:
    //
    //     ║ ← el ramal de la A, x = 50        en x: el centro de la puerta (y del frente) en 50
    //    ███                                 en y: la caja (sin cruz ni terreno) iba centrada en 50,
    //   ─────                                y la regla de salidas la cambió dos veces:
    //
    //   1. la primera salida la subió 2 pasos V (2,8): sin eso el ladrón de la A a 0° tapaba 3,8 u²
    //      de la iglesia. El pie queda en 50 + 50,4 / 2 − 2V = 72,4
    //   2. la segunda salida acortó un paso V lo que asoma el campanario (de 8V a 7V), con el pie
    //      quieto: con 8V el arbusto (87, 30) de la A y la B, girado 270°, le tapaba 2 u². Ese
    //      arbusto era de la tabla de entonces y ya no existe (los árboles salen por regla desde
    //      la etapa de paisaje); el campanario se quedó en 7V igual, sin reabrirlo
    //
    //   Hasta la vuelta de arreglos de esa etapa la prueba pedía el centro de la caja en 50 − 2V
    //   (47,2), con el campanario de 8V. Ahora pide el pie en 72,4 y el alto en 50,4 − V = 49
    //   (el centro queda en 47,9).
    //
    //   La puerta es la figura de tinta que llega al pie del edificio; CHURCH.at es el medio de su umbral.
    const [, top, , bottom] = boxOfPaths(CHURCH_ART.stone, CHURCH_ART.building, CHURCH_ART.roofs);
    // Alto escrito en la tabla: pared 8V + hastial 10V + campanario 8V + techo 10V = 50,4
    const tall = (8 + 10 + 8 + 10) * STEP.y;
    expect(bottom).toBeCloseTo(50 + tall / 2 - 2 * STEP.y, 2);
    expect(bottom - top).toBeCloseTo(tall - STEP.y, 2);
    const doors = polygonsOf(CHURCH_ART.ink).filter((shape) => Math.abs(Math.max(...shape.map(([, y]) => y)) - bottom) < 1e-6);
    expect(doors).toHaveLength(1);
    const xs = doors[0].map(([x]) => x);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(50, 2);
    expect(CHURCH.at[0]).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, 2);
    expect(CHURCH.at[1]).toBeCloseTo(bottom, 2);
    // El ramal de la A llega a esa puerta: su eje es x = 50
    expect(steps(tileById("A").roads![0]).flatMap(({ pts }) => pts).every(([x]) => x === 50)).toBe(true);
    // La nave se lee a 36 px: ni su largo ni su alto bajan de 1,5 px (4,2 unidades)
    const [naveLeft, naveTop, naveRight, naveBottom] = boxOfPaths(CHURCH_ART.building);
    expect(Math.min(naveRight - naveLeft, naveBottom - naveTop)).toBeGreaterThanOrEqual(1.5 / 0.36);
  });

  it("toda torre de muralla está sobre su muralla, en las 24 losetas y en los cuatro giros", () => {
    let towers = 0;
    for (const { t, turn, name } of every) {
      // La muralla girada sale de girar su TRAZO (turnPath), no de girar la torre con la
      // misma función que la pone: así la prueba no se cree a sí misma.
      const lines = wallsOf(t).map((wall) => flatten(turnPath(wall.path, turn)));
      // Una sola excepción, y es de la regla, no de una medida: la torre del encuentro de la I
      // (etapa «ultima», opción (a) de la lista de quien dirige). Va sobre la diagonal, entre las
      // dos tapas, que solo se tocan en la esquina: no puede estar sobre ninguna de las dos curvas.
      // En su lugar se le pide que quede a la misma distancia de las dos y que su cuerpo (TOWER.body
      // por lado) se monte en el adarve de las dos (WALL.walk / 2 por lado): así se lee como la torre
      // donde se juntan.
      //
      //      ╲‾‾‾‾‾‾‾‾‾‾‾   adarve del norte
      //       ╲  ┌──┐
      //        │ │▲ │       el cuerpo pisa los dos adarves
      //        │ └──┘
      //        │  adarve del oeste
      const meet = t.id === "I" ? turnPoint(TWIN_MEET, turn) : null;
      for (const tower of towersOf(t, turn)) {
        towers++;
        if (meet && tower[0] === meet[0] && tower[1] === meet[1]) {
          const [a, b] = lines.map((line) => reach(tower, line));
          expect(Math.abs(a - b), `${name}: la del encuentro, igual de lejos de las dos`).toBeLessThan(0.1);
          expect(Math.max(a, b), `${name}: la del encuentro se monta en los dos adarves`).toBeLessThan(TOWER.body + WALL.walk / 2);
          continue;
        }
        expect(Math.min(...lines.map((line) => reach(tower, line))), `${name}: torre en ${tower}`).toBeLessThan(0.5);
      }
    }
    expect(towers).toBeGreaterThan(120);
  });

  it("las dos torres de la puerta van una a cada lado de ella y sobre la muralla, en los cuatro giros", () => {
    let gates = 0;
    for (const { t, turn, name } of every) {
      const gate = gateOf(t, turn);
      const towers = gateTowersOf(t, turn);
      if (!gate) {
        expect(towers, name).toEqual([]);
        continue;
      }
      gates++;
      expect(towers, name).toHaveLength(2);
      // Una a cada lado: a lo largo de la muralla, que corre de lado en los giros 0 y 180 y de arriba abajo en los otros
      const along = turn % 180 === 0 ? 0 : 1;
      expect((towers[0][along] - gate[along]) * (towers[1][along] - gate[along]), `${name}: las dos al mismo lado`).toBeLessThan(0);
      const lines = wallsOf(t).map((wall) => flatten(turnPath(wall.path, turn)));
      for (const tower of towers) {
        // Sobre la muralla en los cuatro giros. Hasta la etapa «ubicación» del dibujo 0.4 salían de una
        // tabla por giro (GATE_TOWERS) y a 0° iban 2,5 a 3 hacia la ciudad, a la altura del bloque de la
        // puerta; ahora las da una regla que camina por la curva desde la puerta (fixtures.ts).
        const off = Math.min(...lines.map((line) => reach(tower, line)));
        expect(off, `${name}: torre en ${tower}`).toBeLessThan(0.5);
      }
    }
    // La S y la T, en sus cuatro giros
    expect(gates).toBe(8);
  });

  it("cada ciudad tiene sus casas adentro: 2 o más, y las ciudades de banda (F y G), 10 o más", () => {
    //   Hasta la etapa «pueblo» del dibujo 0.4 pedía 4 o más por ciudad: era lo que dejaba el
    //   poblador de 0.2, que en las ciudades de un lado ponía 4 casas de 0,5 en una fila, montadas
    //   de a pares. Desde ahí el pueblo sale de la regla R5 (tools/town.test.ts): en la etapa
    //   «pueblo», casas de 5/8 en hileras que no se tocan; desde «pueblo-2», casas sueltas de 1, 3/4
    //   y 1/2 por cuota de área, a FRAME_GAP del marco. En las ciudades de un lado van 2 (antes 4).
    //   El piso que queda es el de la regla: nunca una sola (VILLAGE.least, 2). La banda sigue con
    //   10 o más (F 11, G 13; desde «pueblo-montado», con casas que se montan, F 13 y G 15).
    for (const t of BASE_TILES) {
      if (!t.cities) continue;
      const homes = housesOf(t, 0);
      const counted = new Set<number>();
      t.cities.forEach((city, k) => {
        const outline = flatten(CITY_PATH(city));
        const mine = homes.map((house, index) => (inside([house[0], house[1]], outline) ? index : -1)).filter((index) => index >= 0);
        expect(mine.length, `${t.id}, ciudad ${k + 1}`).toBeGreaterThanOrEqual(VILLAGE.least);
        mine.forEach((index) => counted.add(index));
      });
      // Ninguna casa queda fuera de toda ciudad
      expect(counted.size, t.id).toBe(homes.length);
      if (t.cities.some((city) => city.kind === "band")) expect(homes.length, `${t.id}: ciudad de banda`).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("losetas: los adornos no mienten ni estorban", () => {
  it("ninguna pieza tapa lo que no debe, en ningún giro: ni torre sobre camino, ni árbol sobre muralla, ni escudo sobre torre", () => {
    for (const { t, turn, name } of every) expect(sceneOf(t, turn).clashes, name).toEqual([]);
  });

  it("cada casa cae entera sobre suelo de ciudad (ni muralla, ni torre, ni puerta, ni escudo) y a FRAME_GAP o más del marco", () => {
    for (const { t, turn, name } of every) {
      const notCity = outside(t, turn, CLS.city);
      for (const [x, y, scale] of housesOf(t, turn)) {
        const [hw, hh] = [HOUSE_HALF[0] * scale, HOUSE_HALF[1] * scale];
        // Con el aire que survey.ts le deja a cada casa (HOUSE_GAP): ahí cabe su tinta y lo que el redondeo la corra
        expect(boxSum(notCity, x - hw - HOUSE_GAP, y - hh - HOUSE_GAP, x + hw + HOUSE_GAP, y + hh + HOUSE_GAP), `${name}: casa en ${x},${y}`).toBe(0);
        // Hasta la etapa «pueblo» del dibujo 0.4 pedía 2 o más (el margen de 0.2, «como en la caja»).
        // Desde ahí la casa es como todo lo construido: FRAME_GAP (2,5). Se aprieta, no se afloja.
        // (con una milésima de holgura: la resta de décimos no da justo en coma flotante)
        expect(Math.min(x - hw, y - hh, 100 - x - hw, 100 - y - hh), `${name}: casa en ${x},${y}`).toBeGreaterThanOrEqual(FRAME_GAP - 0.001);
      }
    }
  });

  it("las casas van de la más lejana a la más cercana, y son las mismas en los cuatro giros", () => {
    // Desde «pueblo-montado» la más lejana es la de pie más arriba (y + 5,6·s, el pie de su caja),
    // y al mismo pie la de menor x: así se pintan, de atrás hacia adelante. Antes se miraba el centro.
    for (const t of BASE_TILES) {
      const home = housesOf(t, 0).map(([x, y, scale]) => `${x} ${y} ${scale}`).sort();
      for (const turn of TURNS) {
        const houses = housesOf(t, turn);
        houses.forEach((house, k) => {
          if (!k) return;
          const [foot, before] = [houseFoot(house), houseFoot(houses[k - 1])];
          expect(foot, `${t.id} ${turn}°`).toBeGreaterThanOrEqual(before);
          if (foot === before) expect(house[0], `${t.id} ${turn}°`).toBeGreaterThan(houses[k - 1][0]);
        });
        const back = houses.map(([x, y, scale]) => `${turnPoint(turnPoint([x, y], ((360 - turn) % 360) as Turn), 0).join(" ")} ${scale}`).sort();
        expect(back, `${t.id} ${turn}°`).toEqual(home);
      }
    }
  });

  it("toda ciudad tiene casas", () => {
    // 4 → 2 en la etapa «pueblo» del dibujo 0.4: ver «cada ciudad tiene sus casas adentro»
    for (const t of BASE_TILES) if (t.cities) expect(housesOf(t, 0).length, t.id).toBeGreaterThanOrEqual(VILLAGE.least);
  });

  it("las matas caen sobre pasto limpio, en los cuatro giros", () => {
    for (const { t, turn, name } of every) {
      const notGrass = outside(t, turn, CLS.grass);
      for (const [x, y] of tuftsOf(t, turn)) expect(boxSum(notGrass, x - 2, y - 2.6, x + 3.6, y + 0.4), `${name}: mata en ${x},${y}`).toBe(0);
    }
  });

  it("nada alto se sale ni roza el marco: torres, torre del homenaje y escudo caben enteros en los cuatro giros", () => {
    for (const { t, turn, name } of every) {
      for (const [x, y] of [...towersOf(t, turn), ...gateTowersOf(t, turn)]) {
        expect(y - TOWER.tip, `${name}: torre en ${x},${y}`).toBeGreaterThanOrEqual(FRAME_GAP);
        expect(Math.min(x - TOWER.eave, 100 - x - TOWER.eave, 100 - y - TOWER.foot), `${name}: torre en ${x},${y}`).toBeGreaterThanOrEqual(FRAME_GAP);
      }
      const keep = keepOf(t, turn);
      if (keep) expect(Math.min(keep[1] - KEEP.tip, keep[0] - KEEP.eave, 100 - keep[0] - KEEP.eave, 100 - keep[1] - KEEP.foot - KEEP.sag), `${name}: torre del homenaje`).toBeGreaterThanOrEqual(FRAME_GAP);
      const mark = shieldOf(t, turn);
      if (mark) {
        const [x, y] = mark;
        expect(Math.min(y - SHIELD.top - SHIELD.edge, x - SHIELD.half - SHIELD.edge, 100 - x - SHIELD.half - SHIELD.edge, 100 - y - SHIELD.foot - SHIELD.edge), `${name}: escudo`).toBeGreaterThanOrEqual(FRAME_GAP);
      }
    }
  });

  /** La casa del caserío más lejana de su cruce, hoy (unidades, del cruce al centro de la casa). */
  const FARTHEST_TODAY = 18.8;

  it("el caserío va donde se juntan los caminos: una casa por cada camino que llega, dentro de su hueco, en la malla de pasos H y cerca del cruce", () => {
    //   Hasta la etapa «ubicación» del dibujo 0.4 eran cuatro casas de tabla y una quinta en la W,
    //   también de tabla, giro por giro. Desde ahí salen de una regla (R5 del brief): una casa en el
    //   hueco entre cada par de caminos vecinos. Dónde, dentro del hueco, cambió varias veces: tocando
    //   la plaza redonda sobre la bisectriz (hasta «ultima»), a la menor distancia sobre la bisectriz
    //   que dejara HAMLET_GAP a la plaza cuadrada («ultima»), y además sin pisar el camino (junta con
    //   «caminos del 0.3»). Desde «casas del cruce» (2026-12-29, a pedido del dueño) la casa va en el
    //   punto libre más cercano al cruce de todo su hueco, en una malla de pasos H desde el cruce
    //   (fixtures.ts, hamletSpot), y mide 3/4. Aquí se pide lo que se ve desde afuera: el tamaño, que
    //   cada casa caiga en la malla y dentro de un hueco, una por hueco, y que ninguna se aleje del
    //   cruce más que hoy. Que sea de verdad el punto libre MÁS cercano lo mide la prueba de abajo,
    //   con cuentas propias.
    expect(HAMLET_SCALE).toBe(3 / 4);
    let houses = 0;
    // La casa más lejana de hoy, del cruce a su centro, en unidades: un trinquete. Si un cambio
    // aleja una casa más que esto, hay que mirar la lámina antes de mover el número.
    let farthest = 0;
    for (const { t, turn, name } of every) {
      const village = hamletOf(t, turn);
      expect(village !== null, name).toBe(Boolean(t.junction));
      if (!village) continue;
      expect(drawnAt(t.id, turn, village.at[0], village.at[1]), name).toBe("block");
      const edges = frozenEdges(t.id, turn);
      const roads = (["n", "e", "s", "w"] as const).filter((side) => edges[side] === "camino");
      // R5 pide una casa por camino. Se cumple en la W (3) y la X (4). La L, con tres caminos, lleva dos,
      // y desde la etapa «a pedido del dueño» es parte de la regla, escrita: un hueco que da a una ciudad
      // no lleva casa si la casa no cabe entre el camino y la muralla. Con la plaza de 6H (etapa «ajustes
      // de la comparación») la casa del hueco norte de la L, a 3/4 y a 9H, ya no pisa la muralla, pero
      // deja el campo F5 con un paso de 1, 2, 1 y 2 a 0°, 90°, 180° y 270° (pide 4); a 7/8 y a 1 es peor.
      // Eran las tres escalas de la lista del caserío, una sola para las tres losetas; desde «casas del
      // cruce» la escala es fija, 3/4 (HAMLET_SCALE). A 1/2 el F5 sí pasa (3,1 px de alto a 56 px,
      // sobre el límite de 1,5 px que quien dirige aceptó al cerrar «a pedido del dueño»), pero 1/2
      // no estaba en la lista, y quien dirige decidió al juntar los ajustes no abrir una escala
      // aparte para una sola casa (bitácora, «junta de los ajustes de la comparación»). Si cambia esa
      // escala o la regla del hueco que da a una ciudad, este 2 puede pasar a 3. Se nombra aquí con
      // su letra, a propósito, y no con la misma cuenta que hace fixtures.ts. (En «ultima» la plaza
      // pasó a cuadrada y la escala a 1; en la junta, a 7/8; desde «casas del cruce», 3/4 fija. La
      // casa que falta en la L no se volvió a medir, porque quien dirige pidió no reabrir esa parte.)
      const expected: Record<string, number> = { L: 2, W: 3, X: 4 };
      expect(roads.length, name).toBe(t.id === "X" ? 4 : 3);
      expect(village.houses.length, name).toBe(expected[t.id]);
      if (t.id === "L") {
        // La casa que falta es la del hueco que da a la ciudad: ninguna casa queda hacia el lado de la ciudad
        const city = (["n", "e", "s", "w"] as const).find((side) => edges[side] === "ciudad")!;
        const toward = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[city];
        for (const [x, y] of village.houses) expect((x - village.at[0]) * toward[0] + (y - village.at[1]) * toward[1], `${name}: casa hacia la ciudad`).toBeLessThan(0);
      }
      const angle = { e: 0, s: 90, w: 180, n: 270 } as const;
      const ways = roads.map((side) => angle[side]).sort((a, b) => a - b);
      const taken: string[] = [];
      for (const [x, y, scale] of village.houses) {
        houses++;
        expect(scale, name).toBe(HAMLET_SCALE);
        // Dentro de un hueco: mira hacia un ángulo estrictamente entre los dos caminos que lo cierran
        const at = (Math.atan2(y - village.at[1], x - village.at[0]) * 180) / Math.PI;
        const gaps = ways.map((way, k) => [way, k + 1 < ways.length ? ways[k + 1] : ways[0] + 360]);
        const gap = gaps.find(([from, to]) => {
          const turned = ((at - from) % 360 + 360) % 360;
          return turned > 0.5 && turned < to - from - 0.5;
        });
        expect(gap, `${name}: casa en ${x},${y} fuera de todo hueco`).toBeDefined();
        if (!gap) continue;
        taken.push(`${gap[0]}`);
        // En la malla: a un número entero de pasos H del cruce, a lo ancho y a lo alto (las coordenadas van al décimo)
        for (const d of [x - village.at[0], y - village.at[1]]) expect(Math.abs(d / STEP.x - Math.round(d / STEP.x)) * STEP.x, `${name}: casa en ${x},${y} fuera de la malla`).toBeLessThanOrEqual(0.051);
        farthest = Math.max(farthest, Math.hypot(x - village.at[0], y - village.at[1]));
      }
      // Una sola casa por hueco
      expect(new Set(taken).size, `${name}: dos casas en un mismo hueco`).toBe(taken.length);
    }
    // L (tres caminos, menos el hueco que da a su ciudad), W (tres) y X (cuatro), en los cuatro giros
    expect(houses).toBe((2 + 3 + 4) * 4);
    expect(farthest).toBeLessThanOrEqual(FARTHEST_TODAY);
  });

  it("ninguna casa del caserío pisa un camino con su borde ni la muralla, y deja HAMLET_GAP hasta la plaza; ningún punto de la malla más cerca del cruce cumple lo mismo en su hueco", () => {
    // La pidió quien dirige al cerrar «a pedido del dueño» (antes ninguna prueba miraba el caserío contra el
    // camino: con la plaza de 5H las casas diagonales pisaban 0,12 el borde y nada falló). Se mide aquí,
    // con cuentas propias, en la L, la W y la X y en los cuatro giros. La caja de cada casa lleva su tinta.
    //
    // En la etapa «ajustes de la comparación» fue esta prueba la que decidió dos cosas. El ramal ondulado
    // (la mitad de la S del recto, cuatro candidatos) falla aquí: sale del cruce por la diagonal, o cerca,
    // y la casa del hueco cae sobre él (lo mejor, 4,04 de 5,1, con la plaza de 8H). Y la plaza de 6H con
    // casas de 3/4 es el primer par de la lista que pasa: las diagonales quedan a 5,77 del eje, 0,67 de
    // aire hasta el borde (con la plaza de 8H eran 3,375). En la etapa «ramales con vaivén» decidió otra
    // vez: el recto entero a media escala a lo largo llega al centro por el eje, pero su panza de adentro
    // cae junto a la casa del hueco. En la L a 0°, la casa de (38,1; 61,9) queda a 0, 0, 1,35 y 2,77 del
    // eje con los cuatro candidatos (pide 5,1), y el ramal sigue derecho (docs/bitacora-0.4.md, «etapa extra: ramales»).
    // En la etapa de ramales con el vaivén afuera (la misma sección de la bitácora, tercera lista)
    // decidió la tercera lista: la S del recto a escala s,
    // pegada al borde y derecha hasta el centro. Con s = 0,4 la casa de (38,1; 61,9) queda a 3,82 del
    // eje (y a 4,62 en espejo); con s = 0,3 la S termina en 30, a 20 del centro, y el tramo de adentro
    // es derecho: las casas vuelven a sus 0,67 de aire, como con el ramal derecho, y gana 0,3.
    // En la etapa «ultima» la plaza pasó a cuadrada (medio lado 4H) y la casa dejó de tocarla: va a
    // HAMLET_GAP de ella, y con eso cabe la escala 1, la primera de la lista. Las diagonales quedan a
    // 1,4 o 1,5 de aire hasta el borde del camino (con tinta), la del hueco de 180° de la W a 3,8.
    //
    //   camino   la caja queda a 5,1 o más del eje de todo camino (la mitad de ROAD.edge, el camino con
    //            su borde)
    //   muralla  la caja no toca ninguna de las tres franjas (almenas, adarve, cara): queda a su medio
    //            ancho o más de cada línea
    //   plaza    la caja de la casa, sin tinta, deja HAMLET_GAP o más hasta lo pintado de la plaza (su
    //            contorno con medio borde). Se mide contra el trazo que se pinta (fixedLayers), no
    //            contra la cuenta de fixtures.ts.
    //   cerca    desde «casas del cruce» (fixtures.ts, hamletSpot) la casa va en el punto libre más
    //            cercano al cruce de su hueco. Aquí se recorre la malla de pasos H con cuentas propias:
    //            ningún punto del mismo hueco, más cerca del cruce, deja con holgura (0,05) el aire de
    //            la plaza y suelta el camino. Si lo hubiera, la casa debería estar ahí.
    //   empate   ningún otro punto del hueco, a la misma distancia del cruce que la casa, está libre
    //            ni le falta menos de 0,05 (si no, decidiría el orden de la malla)
    //   casi     los puntos más cerca que fallan por menos de 0,05 se nombran uno por uno: ahí la
    //            holgura de esta prueba no mira, y hamletSpot sí
    //
    //                 ┌──────┐
    //                 │ casa │
    //                 └──────┘   ↕ HAMLET_GAP o más (y menos, un paso H más adentro)
    //               ╭──────────╮
    //               │  plaza   │
    //
    //            Hasta «ultima» la casa TOCABA la plaza redonda: su frente, sobre la bisectriz, quedaba
    //            entre el radio y el radio más un paso H.
    const toSegment = ([left, top, right, bottom]: readonly number[], [ax, ay]: readonly number[], [bx, by]: readonly number[]) => {
      // De una caja a un tramo: 0 si el tramo la cruza; si no, lo menor entre las esquinas y el tramo y
      // entre los extremos y la caja. Se muestrea el tramo, que es corto (flatten lo deja en trocitos)
      let best = Infinity;
      for (let k = 0; k <= 20; k++) {
        const [x, y] = [ax + ((bx - ax) * k) / 20, ay + ((by - ay) * k) / 20];
        best = Math.min(best, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)));
      }
      return best;
    };
    const toLine = (box: readonly number[], line: readonly (readonly number[])[]) => Math.min(...line.slice(1).map((end, k) => toSegment(box, line[k], end)));
    let checked = 0;
    // Los puntos más cerca del cruce que fallan por menos de 0,05: la holgura de esta prueba no los
    // ve, pero hamletSpot sí (mide sin holgura). Si un retoque mínimo de un trazo los suelta, la casa
    // se mueve a uno de ellos. Se nombran abajo, uno por uno
    const nearlyFree: string[] = [];
    for (const id of ["L", "W", "X"] as const) {
      const t = tileById(id);
      for (const turn of TURNS) {
        const name = `${id} ${turn}°`;
        const village = hamletOf(t, turn)!;
        const plaza = flatten(fixedLayers(t, turn).hamlet!.plaza);
        const roads = (t.roads ?? []).map((path) => flatten(turnPath(path, turn)));
        const bands = wallsOf(t).flatMap((wall) => {
          const line = flatten(turnPath(wall.path, turn));
          return ([[0, WALL.walk], [WALL.crest, WALL.crestWidth], [WALL.face, WALL.faceWidth]] as const).map(([shift, width]) => ({ line: line.map(([x, y]) => [x, y + shift]), half: width / 2 }));
        });
        for (const [x, y, scale] of village.houses) {
          const [hw, hh] = [HOUSE_HALF[0] * scale + INK.building / 2, HOUSE_HALF[1] * scale + INK.building / 2];
          const box = [x - hw, y - hh, x + hw, y + hh];
          const where = `${name}: casa en ${x},${y}`;
          for (const road of roads) expect(toLine(box, road), `${where}, camino`).toBeGreaterThanOrEqual(ROAD.edge / 2);
          for (const { line, half } of bands) expect(toLine(box, line), `${where}, muralla`).toBeGreaterThanOrEqual(half);
          // La plaza, como se pinta: su contorno y medio borde hacia afuera. Las coordenadas van al décimo,
          // de ahí el 0,05
          const [bw, bh] = [HOUSE_HALF[0] * scale, HOUSE_HALF[1] * scale];
          const air = (cx: number, cy: number) => toLine([cx - bw, cy - bh, cx + bw, cy + bh], plaza) - PLAZA.edge / 2;
          expect(air(x, y), `${where}, aire a la plaza`).toBeGreaterThanOrEqual(HAMLET_GAP - 0.05);
          const reach = Math.hypot(x - village.at[0], y - village.at[1]);
          // Su hueco: entre los dos caminos (por el lado por donde salen) que encierran el ángulo de la casa
          const edges = frozenEdges(t.id, turn);
          const ways = (["e", "s", "w", "n"] as const).filter((side) => edges[side] === "camino").map((side) => ({ e: 0, s: 90, w: 180, n: 270 })[side]).sort((a, b) => a - b);
          const facing = (px: number, py: number) => ((Math.atan2(py, px) * 180) / Math.PI + 360) % 360;
          const gapOf = (angle: number) => ways.findIndex((from, k) => {
            const to = k + 1 < ways.length ? ways[k + 1] : ways[0] + 360;
            const turned = ((angle - from) % 360 + 360) % 360;
            return turned > 1e-6 && turned < to - from - 1e-6;
          });
          const mine = gapOf(facing(x - village.at[0], y - village.at[1]));
          expect(mine, `${where}, su hueco`).toBeGreaterThanOrEqual(0);
          const closerAndFree: string[] = [];
          // La casa en pasos H desde el cruce: con eso un empate se cuenta exacto, en enteros
          const [i0, j0] = [Math.round((x - village.at[0]) / STEP.x), Math.round((y - village.at[1]) / STEP.x)];
          const ties: string[] = [];
          for (let i = -16; i <= 16; i++) {
            for (let j = -16; j <= 16; j++) {
              const [dx, dy] = [i * STEP.x, j * STEP.x];
              if ((i === 0 && j === 0) || (i === i0 && j === j0) || gapOf(facing(dx, dy)) !== mine) continue;
              const tie = i * i + j * j === i0 * i0 + j0 * j0;
              if (!tie && Math.hypot(dx, dy) >= reach - 0.06) continue;
              const [cx, cy] = [Math.round((village.at[0] + dx) * 10) / 10, Math.round((village.at[1] + dy) * 10) / 10];
              const off = Math.min(...roads.map((road) => toLine([cx - hw, cy - hh, cx + hw, cy + hh], road)));
              // Lo que le falta (o le sobra) para estar libre: lo peor entre el aire a la plaza y el camino
              const margin = Math.min(air(cx, cy) - HAMLET_GAP, off - ROAD.edge / 2);
              if (tie) {
                if (margin >= -0.05) ties.push(`${cx},${cy}`);
              } else if (margin >= 0.05) closerAndFree.push(`${cx},${cy}`);
              else if (margin >= -0.05) nearlyFree.push(`${name}: ${cx},${cy}`);
            }
          }
          expect(closerAndFree, `${where}: hay puntos libres más cerca del cruce`).toEqual([]);
          // A la misma distancia del cruce, en el mismo hueco, ningún otro punto libre (ni casi libre). Si
          // apareciera uno, lo resolvería el orden de la malla en hamletSpot, que no es simétrico entre
          // giros: la casa de un giro y la de su espejo podrían salir de lados distintos
          expect(ties, `${where}: empate con otro punto libre a la misma distancia del cruce`).toEqual([]);
          checked++;
        }
      }
    }
    expect(checked).toBe((2 + 3 + 4) * 4);
    // Hoy son seis, y los seis pisan el borde del camino por 0,006 (0,003 px a 56 px): el punto un paso
    // más cerca que la casa del hueco de 0° a 90° (65; 59,4) o del de 180° a 270° (35; 40,6), en la
    // W y la X a 0° y 180°. Si esta lista cambia, mira en la lámina si alguna casa se movió
    expect(nearlyFree.sort()).toEqual(["W 0°: 65,59.4", "W 180°: 35,40.6", "X 0°: 35,40.6", "X 0°: 65,59.4", "X 180°: 35,40.6", "X 180°: 65,59.4"]);
  });

  it("la plaza del cruce: el medio lado es el menor múltiplo de H cuyo borde sobresale del camino 1,5 px a 56 px", () => {
    //   Regla de la etapa «ultima» (fixtures.ts, PLAZA). El borde visible de la plaza (medio lado +
    //   medio borde) tiene que salir del borde visible del camino (ROAD.edge / 2) lo que se lee a 56 px:
    //   1,5 px, con 0,56 px por unidad, como la casa del caserío en «a pedido del dueño».
    //
    //        camino ║║   plaza
    //               ║║╭─────────
    //               ║║│ ← sobresale 1,5 px o más
    const least = 1.5 / (56 / 100);
    const out = (k: number) => k * STEP.x + PLAZA.edge / 2 - ROAD.edge / 2;
    let k = 1;
    while (out(k) < least) k++;
    expect(PLAZA.half).toBeCloseTo(k * STEP.x, 9);
    // La cuenta que escribió quien dirige: 3H no alcanza (1,2) y 4H sí (3,1)
    expect(k).toBe(4);
    expect(out(3)).toBeCloseTo(1.225, 9);
    expect(out(4)).toBeCloseTo(3.1, 9);
    // Esquinas de radio H y borde de V (el de antes)
    expect(PLAZA.corner).toBe(STEP.x);
    expect(PLAZA.edge).toBe(STEP.y);
  });

  it("lo que se pinta de la plaza es lo que se bloquea: drawnAt, la grilla de survey.ts y plazaGap dicen lo mismo, punto por punto", () => {
    //   Hasta la etapa «ultima» había tres copias del círculo: drawnAt bloqueaba hasta el radio (el
    //   medio del borde), survey.ts y el paisaje hasta el radio más medio borde. Ahora las tres leen
    //   plazaGap, y aquí se compara con el trazo que se pinta: su contorno, más medio borde (PLAZA.edge
    //   / 2) para afuera. Los puntos a menos de 0,15 del borde pintado no se juzgan (el trazo va al
    //   décimo, y la grilla de survey.ts es de 0,5).
    const toSegment = ([px, py]: Point, [ax, ay]: Pt, [bx, by]: Pt) => {
      const [dx, dy] = [bx - ax, by - ay];
      const span = dx * dx + dy * dy;
      const u = span === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span));
      return Math.hypot(px - ax - dx * u, py - ay - dy * u);
    };
    let inside_ = 0;
    let outside = 0;
    for (const id of ["L", "W", "X"] as const) {
      const t = tileById(id);
      for (const turn of TURNS) {
        const village = hamletOf(t, turn)!;
        const line = flatten(fixedLayers(t, turn).hamlet!.plaza);
        const houses = village.houses.map(([x, y, scale]) => [x - HOUSE_HALF[0] * scale, y - HOUSE_HALF[1] * scale, x + HOUSE_HALF[0] * scale, y + HOUSE_HALF[1] * scale]);
        const scene = sceneOf(t, turn);
        for (let dx = -12; dx <= 12; dx += 0.5)
          for (let dy = -12; dy <= 12; dy += 0.5) {
            const point: Point = [village.at[0] + dx + 0.25, village.at[1] + dy + 0.25];
            const edge = Math.min(...line.slice(1).map((end, k) => toSegment(point, line[k], end)));
            const within = inside([point[0], point[1]], line);
            // Distancia con signo al borde de lo pintado: negativa adentro
            const painted = (within ? -edge : edge) - PLAZA.edge / 2;
            if (Math.abs(painted) < 0.15) continue;
            const where = `${id} ${turn}° (${point})`;
            expect(plazaGap(point, village.at) <= 0, `${where}: plazaGap`).toBe(painted < 0);
            const cell = Math.floor(point[1] * RES) * N + Math.floor(point[0] * RES);
            if (painted < 0) {
              inside_++;
              expect(drawnAt(id, turn, point[0], point[1]), `${where}: drawnAt`).toBe("block");
              expect(scene.cls[cell], `${where}: survey`).toBe(CLS.plaza);
            } else {
              outside++;
              expect(scene.cls[cell], `${where}: survey`).not.toBe(CLS.plaza);
              const onHouse = houses.some(([l, tp, r, b]) => point[0] >= l && point[0] <= r && point[1] >= tp && point[1] <= b);
              if (!onHouse) expect(drawnAt(id, turn, point[0], point[1]), `${where}: drawnAt`).not.toBe("block");
            }
          }
      }
    }
    expect(inside_).toBeGreaterThan(1000);
    expect(outside).toBeGreaterThan(1000);
  });
});

describe("losetas: livianas y sin choques", () => {
  it("no usa filtros, degradados ni transform, tampoco con campos pintados, en ninguno de los tres detalles", () => {
    for (const { t, turn, name } of every)
      for (const detail of ["full", "mini", "micro"] as const) {
        const tints = [...fieldLabels(t)].map((label) => ({ label, fill: "red" }));
        const svg = render(t, turn, "u", detail, tints);
        expect(svg, name).not.toMatch(/filter|gradient|transform|<style|<use|<image/i);
        // Ningún estilo en línea: los colores van como atributos, para que inlineColors los encuentre
        expect(svg, name).not.toContain(" style=");
      }
  });

  it("sus ids dependen del uid, ya limpio, y cada url(#…) apunta a un id que existe", () => {
    for (const { t, turn, name } of every) {
      const tints = [...fieldLabels(t)].map((label) => ({ label, fill: "red" }));
      const svg = render(t, turn, "mesa 7 (b)", "full", tints);
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
      expect(new Set(ids).size, name).toBe(ids.length);
      // "mesa 7 (b)": el espacio es 20, y los paréntesis 28 y 29 (tileUid)
      for (const id of ids) expect(id, name).toMatch(/^bt-mesa_20_7_20__28_b_29_(-F\d+)?$/);
      const used = [...svg.matchAll(/url\(#([^)]+)\)/g)].map(([, id]) => id);
      expect(used.length, name).toBe(1 + tints.length);
      for (const id of used) expect(ids, name).toContain(id);
    }
  });

  it("pinta el campo pedido con el cuadrado que reconoce quien lee el SVG como texto, y marca el de la jugada", () => {
    const d = BASE_TILES.find((t) => t.id === "D")!;
    const [first, second] = [...fieldLabels(d)].sort();
    const svg = render(d, 90, "u", "full", [{ label: first, fill: "#abc", play: true }, { label: second, fill: "url(#rayas)" }, { label: first, fill: "blue" }, { label: "F99", fill: "black" }]);
    expect(svg).toContain(`<rect x="0" y="0" width="100" height="100" fill="#abc" clip-path="url(#bt-u-${first})" data-play="1"></rect>`);
    expect(svg).toContain(`<rect x="0" y="0" width="100" height="100" fill="url(#rayas)" clip-path="url(#bt-u-${second})"></rect>`);
    // Repetido o de un campo que no existe: no se dibuja
    expect(svg).not.toContain("blue");
    expect(svg).not.toContain("black");
    expect(svg.match(/data-play/g)).toHaveLength(1);
  });

  // El peor de los cuatro giros, no solo el primero: girar cambia qué decimales salen.
  const weigh = (detail: TileDetail, painted: boolean) =>
    Math.max(
      ...TURNS.map((turn) =>
        BASE_TILES.reduce((sum, t) => {
          const tints = painted ? [...fieldLabels(t)].sort().slice(0, 2).map((label) => ({ label, fill: "url(#rayas-12)" })) : undefined;
          return sum + t.count * renderToStaticMarkup(createElement(TileArt, { t, turn, uid: painted ? "mesa-12-34" : "u", detail, tints })).length;
        }, 0),
      ),
    );

  // Los topes de full y mini se pegaron al peor caso medido, al millar de arriba, en la etapa
  // «pueblo-montado» (docs/bitacora-0.4.md, «etapa extra: pueblo montado»): las casas pueden montarse, c baja de 3,5 a
  // 3 y el pueblo pasa de 744 a 864 casas en los cuatro giros, pintadas en capas de atrás hacia
  // adelante. Medido en esa etapa (antes → después): full 226 903 → 236 039 (tope 245 000 → 237 000),
  // pintado 252 095 → 261 231 (275 000 → 262 000), mini 124 484 → 130 717 (140 000 → 131 000), mini
  // pintado 149 676 → 155 909 (168 000 → 156 000). El presupuesto que fijó quien dirige (280 000 el
  // full y 160 000 el mini, TOWN.budget de tools/survey.ts) queda por encima. micro no cambia.
  //
  // Al juntar «pueblo-montado» con el ramal ondulado de los cruces (2026-12-29) los cuatro suben
  // otro poco, porque el ramal de L, W y X lleva dos cúbicas más por brazo y los campos lo siguen.
  // Medido (tope anterior → nuevo, al millar de arriba): full 237 784 (237 000 → 238 000), pintado
  // 264 098 (262 000 → 265 000), mini 132 453 (131 000 → 133 000), mini pintado 158 767
  // (156 000 → 159 000). Todos bajo el presupuesto de 280 000 y 160 000.
  //
  // En la etapa «ultima» (docs/bitacora-0.4.md, «ultima: la I y la plaza») la plaza del cruce pasa
  // de un círculo de dos arcos a un cuadrado de esquinas redondeadas (cuatro rectas y cuatro
  // cúbicas), y las casas del caserío pasan de 3/4 a tamaño 1; la I pierde su muro común y dos de sus cinco torres (quedan tres).
  // Medido (antes → después): full 237 784 → 238 014 (tope 238 000 → 239 000), pintado 264 098 →
  // 264 328 (265 000, no cambia), mini 132 453 → 132 995 (133 000, no cambia), mini pintado
  // 158 767 → 159 309 (159 000 → 160 000, al millar de arriba; el presupuesto de 160 000 no se
  // toca y el peor caso queda bajo él). micro 105 782 → 106 328 y pintado 132 096 → 132 642: sus
  // topes no cambian.
  // En la etapa «caminos del 0.3» (2026-12-29, docs/bitacora-0.4.md, «caminos del 0.3») la L, la W, la
  // X, la V, la J y la K vuelven a sus trazos de 0.3 (trazo de 0.3, repuesto tal cual por decisión del
  // dueño; 0.2 lo ajustó midiendo el arte del juego original). Esos trazos traen sus números con
  // espacios y más tramos que las piezas de 0.4, y los campos y las anclas que los siguen también se
  // escriben más largos. Medido (antes → después, tope anterior → nuevo, al millar de arriba): full
  // 237 784 → 239 465 (238 000 → 240 000), pintado 264 098 → 267 066 (265 000 → 268 000), mini
  // 132 453 → 134 050 (133 000 → 135 000), mini pintado 158 767 → 161 651 (159 000 → 162 000). El
  // presupuesto de quien dirige (TOWN.budget: 280 000 el full y 160 000 el mini) se mide sin campos
  // pintados, y ahí los dos quedan bajo él; el mini pintado, que el presupuesto no mide, pasa de
  // 160 000. micro sube de 105 782 a 107 379 y de 132 096 a 134 980 pintado: bajo sus topes, que no
  // cambian.
  // Al juntar las dos etapas de arriba (2026-12-29: plaza cuadrada y la I de dos tapas, más los trazos
  // de 0.3, con las casas del caserío a 7/8 y alejadas hasta soltar el camino) se midió de nuevo:
  // full 239 889 (tope 240 000, no cambia), pintado 267 490 (268 000, no cambia), mini 134 752
  // (135 000, no cambia), mini pintado 162 353 (162 000 → 163 000, al millar de arriba), micro
  // 108 085 y pintado 135 686 (sus topes no cambian). El presupuesto (280 000 el full y 160 000 el
  // mini, sin campos pintados) sigue cumplido; el mini pintado, que el presupuesto no mide, lo pasa.
  // En «casas del cruce» (casas del caserío a 3/4, junto a la plaza) bajan un poco y ningún tope
  // cambia: full 239 811, pintado 267 412, mini 134 646, mini pintado 162 247, micro 107 979 y 135 580.
  it("las 72 losetas de la caja no pasan de 240 KB de SVG, ni de 268 KB con dos campos pintados en cada una", () => {
    expect(weigh("full", false)).toBeLessThan(240_000);
    expect(weigh("full", true)).toBeLessThan(268_000);
  });

  it("en mini no pasan de 135 KB, ni de 163 KB con dos campos pintados en cada una", () => {
    expect(weigh("mini", false)).toBeLessThan(135_000);
    expect(weigh("mini", true)).toBeLessThan(163_000);
  });

  it("en micro no pasan de 109 KB, ni de 138 KB con dos campos pintados en cada una", () => {
    expect(weigh("micro", false)).toBeLessThan(109_000);
    expect(weigh("micro", true)).toBeLessThan(138_000);
  });
});

describe("losetas: el detalle mini", () => {
  const tags = (svg: string) => svg.match(/<(path|rect)[^>]*>/g) ?? [];
  const role = (tag: string) => `${attribute(tag, "fill") ?? ""}|${attribute(tag, "stroke") ?? ""}|${attribute(tag, "stroke-width") ?? ""}`;
  /** La capa de la cruz y las saeteras: la única de la que mini deja solo una parte (la cruz). */
  const isCross = (tag: string) => attribute(tag, "fill") === undefined && attribute(tag, "stroke") === undefined && attribute(tag, "stroke-width") === String(INK.cross);
  /**
   * ¿Es `mini` la misma capa que `full`? El trazo tiene que ser idéntico, letra
   * por letra. La excepción es la capa de la cruz: en mini es la cruz sola, y
   * en la completa empieza con la cruz y sigue con las saeteras.
   */
  const sameLayer = (mini: string, full: string) => {
    const [d, whole] = [attribute(mini, "d"), attribute(full, "d")];
    if (d === undefined) return full === mini;
    return isCross(mini) ? d === CHURCH_ART.lines && (whole ?? "").startsWith(d) : whole === d;
  };

  it("es la misma loseta con menos capas: cada trazo suyo está en la completa, con el mismo color y grosor, y en el mismo orden", () => {
    for (const { t, turn, name } of every) {
      const full = tags(render(t, turn));
      let from = 0;
      for (const tag of tags(render(t, turn, "u", "mini"))) {
        // El trazo de mini es el mismo de la completa (y la cruz, sin las saeteras)
        const at = full.findIndex((other, k) => k >= from && role(other) === role(tag) && sameLayer(tag, other));
        expect(at, `${name}: ${tag.slice(0, 90)}`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
    }
  });

  /**
   * ¿Es detalle fino? Lo único que `mini` tiene permiso de no dibujar:
   *
   *   manchas de pasto     relleno grass-deep (menos el suelo de la iglesia) o grass-lit
   *   matas                trazo tuft de 0,9
   *   tierra y piedritas   relleno city-deep sin borde, o trazo city-deep de 1,5
   *   almenas y adarve     todo trazo punteado
   *   sombras y brillos    shade y leaf
   *   saeteras             las rayitas de las torres: van en el mismo trazo que
   *                        la cruz de la iglesia, y de ese trazo mini deja solo la cruz
   */
  const isFine = (tag: string) => {
    const [fill, stroke, width] = [attribute(tag, "fill"), attribute(tag, "stroke"), attribute(tag, "stroke-width")];
    if (/stroke-dasharray|tg-grass-lit|tg-shade|tg-leaf/.test(tag)) return true;
    if (fill === undefined && stroke === undefined && width === String(INK.cross)) return !(attribute(tag, "d") ?? "").startsWith(CHURCH_ART.lines);
    if (fill === "var(--tg-grass-deep)") return attribute(tag, "d") !== CHURCH_ART.ground;
    if (fill === "var(--tg-city-deep)") return stroke === undefined;
    if (stroke === "var(--tg-tuft)") return width === ".9";
    if (stroke === "var(--tg-city-deep)") return width === "1.5";
    return false;
  };

  it("no pierde nada más que el detalle fino: toda otra capa de la completa está en mini, en el mismo orden", () => {
    let dropped = 0;
    for (const { t, turn, name } of every) {
      const full = tags(render(t, turn));
      const mini = tags(render(t, turn, "u", "mini"));
      const kept = full.filter((tag) => !isFine(tag));
      expect(mini.map(role), name).toEqual(kept.map(role));
      // Y con el mismo trazo, letra por letra (la cruz, sin las saeteras)
      mini.forEach((tag, k) => expect(sameLayer(tag, kept[k]), `${name}: ${tag.slice(0, 90)}`).toBe(true));
      dropped += full.length - kept.length;
    }
    // La prueba mira de verdad: en las 96 losetas giradas hay cientos de capas finas
    expect(dropped).toBeGreaterThan(400);
  });

  it("conserva la composición: camino, ciudad, muralla, casas, techos, torres, árboles y escudo, en el mismo lugar", () => {
    for (const { t, turn, name } of every) {
      const [full, mini] = [render(t, turn), render(t, turn, "u", "mini")];
      for (const [attr, value] of [["stroke", "var(--tg-road)"], ["fill", "var(--tg-city)"], ["fill", "var(--tg-building)"], ["fill", "var(--tg-roof)"], ["fill", "var(--tg-slate)"], ["fill", "var(--tg-straw)"], ["fill", "var(--tg-tuft)"], ["fill", "var(--tg-shield)"], ["stroke", "var(--tg-wall)"]] as const) {
        const wanted = pathWith(full, attr, value);
        expect(pathWith(mini, attr, value), `${name}: ${value}`).toBe(wanted);
      }
      // La piedra (torres y puerta; el pozo del caserío salió en «ajustes de la comparación») es la última capa de piedra con borde de tinta
      const stone = (svg: string) => (svg.match(/<path[^>]*fill="var\(--tg-stone\)"[^>]*>/g) ?? []).map((tag) => attribute(tag, "d"));
      expect(stone(mini), name).toEqual(stone(full));
    }
  });

  it("no dibuja manchas, matas, piedritas, almenas, sombras ni brillos", () => {
    for (const { t, turn, name } of every) {
      const mini = render(t, turn, "u", "mini");
      expect(mini, name).not.toMatch(/tg-grass-lit|tg-shade|tg-leaf|stroke-dasharray|stroke-width="\.9"|stroke-width="1\.5"/);
      expect((mini.match(/tg-grass-deep/g) ?? []).length, name).toBe(t.monastery ? 1 : 0);
      expect(mini.length, name).toBeLessThan(render(t, turn).length);
    }
  });
});

describe("losetas: el detalle micro", () => {
  // micro es la mini con otras casas. Las casas no tienen un trazo propio: sus
  // muros van en el trazo de la madera clara y sus techos en el de las tejas,
  // juntos con los de la iglesia, la granja y el caserío.
  //
  //   madera clara  =  iglesia + [ casas ] + granja + caserío
  //   tejas         =  iglesia + [ casas ] + caserío
  //                              ╰──────╯
  //                 lo único que cambia: el pueblo en mini, la aldea en micro
  //
  // Desde «pueblo-montado» las casas del pueblo que tapan el muro de otra van
  // aparte, en capas que se pintan después (`mounted`); en el trío compartido
  // queda la capa 0. La aldea no se monta: micro no lleva capas aparte.
  //
  // Por eso se compara el dibujo ya armado (tileDrawing), capa por capa.
  it("es la mini con las casas de la aldea en vez de las del pueblo: toda otra capa es la misma, letra por letra", () => {
    for (const { t, turn, name } of every) {
      const [mini, micro] = [tileDrawing(t, turn, "mini"), tileDrawing(t, turn, "micro")];
      const [town, village] = [townLayers(housesOf(t, turn))[0], houses(fewHousesOf(t, turn))];
      for (const [layer, ofTown, ofVillage] of [["building", town.walls, village.walls], ["roofs", town.roofs, village.roofs]] as const) {
        // Lo que hay antes y después de las casas en mini…
        const at = mini[layer].indexOf(ofTown);
        expect(at, `${name}: ${layer}`).toBeGreaterThanOrEqual(0);
        // …es lo que hay antes y después de las casas en micro
        expect(micro[layer], `${name}: ${layer}`).toBe(mini[layer].slice(0, at) + ofVillage + mini[layer].slice(at + ofTown.length));
      }
      // Las capas aparte del pueblo son las de mini, y micro no lleva ninguna
      expect(mini.mounted, name).toEqual(townLayers(housesOf(t, turn)).slice(1).map(({ walls, roofs }) => ({ walls, roofs, shade: false })));
      expect(micro.mounted, name).toEqual([]);
      // Y nada más cambia: ni el camino, ni la muralla, ni las torres, ni los árboles, ni el escudo
      expect({ ...micro, building: "", roofs: "", mounted: [] }, name).toEqual({ ...mini, building: "", roofs: "", mounted: [] });
    }
  });

  it("una loseta sin ciudad sale idéntica en mini y en micro; una con ciudad, más liviana", () => {
    for (const { t, turn, name } of every) {
      const [mini, micro] = [render(t, turn, "u", "mini"), render(t, turn, "u", "micro")];
      if (t.cities) expect(micro.length, name).toBeLessThan(mini.length);
      else expect(micro, name).toBe(mini);
    }
  });

  it("tampoco dibuja el detalle fino, y conserva muralla, torres y escudo donde estaban", () => {
    for (const { t, turn, name } of every) {
      const [mini, micro] = [render(t, turn, "u", "mini"), render(t, turn, "u", "micro")];
      expect(micro, name).not.toMatch(/tg-grass-lit|tg-shade|tg-leaf|stroke-dasharray|stroke-width="\.9"|stroke-width="1\.5"/);
      for (const [attr, value] of [["stroke", "var(--tg-road)"], ["fill", "var(--tg-city)"], ["stroke", "var(--tg-wall)"], ["fill", "var(--tg-stone)"], ["fill", "var(--tg-slate)"], ["fill", "var(--tg-shield)"], ["fill", "var(--tg-tuft)"]] as const)
        expect(pathWith(micro, attr, value), `${name}: ${value}`).toBe(pathWith(mini, attr, value));
    }
  });

  it("una ciudad sin casas en la aldea sigue siendo ciudad: suelo, muralla y torres", () => {
    // Ocho de las dieciocho: las franjas que el caballero llena (D, E, H, I, J, K y L) y la
    // banda F, donde en algún giro no caben dos casas. La O estaba en la lista hasta el
    // 2026-12-29: con la muralla de esquina del dibujo 0.4 lleva 2 casas. La M y la N salieron
    // en la vuelta de arreglos de ese día: con los controles de la esquina en (80, 20) y
    // (20, 80) sus torres se corrieron hacia las puntas y les caben 2 (village.test.ts).
    // Desde la etapa caminos-y-esquina (también 2026-12-29) la esquina se abulta hacia el
    // campo (C90 20 20 90) y la O y la M llevan 3; la N sigue con 2. La lista no cambia.
    const bare = BASE_TILES.filter((tile) => tile.cities && TURNS.every((turn) => fewHousesOf(tile, turn).length === 0));
    expect(bare.map((tile) => tile.id).join("")).toBe("DEFHIJKL");
    for (const t of bare) {
      const id = t.id;
      for (const turn of TURNS) {
        const micro = render(t, turn, "u", "micro");
        expect(pathWith(micro, "fill", "var(--tg-city)"), `${id} ${turn}°`).toBeDefined();
        expect(pathWith(micro, "stroke", "var(--tg-wall)"), `${id} ${turn}°`).toBeDefined();
        expect(pathWith(micro, "fill", "var(--tg-slate)"), `${id} ${turn}°`).toBeDefined();
        // Sin casas no queda ni un techo, salvo en la L, que trae los de su caserío
        if (!t.junction) expect(pathWith(micro, "fill", "var(--tg-roof)"), `${id} ${turn}°`).toBeUndefined();
        else expect(attribute(pathWith(micro, "fill", "var(--tg-roof)")!, "d"), `${id} ${turn}°`).toBe(tileDrawing(t, turn, "micro").roofs);
      }
    }
  });
});

describe("losetas: la tinta de lo construido", () => {
  it("un grosor de 1 no se escribe (es lo que ya mide un trazo) y cualquier otro sí", () => {
    expect(inkAttr(1)).toBeUndefined();
    expect(inkAttr(1.3)).toBe(1.3);
    expect(inkAttr(0.8)).toBe(0.8);
  });

  it("el grupo de casas, iglesia y torres lleva el grosor de INK.building, escrito solo si hace falta", () => {
    const width = inkAttr(INK.building);
    const group = width === undefined ? '<g stroke="var(--tg-edge)">' : `<g stroke="var(--tg-edge)" stroke-width="${width}">`;
    let seen = 0;
    for (const { t, turn, name } of every) {
      const svg = render(t, turn);
      // Toda loseta con ciudad o monasterio tiene algo construido, así que trae el grupo
      if (t.cities || t.monastery) expect(svg, name).toContain(group);
      seen += svg.split(group).length - 1;
    }
    expect(seen).toBeGreaterThan(60);
  });
});

describe("TileSvg: una loseta suelta", () => {
  const d = BASE_TILES.find((t) => t.id === "D")!;
  const svg = (props: Partial<Parameters<typeof TileSvg>[0]>) => renderToStaticMarkup(createElement(TileSvg, { t: d, uid: "u", ...props }));

  it("con nombre es una imagen; sin nombre (o vacío) queda oculta al lector de pantalla", () => {
    expect(svg({ label: "Loseta D" })).toMatch(/<svg[^>]* aria-label="Loseta D" role="img"/);
    for (const label of [undefined, ""]) {
      const plain = svg({ label });
      expect(plain).toMatch(/<svg[^>]* aria-hidden="true"/);
      expect(plain).not.toMatch(/role=|aria-label=/);
    }
    expect(svg({})).toContain('class="tile-glyph"');
  });

  it("elige el detalle por el tamaño si no se le dice, y obedece si se le dice", () => {
    expect([MICRO_BELOW_PX - 1, MICRO_BELOW_PX, MINI_BELOW_PX - 1, MINI_BELOW_PX, 40, 64, 96].map(detailFor)).toEqual(["micro", "mini", "mini", "full", "micro", "mini", "full"]);
    const dashed = (text: string) => text.includes("stroke-dasharray");
    expect(dashed(svg({ size: 40 }))).toBe(false);
    expect(dashed(svg({ size: 96 }))).toBe(true);
    expect(dashed(svg({ size: 40, detail: "full" }))).toBe(true);
    expect(dashed(svg({ size: 96, detail: "mini" }))).toBe(false);
    // La D en micro no lleva casas: a 40 px sale sin techos, y con `detail` obedece
    const roofed = (text: string) => text.includes("var(--tg-roof)");
    expect(roofed(svg({ size: 40 }))).toBe(false);
    expect(roofed(svg({ size: 64 }))).toBe(true);
    expect(roofed(svg({ size: 40, detail: "mini" }))).toBe(true);
    expect(roofed(svg({ size: 96, detail: "micro" }))).toBe(false);
  });
});

describe("losetas: el camino de la abadía llega a la iglesia y no asoma", () => {
  // La iglesia no gira y el camino sí. El camino se dibuja del borde al primer
  // punto de su eje que cae dentro del edificio; la prueba rehace esa cuenta
  // por su lado, con los números de los trazos de la iglesia:
  //
  //   giro 0    desde el sur     el pie del frente: y = 72,4
  //   giro 90   desde el oeste   el cuerpo del campanario: x = 23,8
  //   giro 180  desde el norte   la punta del hastial y la cumbrera: y = 47,2
  //   giro 270  desde el este    el hastial a la altura del eje (y = 50):
  //                              x = 50 + 7,5 × (50 − 47,2) / 14 = 51,5
  const ENTRY: Readonly<Record<Turn, readonly [number, number]>> = { 0: [50, 72.4], 90: [23.8, 50], 180: [50, 47.2], 270: [51.5, 50] };
  const solid = [CHURCH_ART.stone, CHURCH_ART.building, CHURCH_ART.roofs].flatMap((d) => d.split(/(?=M)/)).map((d) => flatten(d));

  it("en cada giro termina donde su eje entra al edificio", () => {
    for (const turn of TURNS) {
      const line = flatten(abbeyRoadOf(ROADS.abbey, turn));
      const [from, end] = [line[0], line[line.length - 1]];
      // Parte en el medio de un lado
      expect([from[0], from[1]].filter((n) => n === 0 || n === 100), `giro ${turn}`).toHaveLength(1);
      // Termina a un décimo o menos de la entrada, y por dentro (el contorno de tinta tapa ese décimo)
      expect(Math.hypot(end[0] - ENTRY[turn][0], end[1] - ENTRY[turn][1]), `giro ${turn}`).toBeLessThanOrEqual(0.1 + 1e-9);
      expect(solid.some((poly) => inside([end[0], end[1]], poly)), `giro ${turn}`).toBe(true);
      // Un paso antes todavía no entra: es de verdad el primer punto
      const back: [number, number] = [end[0] + Math.sign(from[0] - end[0]) * 0.2, end[1] + Math.sign(from[1] - end[1]) * 0.2];
      expect(solid.some((poly) => inside(back, poly)), `giro ${turn}`).toBe(false);
    }
  });

  it("es el camino que dibuja la A, y es más corto que el del juego", () => {
    for (const turn of TURNS) {
      expect(fixedLayers(tileById("A"), turn).roads, `giro ${turn}`).toBe(abbeyRoadOf(ROADS.abbey, turn));
      const drawn = flatten(abbeyRoadOf(ROADS.abbey, turn));
      const game = flatten(turnPath(ROADS.abbey, turn));
      const length = (line: readonly (readonly number[])[]) => Math.hypot(line[line.length - 1][0] - line[0][0], line[line.length - 1][1] - line[0][1]);
      expect(length(drawn), `giro ${turn}`).toBeLessThan(length(game));
    }
    // Las demás losetas dibujan el camino del juego tal cual
    const u = tileById("U");
    expect(fixedLayers(u, 90).roads).toBe(turnPath(u.roads!.join(""), 90));
  });
});
