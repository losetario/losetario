import { describe, expect, it } from "vitest";
import { CELL, CELLS, drawnAt, elementAt, elementsOf, shapeOf } from "./drawn";
import { CHURCH, curvePoint, farmOf, gateOf, hamletOf, hubOf, keepOf, ROAD, shieldOf, towersOf, wallsOf } from "./fixtures";
import { flatten } from "./paths";
import { anchorOf } from "./spots";
import { BASE_TILES, layoutOf, tileById, TURNS, type TileId, type Turn } from "./tiles";

const labelsOf = (id: TileId, kinds: string) => [...new Set(layoutOf(id, 0).flat())].filter((label) => kinds.includes(label[0])).sort();
/** Las celdas (esquina x, esquina y) de una forma de shapeOf, leídas como las lee quien usa el paquete. */
const cellsOf = (shape: string) => [...shape.matchAll(/M(\d+) (\d+)h(\d+)/g)].flatMap(([, x, y, width]) => Array.from({ length: Number(width) / CELL }, (_, k) => `${Number(x) + k * CELL},${y}`));

describe("drawn: qué hay dibujado en cada punto", () => {
  it("cada ciudad, camino y campo del layout tiene su elemento dibujado, sin repetir etiqueta", () => {
    for (const t of BASE_TILES) {
      const { cities, roads, fields } = elementsOf(t);
      const found = [...cities, ...roads, ...fields].map(({ label }) => label).sort();
      expect(found, t.id).toEqual(labelsOf(t.id, "CRF"));
    }
  });

  it("shapeOf da la forma de cada elemento en filas de celdas de 2×2, con el formato que lee quien usa el paquete", () => {
    for (const t of BASE_TILES)
      for (const label of labelsOf(t.id, "CRF")) {
        const shape = shapeOf(t.id, label);
        expect(shape, `${t.id} ${label}`).toMatch(/^(M\d+ \d+h\d+v2h-\d+z)+$/);
        for (const [, x, y, width] of shape!.matchAll(/M(\d+) (\d+)h(\d+)/g)) expect([Number(x) % 2, Number(y) % 2, Number(width) % 2], `${t.id} ${label}`).toEqual([0, 0, 0]);
      }
    expect(shapeOf("D", "F9")).toBeNull();
    expect(shapeOf("D", "toString")).toBeNull();
  });

  it("entre todos los elementos cubren la loseta entera, sin montarse", () => {
    for (const t of BASE_TILES) {
      const cells = labelsOf(t.id, "CRF").flatMap((label) => cellsOf(shapeOf(t.id, label)!));
      expect(cells.length, t.id).toBe(CELLS * CELLS);
      expect(new Set(cells).size, t.id).toBe(CELLS * CELLS);
    }
  });

  it("cada camino de un cruce tiene su propia forma, que llega hasta su borde", () => {
    for (const id of ["L", "W", "X"] as const) {
      const roads = labelsOf(id, "R");
      expect(roads.length, id).toBe(id === "X" ? 4 : 3);
      const shapes = roads.map((label) => cellsOf(shapeOf(id, label)!));
      for (const shape of shapes) expect(shape.length, id).toBeGreaterThan(40);
      // Ninguna celda es de dos caminos
      expect(new Set(shapes.flat()).size, id).toBe(shapes.flat().length);
    }
  });

  it("elementAt lee el dibujo girado y coincide con la grilla del motor en el centro de cada celda de campo o de camino que se ve", () => {
    let seen = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        layoutOf(t.id, turn).forEach((row, r) =>
          row.forEach((label, c) => {
            const [x, y] = [c * 20 + 10, r * 20 + 10];
            const drawn = drawnAt(t.id, turn, x, y);
            // Donde la grilla y el dibujo ven la misma clase de cosa, tienen que nombrar el mismo elemento
            if ((label[0] === "F" && drawn === "field") || (label[0] === "C" && drawn === "city")) {
              expect(elementAt(t.id, turn, x, y), `${t.id} ${turn}° (${x}, ${y})`).toBe(label);
              seen++;
            }
          }),
        );
    expect(seen).toBeGreaterThan(1200);
    expect(elementAt("C", 0, 50, 50)).toBe(labelsOf("C", "C")[0]);
  });

  it("el centro de toda celda de campo de la grilla se dibuja como campo (o con algo construido encima), nunca como camino ni ciudad", () => {
    // La prueba de arriba solo compara cuando el dibujo ya ve la misma clase que la grilla, así que
    // no veía un centro de campo que el dibujo tapa con camino. Pasó en la etapa murallas-y-caminos
    // del dibujo 0.4: con el codo en (80, 50) y (50, 80), los centros (70, 70) de la F4 de la J y la
    // K y de la F3 de la V quedaban bajo el camino. Los centros de camino los exige la prueba de abajo.
    let fields = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        layoutOf(t.id, turn).forEach((row, r) =>
          row.forEach((label, c) => {
            if (label[0] !== "F") return;
            const [x, y] = [c * 20 + 10, r * 20 + 10];
            expect(["field", "block"], `${t.id} ${turn}° ${label} (${x}, ${y})`).toContain(drawnAt(t.id, turn, x, y));
            fields++;
          }),
        );
    expect(fields).toBeGreaterThan(1000);
  });

  it("el centro de toda celda de camino de la grilla se dibuja como camino (o con algo construido encima), salvo las excepciones escritas", () => {
    // Hasta la etapa caminos-y-esquina del dibujo 0.4 había un solo codo para J, K, O, P y V, y no
    // podía pasar a la vez por el centro de la loseta (donde la J, la K y la V ponen camino) y por la
    // celda (70, 70) (donde lo ponen la O y la P): 44 centros de camino se dibujaban como pasto (J, K
    // y V 12 cada una, O y P 4). En caminos-y-esquina salieron dos codos y no quedó ninguno.
    //
    // En la etapa «a pedido del dueño» (docs/bitacora-0.4.md) el dueño del dibujo pidió un codo
    // amplio y redondo y un recto más sinuoso, y quien dirige aceptó el precio: algunos centros de
    // camino vuelven a quedar en el pasto. No se afloja nada más: cada excepción va en la lista de
    // abajo, con su loseta, su celda (loseta sin girar) y su razón, y la prueba exige además que la
    // lista no tenga sobras (cada celda de la lista es de camino y de verdad se dibuja como pasto).
    //
    // En la etapa «caminos del 0.3» (2026-12-29) el dueño pidió reponer tal cual los trazos de 0.3 en
    // la V, la J, la K, la L, la W y la X (docs/bitacora-0.4.md, «caminos del 0.3»). El codo en cuarto de
    // círculo de la J, la K y la V se fue, y con él su razón. Las celdas de esas tres pasan a la razón
    // del trazo de 0.3, medidas otra vez con su curva: la J deja 2 por giro (antes 3), la K 1 (antes
    // 3) y la V 3 (las mismas celdas de antes). La L, la W y la X no dejan ninguna, como antes. En
    // total, de 13 por giro (52) a 10 por giro (40).
    //
    //   recto (D, U), vaivén 8,9:                 trazo de 0.3 de la V, la J y la K (loseta sin girar):
    //
    //     ═R═╮ ·R· ╭═R═                            V  (30, 50), (50, 50) y (50, 70) quedan en el pasto
    //        ╰═════╯                               J  (50, 50) y (50, 70)
    //     (30,50) y (70,50) quedan a 8,6 del eje   K  (50, 50)
    const FROM_03 = "trazo de 0.3, repuesto tal cual por decisión del dueño (2026-12-29); 0.2 lo ajustó midiendo el arte del juego original";
    const SWAY = "el recto se aparta 8,9 del eje (vaivén de un paso de retícula); la grilla lo dibuja derecho";
    const EXCEPTIONS: readonly { id: TileId; cells: readonly (readonly [number, number])[]; why: string }[] = [
      { id: "J", cells: [[50, 50], [50, 70]], why: FROM_03 },
      { id: "K", cells: [[50, 50]], why: FROM_03 },
      { id: "V", cells: [[50, 50], [30, 50], [50, 70]], why: FROM_03 },
      { id: "D", cells: [[30, 50], [70, 50]], why: SWAY },
      { id: "U", cells: [[50, 30], [50, 70]], why: SWAY },
    ];
    // Un giro horario de 90° lleva (x, y) a (100 − y, x)
    const turned = ([x, y]: readonly [number, number], turn: Turn): string => {
      let point = [x, y];
      for (let k = 0; k < turn / 90; k++) point = [100 - point[1], point[0]];
      return `${point[0]},${point[1]}`;
    };
    const excused = new Map<string, string>();
    for (const { id, cells, why } of EXCEPTIONS) for (const turn of TURNS) for (const cell of cells) excused.set(`${id} ${turn} ${turned(cell, turn)}`, why);
    let roads = 0;
    let checked = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        layoutOf(t.id, turn).forEach((row, r) =>
          row.forEach((label, c) => {
            const [x, y] = [c * 20 + 10, r * 20 + 10];
            const why = excused.get(`${t.id} ${turn} ${x},${y}`);
            if (why) {
              // La lista no tiene sobras: es una celda de camino y el dibujo de verdad la deja en el pasto
              expect(label[0], `${t.id} ${turn}° (${x}, ${y}): ${why}`).toBe("R");
              expect(drawnAt(t.id, turn, x, y), `${t.id} ${turn}° (${x}, ${y}): ${why}`).toBe("field");
              excused.delete(`${t.id} ${turn} ${x},${y}`);
            }
            if (label[0] !== "R") return;
            roads++;
            if (why) return;
            expect(["road", "block"], `${t.id} ${turn}° ${label} (${x}, ${y})`).toContain(drawnAt(t.id, turn, x, y));
            checked++;
          }),
        );
    expect([...excused.keys()], "celdas de la lista que no se encontraron").toEqual([]);
    expect(roads).toBe(228);
    // J 2, K 1 y V 3 por giro (trazo de 0.3); D y U, 2 por giro (recto). Antes de «caminos del 0.3»,
    // J, K y V eran 3 cada una: 4 × (3 · 3 + 2 · 2) = 52. Ahora 40
    expect(roads - checked).toBe(4 * (2 + 1 + 3 + 2 * 2));
  });

  it("lo construido es un bloque en el giro en que se dibuja: iglesia, torres, puerta, torre del homenaje, caserío y escudo", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS) {
        const name = `${t.id} ${turn}°`;
        // La iglesia: el centro de cada una de sus dos cajas (campanario; nave y frente). El centro
        // de la caja entera ya no sirve: la iglesia es alta y en L, y ese punto cae en el pasto
        if (t.monastery) for (const [l, top, r, b] of CHURCH.parts) expect(drawnAt(t.id, turn, (l + r) / 2, (top + b) / 2), name).toBe("block");
        for (const [x, y] of towersOf(t, turn)) expect(drawnAt(t.id, turn, x, y - 5), name).toBe("block");
        const gate = gateOf(t, turn);
        if (gate) expect(drawnAt(t.id, turn, gate[0], gate[1]), name).toBe("block");
        const keep = keepOf(t, turn);
        if (keep) expect(drawnAt(t.id, turn, keep[0], keep[1] - 10), name).toBe("block");
        if (t.junction) expect(drawnAt(t.id, turn, ...hubOf(t, turn)), name).toBe("block");
        const mark = shieldOf(t, turn);
        if (mark) expect(drawnAt(t.id, turn, ...mark), name).toBe("block");
      }
    // Lejos de todo, la D es pasto arriba del camino y ciudad en su borde norte
    expect(drawnAt("D", 0, 50, 3)).toBe("city");
    expect(drawnAt("D", 180, 50, 97)).toBe("city");
    expect(drawnAt("D", 0, 10, 90)).toBe("field");
    expect(tileById("D").id).toBe("D");
  });

  it("ningún ancla (salvo la del monje, que va en la puerta) tiene su centro sobre un bloque según drawnAt", () => {
    //   Se agregó en la vuelta de arreglos de «a pedido del dueño» (dibujo 0.4). drawnAt tomaba la
    //   caja entera de la iglesia, y con la iglesia nueva, alta y en L, esa caja dejaba vacío su
    //   cuarto de arriba a la derecha: el ladrón de la A a 180° (sobre el camino que se ve) y el
    //   granjero de la A a 270° (sobre pasto) quedaban parados en un «block». Ahora la iglesia va en
    //   dos cajas (CHURCH.parts) y esta prueba lo vigila en las 24 losetas y los cuatro giros.
    let seen = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const label of new Set(layoutOf(t.id, 0).flat())) {
          if (label[0] === "M") continue;
          const spot = anchorOf(t.id, turn, label);
          if (!spot) continue;
          seen++;
          expect(drawnAt(t.id, turn, spot.cx, spot.cy), `${t.id} ${turn}° ${label} (${spot.cx}, ${spot.cy})`).not.toBe("block");
        }
    expect(seen).toBeGreaterThan(300);
  });

  it("la granja y cada casa del caserío también son un bloque, en el giro en que se dibujan", () => {
    let farms = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS) {
        const farm = farmOf(t, turn);
        if (farm) {
          expect(drawnAt(t.id, turn, farm[0], farm[1]), `${t.id} ${turn}°: granja`).toBe("block");
          farms++;
        }
        for (const [x, y] of hamletOf(t, turn)?.houses ?? []) expect(drawnAt(t.id, turn, x, y), `${t.id} ${turn}°: casa del caserío`).toBe("block");
      }
    // Hasta la etapa «paisaje» del dibujo 0.4 eran la J y la K, de una tabla. Desde ahí las pone la
    // regla (fixtures.test.ts la prueba): aquí basta con que haya alguna y que se vea en los cuatro giros
    const withFarm = BASE_TILES.filter((t) => farmOf(t, 0)).length;
    expect(withFarm).toBeGreaterThan(0);
    expect(farms).toBe(withFarm * 4);
  });

  it("el camino llega hasta su borde dibujado: a 4,8 del eje todavía es camino, a 5,6 ya es pasto", () => {
    // El borde del camino está a ROAD.edge / 2 = 5,1 del eje
    expect(ROAD.edge / 2).toBeCloseTo(5.1);
    const u = tileById("U");
    const axis = flatten(u.roads![0]);
    const k = Math.floor(axis.length / 2);
    const [ax, ay] = axis[k - 1];
    const [bx, by] = axis[k];
    const length = Math.hypot(bx - ax, by - ay);
    // Un paso de lado, perpendicular al camino, desde el medio de ese tramo
    const [nx, ny] = [-(by - ay) / length, (bx - ax) / length];
    const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
    expect(drawnAt("U", 0, mx, my)).toBe("road");
    for (const side of [1, -1]) {
      expect(drawnAt("U", 0, mx + side * 4.8 * nx, my + side * 4.8 * ny)).toBe("road");
      expect(drawnAt("U", 0, mx + side * 5.6 * nx, my + side * 5.6 * ny)).toBe("field");
    }
  });

  it("la muralla no es una clase: sobre ella responde la ciudad (por dentro) o el campo (por fuera)", () => {
    const d = tileById("D");
    const [wall] = wallsOf(d);
    const [x, y] = curvePoint(wall.path, 0.5); // el punto más hondo de la muralla de la D
    expect(["city", "field"]).toContain(drawnAt("D", 0, x, y));
    expect(drawnAt("D", 0, x, y - 1.5)).toBe("city");
    expect(drawnAt("D", 0, x, y + 1.5)).toBe("field");
    // Nunca responde otra cosa: no hay una clase "muralla"
    const seen = new Set<string | null>();
    for (const t of BASE_TILES) for (const turn of TURNS) for (let px = 1; px < 100; px += 7) for (let py = 1; py < 100; py += 7) seen.add(drawnAt(t.id, turn, px, py));
    expect([...seen].sort()).toEqual(["block", "city", "field", "road"]);
  });

  it("con una coordenada que no es un número, drawnAt da null; fuera de la loseta responde el borde", () => {
    for (const [x, y] of [[Number.NaN, 50], [50, Number.NaN], [Infinity, 50], [50, -Infinity]]) expect(drawnAt("D", 0, x, y), `${x}, ${y}`).toBeNull();
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const along of [10, 50, 90]) {
          const name = `${t.id} ${turn}° ${along}`;
          expect(drawnAt(t.id, turn, 100, along), name).toBe(drawnAt(t.id, turn, 99.99, along));
          expect(drawnAt(t.id, turn, 180, along), name).toBe(drawnAt(t.id, turn, 99.99, along));
          expect(drawnAt(t.id, turn, along, -20), name).toBe(drawnAt(t.id, turn, along, 0));
          expect(drawnAt(t.id, turn, along, 100.5), name).toBe(drawnAt(t.id, turn, along, 99.99));
        }
  });

  it("drawnAt entiende cualquier giro: una vuelta de más, un giro negativo o un giro como texto", () => {
    expect(drawnAt("D", 360 as Turn, 50, 3)).toBe("city");
    expect(drawnAt("D", -180 as Turn, 50, 97)).toBe("city");
    expect(drawnAt("D", "180" as unknown as Turn, 50, 97)).toBe("city");
    for (const t of BASE_TILES) for (const [odd, turn] of [[-90, 270], [450, 90], ["270", 270]] as const) for (const [x, y] of [[10, 10], [50, 50], [90, 30]]) expect(drawnAt(t.id, odd as unknown as Turn, x, y), `${t.id} ${odd}`).toBe(drawnAt(t.id, turn, x, y));
  });
});
