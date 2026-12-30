import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHURCH } from "./fixtures";
import { flatten, inside, steps, turnPath } from "./paths";
import { BAND_SOUTH_WALL, BASE_TILES, capPath, capWall, CAP_DEPTH, CITY_PATH, CORNER_WALL, fromLab, GATE, isTileId, LAB_LAYOUT, LAB_LETTER, layoutOf, NORTH_WALL, ROADS, rotateEdges, SOUTH_WALL, tileById, TURNS, TWIN_WALL, type TileId, type Turn } from "./tiles";
import { TileBack, TOWER } from "./TileBack";
import SAVED from "../test/base-edges.json?raw";
import { CLS, sceneOf } from "../tools/survey";
import { N, RES } from "../tools/raster";

const KIND = { C: "ciudad", R: "camino", F: "campo" } as const;
/** Los cuatro lados (N, E, S, O) de una grilla 5×5: lo que hay en el centro de cada borde. */
const edgesOf = (grid: string[][]) => [grid[0][2], grid[2][4], grid[4][2], grid[2][0]].map((label) => KIND[label[0] as keyof typeof KIND] ?? "campo");
/**
 * Los trazos de camino de 0.3, repuestos tal cual en el dibujo 0.4 por decisión del dueño del
 * proyecto (2026-12-29). Vienen de 0.2, que los ajustó midiendo el arte del juego original; 0.3
 * los conservó sin tocarlos. Se escriben aquí otra vez, copiados de
 * `git show tiles-v0.3.0:packages/tiles/src/tiles.ts`, para que ninguno cambie sin que alguien
 * lo escriba en este archivo (docs/bitacora-0.4.md, «caminos del 0.3»).
 *
 *   nombre   loseta   números fuera de la retícula de 10
 *   WS       V        11
 *   ES       J        18
 *   WSc      K        18
 *   toS      W, X      6
 *   toE      W, X      8
 *   toW      W, X      8
 *   toN      X         6
 *   lowE     L        10
 *   lowS     L         8
 *   lowW     L        10        en total, 103
 */
const FROM_03 = {
  WS: { tiles: "V", offGrid: 11, d: "M0 50 C16 50 30 39 44 40 C60 41 66 54 65 66 C64 78 50 84 50 100" },
  ES: { tiles: "J", offGrid: 18, d: "M100 50 C88 50 82 47 74 51 C66 55 56 54 48 57 C40 60 37 68 42 76 C46 83 50 88 50 100" },
  WSc: { tiles: "K", offGrid: 18, d: "M0 50 C10 50 17 48.5 26 48 C36 47.5 46 51 51 59 C54 65 54.5 71 53.5 76 C52.5 82 50 90 50 100" },
  toS: { tiles: "WX", offGrid: 6, d: "M50 100 C50 90 55 84 53 74 C52 66 50 60 50 50" },
  toE: { tiles: "WX", offGrid: 8, d: "M100 50 C88 50 82 47 72 48 C64 49 58 50 50 50" },
  toW: { tiles: "WX", offGrid: 8, d: "M0 50 C12 50 18 53 28 52 C36 51 42 50 50 50" },
  toN: { tiles: "X", offGrid: 6, d: "M50 0 C50 10 45 16 47 26 C48 34 50 40 50 50" },
  lowE: { tiles: "L", offGrid: 10, d: "M100 50 C88 50 82 47 72 49 C64 51 58 55 50 55" },
  lowS: { tiles: "L", offGrid: 8, d: "M50 100 C50 91 44 86 45 77 C46 70 50 63 50 55" },
  lowW: { tiles: "L", offGrid: 10, d: "M0 50 C12 50 18 53 28 53 C36 53 42 55 50 55" },
} as const;
/** La razón de la excepción, la misma en todas las pruebas que la nombran. */
const WHY_03 = "trazo de 0.3, repuesto tal cual por decisión del dueño (2026-12-29); 0.2 lo ajustó midiendo el arte del juego original";

describe("el catálogo de losetas", () => {
  it("son las 24 del juego base: 72 losetas en la caja, cada letra una sola vez", () => {
    expect(BASE_TILES.map((t) => t.id).join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
    expect(BASE_TILES.reduce((sum, t) => sum + t.count, 0)).toBe(72);
    expect([...LAB_LETTER].sort().join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
    expect(LAB_LAYOUT).toHaveLength(24);
    expect(["D", "X", "Z", "d", "DD", ""].map(isTileId)).toEqual([true, true, false, false, false, false]);
    // Lo que no es texto tampoco es una letra (una lista ["D"] "incluye" D, pero no es una loseta)
    expect([undefined, null, 4, ["D"], { id: "D" }].map(isTileId)).toEqual([false, false, false, false, false]);
    expect(tileById("Q").shield).toBeDefined();
  });

  it("hasShield y hasCity salen de los datos de cada loseta, en las 24", () => {
    //   hasShield = ¿hay shield?            hasCity = ¿hay alguna ciudad en cities?
    // Y además calzan con lo que se sabe por otro lado: el escudo, con el
    // archivo congelado de lados; la ciudad, con "algún lado es ciudad".
    const saved = new Map((JSON.parse(SAVED) as { id: TileId; shield: boolean }[]).map((tile) => [tile.id, tile.shield]));
    for (const t of BASE_TILES) {
      expect(typeof t.hasShield, t.id).toBe("boolean");
      expect(typeof t.hasCity, t.id).toBe("boolean");
      expect(t.hasShield, t.id).toBe(t.shield !== undefined);
      expect(t.hasCity, t.id).toBe((t.cities ?? []).length > 0);
      expect(t.hasShield, t.id).toBe(saved.get(t.id));
      expect(t.hasCity, t.id).toBe(t.edges.includes("ciudad"));
      // Escudo sin ciudad no hay
      if (t.hasShield) expect(t.hasCity, t.id).toBe(true);
    }
    // Las que llevan escudo y las que no tienen ciudad, escritas a mano
    expect(BASE_TILES.filter((t) => t.hasShield).map((t) => t.id).join("")).toBe("CFMOQS");
    expect(BASE_TILES.filter((t) => !t.hasCity).map((t) => t.id).join("")).toBe("ABUVWX");
  });

  it("agregar los dos booleanos no cambió el resto de cada loseta ni su identidad", () => {
    // Cada loseta es un solo objeto, siempre el mismo: tileById y BASE_TILES dan el mismo
    for (const t of BASE_TILES) expect(tileById(t.id)).toBe(t);
    // Las claves de antes, en el mismo orden, y los dos booleanos al final
    const allowed = ["id", "count", "edges", "cities", "shield", "roads", "monastery", "junction", "hub", "hasShield", "hasCity"];
    for (const t of BASE_TILES) {
      const keys = Object.keys(t);
      expect(keys.slice(-2), t.id).toEqual(["hasShield", "hasCity"]);
      expect(keys.filter((key) => !allowed.includes(key)), t.id).toEqual([]);
      expect(keys.slice(0, 3), t.id).toEqual(["id", "count", "edges"]);
    }
  });

  it("una letra que no existe no responde con la grilla de otra loseta: falla con un mensaje claro", () => {
    // "" y "TS" "están" dentro del texto de las letras: antes daban la grilla de la T
    for (const odd of ["", "TS", "Z", "d", "DD"]) expect(() => layoutOf(odd as TileId, 0), odd).toThrow(`Unknown tile "${odd}"`);
    expect(() => layoutOf(undefined as unknown as TileId, 0)).toThrow('Unknown tile "undefined"');
    expect(() => layoutOf(Symbol("D") as unknown as TileId, 0)).toThrow('Unknown tile "symbol"');
    // Es un TilesError con su código: eso es lo estable, no el texto
    expect(() => layoutOf("Z" as TileId, 0)).toThrow(expect.objectContaining({ name: "TilesError", code: "unknown-tile" }));
  });

  it("tileById con una letra que no existe lanza, en vez de devolver undefined con tipo de loseta", () => {
    for (const odd of ["", "TS", "Z", "d", "DD", "constructor"]) expect(() => tileById(odd as TileId), odd).toThrow(expect.objectContaining({ code: "unknown-tile" }));
    expect(() => tileById(null as unknown as TileId)).toThrow('Unknown tile "object"');
    // Las 24 de verdad siguen dando su mismo objeto de BASE_TILES (no una copia)
    for (const t of BASE_TILES) expect(tileById(t.id)).toBe(t);
  });

  it("isTileId responde exactamente lo mismo que la regla vieja (la que leía LAB_LETTER), con cualquier valor", () => {
    //   regla vieja: texto de un carácter que está en "TSNMPOGFIHEKJLDUVWXBACRQ"
    //   regla nueva: texto de un carácter entre "A" y "X"
    // Tienen que dar lo mismo siempre. Se prueban todos los caracteres de un
    // código (los 65 536), más una lista de valores raros que no son texto o
    // que tienen otro largo.
    const old = (v: unknown) => typeof v === "string" && v.length === 1 && "TSNMPOGFIHEKJLDUVWXBACRQ".includes(v);
    const everyChar = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code));
    const odd: unknown[] = [
      "", "TS", "AA", "A ", " A", "a", "x", "Y", "Z", "@", "[", "Á", "À", "Ａ", "🀄", "😀", "\u0000", "A\u0000", "\uD83D", "D\u0301",
      0, 1, 65, -1, NaN, Infinity, BigInt(1), true, false, null, undefined, Symbol("A"), {}, { id: "A" }, ["A"], [], new String("A"), () => "A",
      { toString: () => "A" }, { valueOf: () => "A", length: 1 }, Object.assign(Object.create(null), { length: 1 }),
    ];
    const differ = [...everyChar, ...odd].filter((v) => isTileId(v) !== old(v)).map((v) => String(typeof v === "symbol" ? "symbol" : v));
    expect(differ).toEqual([]);
    // Y lo que sí es loseta, son justo las 24 letras
    expect(everyChar.filter(isTileId).join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
  });

  it("un tipo de Lab que no existe da null, no una loseta sin letra", () => {
    for (const type of [0, 25, -1, 1.5, Number.NaN, Infinity, "3" as unknown as number, undefined as unknown as number]) expect(fromLab(type, 0), String(type)).toBeNull();
    expect(fromLab(1, 0)).toEqual({ id: "T", turn: 0 });
    expect(fromLab(24, 0)?.id).toBe("Q");
  });

  it("el giro que sale de un tipo de Lab es siempre uno de los cuatro, con cualquier cantidad de cuartos de vuelta", () => {
    for (let type = 1; type <= 24; type++)
      for (const rotation of [0, 1, 2, 3, 4, 5, 7, -1, -6]) {
        const drawn = fromLab(type, rotation)!;
        expect(TURNS, `tipo ${type} girado ${rotation}`).toContain(drawn.turn);
        // Girar una vuelta entera de más o de menos da lo mismo
        expect(drawn, `tipo ${type} girado ${rotation}`).toEqual(fromLab(type, (((rotation % 4) + 4) % 4)));
      }
  });

  it("el camino de la A llega derecho a la iglesia por los cuatro lados: termina en un tramo recto hasta el centro", () => {
    //   La iglesia no gira con la loseta, así que el camino tiene que llegarle
    //   de frente venga de donde venga. Cuando terminaba en un gancho hacia la
    //   puerta, al girar la loseta el gancho asomaba por detrás de la torre.
    //
    //        ⛪   (50, 50)
    //        ║    tramo recto: más largo que lo que la iglesia baja desde el centro
    //       ╔╝    la curva queda afuera, más abajo que la iglesia
    //       ║
    const reach = CHURCH.box[3] - 50;
    for (const turn of TURNS) {
      const road = steps(turnPath(ROADS.abbey, turn));
      const last = road[road.length - 1];
      const before = road[road.length - 2].pts;
      const from = before[before.length - 1];
      expect(last.cmd, `giro ${turn}`).toBe("L");
      expect(last.pts, `giro ${turn}`).toEqual([[50, 50]]);
      // Recto de verdad: corre por uno de los dos ejes que pasan por el centro
      expect(from[0] === 50 || from[1] === 50, `giro ${turn}: el tramo parte en ${from}`).toBe(true);
      expect(Math.hypot(from[0] - 50, from[1] - 50), `giro ${turn}`).toBeGreaterThan(reach);
    }
    // Sin girar entra por abajo, que es donde está la puerta, y la curva no alcanza a meterse bajo la iglesia
    const upright = steps(ROADS.abbey);
    const [x, y] = upright[upright.length - 2].pts[upright[upright.length - 2].pts.length - 1];
    expect(x).toBe(50);
    expect(y).toBeGreaterThan(CHURCH.box[3]);
    // El gancho de antes no pasa esta prueba: su último tramo salía de (63, 62), fuera de los dos ejes
    const hook = steps("M50 100 C50 92 42 90 42 82 C42 76 48 72 54 69 C58 67 62 65 63 62 L50 50");
    const [hx, hy] = hook[hook.length - 2].pts[2];
    expect(hx === 50 || hy === 50).toBe(false);
  });

  it("un giro de Lab que no se entiende cuenta como sin girar: fromLab nunca lanza por el giro", () => {
    //   fromLab hace una cuenta con el giro ANTES de limpiarlo. Con un Symbol o
    //   un BigInt esa cuenta reventaba (TypeError) aunque toTurn ya no lanza.
    const stubborn = { valueOf: () => { throw new Error("no"); } };
    for (let type = 1; type <= 24; type++) {
      const still = fromLab(type, 0);
      for (const odd of [Symbol("giro"), Object.create(null), stubborn, Number.NaN, undefined, "hola", Infinity, {}])
        expect(fromLab(type, odd as unknown as number), `tipo ${type}`).toEqual(still);
      // Un BigInt y un texto con un número sí se entienden
      expect(fromLab(type, BigInt(1) as unknown as number), `tipo ${type}`).toEqual(fromLab(type, 1));
      expect(fromLab(type, "3" as unknown as number), `tipo ${type}`).toEqual(fromLab(type, 3));
    }
  });

  it("los lados y la grilla entienden cualquier giro: una vuelta de más, un giro negativo o un giro como texto", () => {
    const ODD: readonly (readonly [unknown, Turn])[] = [[450, 90], [-90, 270], [360, 0], ["90", 90], ["270", 270], [-180, 180], [Number.NaN, 0], [undefined, 0]];
    for (const t of BASE_TILES)
      for (const [odd, turn] of ODD) {
        expect(rotateEdges(t.edges, odd as Turn), `${t.id} ${String(odd)}`).toEqual(rotateEdges(t.edges, turn));
        expect(layoutOf(t.id, odd as Turn), `${t.id} ${String(odd)}`).toEqual(layoutOf(t.id, turn));
      }
    // Y nunca dejan un lado sin nombre
    expect(rotateEdges(tileById("D").edges, 450 as Turn)).toEqual(["camino", "ciudad", "camino", "campo"]);
  });

  it("la grilla de cada loseta dice por cada lado lo mismo que su dibujo, en los cuatro giros", () => {
    for (const t of BASE_TILES) for (const turn of TURNS) expect(edgesOf(layoutOf(t.id, turn)), `${t.id} ${turn}°`).toEqual(rotateEdges(t.edges, turn));
  });

  it("de un tipo de Lab girado se llega a nuestra letra y nuestro giro: la misma grilla", () => {
    for (let type = 1; type <= 24; type++)
      for (let rotation = 0; rotation < 4; rotation++) {
        let grid = LAB_LAYOUT[type - 1].split("/").map((row) => [...row.match(/../g)!]);
        for (let k = 0; k < rotation; k++) grid = grid.map((_, r) => grid.map((row) => row[r]).reverse());
        const { id, turn } = fromLab(type, rotation)!;
        expect(id, `tipo ${type}`).toBe(LAB_LETTER[type - 1]);
        expect(layoutOf(id, turn), `tipo ${type} girado ${rotation}`).toEqual(grid);
      }
  });

  it("una ciudad de un lado es la misma figura mirando a cualquiera de los cuatro lados", () => {
    const north = (depth?: number) => flatten(turnPath(capPath("N", depth), 0));
    // El hondo de siempre y dos que ninguna loseta usa: la regla vale para cualquiera
    for (const depth of [undefined, 15, 30]) {
      const turned = (turn: Turn) => flatten(turnPath(capPath("N", depth), turn)).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`);
      const drawn = (side: "E" | "S" | "W") => flatten(capPath(side, depth)).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`);
      expect(new Set(drawn("E")), `E ${depth}`).toEqual(new Set(turned(90)));
      expect(new Set(drawn("S")), `S ${depth}`).toEqual(new Set(turned(180)));
      expect(new Set(drawn("W")), `W ${depth}`).toEqual(new Set(turned(270)));
      // Por el medio entra justo lo que dice su fondo
      expect(Math.max(...north(depth).map(([, y]) => y))).toBeCloseTo(depth ?? CAP_DEPTH, 1);
    }
  });

  it("la ciudad de un lado es la curva pareja: su control va al doble del hondo", () => {
    expect(capWall()).toBe("M0 0Q50 45 100 0");
    expect(capWall(15)).toBe("M0 0Q50 30 100 0");
    // Y su contorno empieza y termina en las dos esquinas de su lado
    const north = flatten(capPath("N"));
    expect(north[0]).toEqual([0, 0]);
    expect(north.some(([x, y]) => x === 100 && y === 0)).toBe(true);
  });

  it("murallas y caminos se arman sobre la retícula de 10: extremos y controles en 0, 10, 20… 100", () => {
    //   R1 del brief (docs/brief-dibujo-0.4.md). Dos cosas van en la de 5, y
    //   las dos están en la bitácora con su razón:
    //   - el control de la ciudad de un lado, 45 (hondo 22,5): con 40 el campo de
    //     arriba de la L a 180° quedaba con un paso de 2,2 (pide 4), y con 50 la
    //     cara de la muralla tapaba el centro (50, 30), que es campo;
    //   - la punta del camino de la puerta (S, T), que termina sobre la muralla de
    //     tres lados, y esa muralla pasa por y = 55 al medio (su control está en
    //     (50, 10), en la retícula);
    //   Si aparece otro, va a la bitácora con su razón.
    //   (Hasta la etapa «piezas» del dibujo 0.4 había una tercera: la ondulación del
    //   ramal, siete números en la de 5. Con la iglesia nueva el ramal quedó derecho y
    //   esa excepción se fue.)
    //   (Desde la etapa de ramales con el vaivén afuera (docs/bitacora-0.4.md, «etapa extra:
    //   ramales») hasta «caminos del 0.3» hubo otra: el
    //   ramal de los cruces, la S del recto a escala 0,3, con sus controles fuera de la de 10.
    //   Ese ramal dejó de usarse y su excepción se fue con él.)
    //
    //   Y una excepción que no es de la de 5: los diez trazos de 0.3 (FROM_03, arriba del archivo),
    //   en la L, la W, la X, la V, la J y la K. Razón: WHY_03. No se llevaron a la retícula a
    //   propósito: el dueño los pidió tal cual (docs/bitacora-0.4.md, «caminos del 0.3»). La excepción
    //   no queda abierta:
    //   - va por nombre de trazo, y la lista de nombres es exactamente la de FROM_03;
    //   - cada trazo tiene que ser, letra por letra, el que FROM_03 copió de 0.3;
    //   - y cuántos de sus números caen fuera de la de 10 se cuenta aquí (103 en total).
    //   Si un trazo de 0.3 cambia, o un camino nuevo sale de la retícula, esta prueba falla.
    const numbers = (d: string) => steps(d).flatMap(({ pts }) => pts.flat());
    const cities = BASE_TILES.flatMap((t) => t.cities ?? []);
    // Las dos de la I son la tapa de la E y su espejo (desde la etapa «ultima»): van con las de un lado
    const capLike = (c: (typeof cities)[number]) => c.kind === "cap" || c.kind === "twin";
    const walls = [...cities.filter((c) => !capLike(c)).map(CITY_PATH), NORTH_WALL, BAND_SOUTH_WALL, SOUTH_WALL, CORNER_WALL.NW, CORNER_WALL.NE];
    for (const d of walls) expect(numbers(d).filter((value) => value % 10 !== 0), d).toEqual([]);
    // La de un lado: solo su control sale de la de 10 (45 mirando al norte, 55 o 45 girada)
    expect(2 * CAP_DEPTH).toBe(45);
    for (const d of [...cities.filter(capLike).map(CITY_PATH), TWIN_WALL.N, TWIN_WALL.W]) expect(numbers(d).filter((value) => value % 10 !== 0 && value !== 45 && value !== 55), d).toEqual([]);
    // Los caminos, todos enteros en la de 10, salvo la punta de la puerta y los trazos de 0.3.
    const from03 = new Set(Object.keys(FROM_03));
    for (const [name, d] of Object.entries(ROADS)) if (!from03.has(name)) expect(numbers(d).filter((value) => value % 10 !== 0), name).toEqual(name === "gate" ? [GATE[1]] : []);
    // La excepción, acotada: los mismos nombres, los mismos trazos y la misma cuenta
    expect(Object.keys(ROADS).filter((name) => from03.has(name)).sort(), WHY_03).toEqual([...from03].sort());
    let outside = 0;
    for (const [name, { d, offGrid }] of Object.entries(FROM_03)) {
      expect(ROADS[name as keyof typeof ROADS], `${name}: ${WHY_03}`).toBe(d);
      const off = numbers(d).filter((value) => value % 10 !== 0).length;
      expect(off, `${name}: números fuera de la retícula de 10`).toBe(offGrid);
      outside += off;
    }
    expect(outside).toBe(103);
    expect(numbers(ROADS.gate).at(-1)).toBe(GATE[1]);
    expect(GATE[1] % 5).toBe(0);
  });

  it("las dos ciudades de la I son la tapa de la E y su espejo por la diagonal", () => {
    //   Esta prueba reemplaza a la que cuidaba la regla del muro común (escrita en el cierre del
    //   2026-12-29 y retirada en la etapa «ultima»): esa pedía que las murallas de la I se separaran
    //   en la esquina de la grilla donde se juntan las dos ciudades y el campo, (20, 20), y que el
    //   muro que compartían fuera la recta de (0, 0) a ese punto. El panel de la lámina leyó esa I
    //   como una sola ciudad en L. La regla nueva: cada ciudad de la I es la tapa de la E.
    const capOfE = tileById("E").cities!.map(CITY_PATH);
    expect(capOfE).toEqual([capPath("N")]);
    expect(TWIN_WALL.N).toBe(capWall(CAP_DEPTH));
    const [north, west] = tileById("I").cities!;
    expect(CITY_PATH(north)).toBe(`${capWall(CAP_DEPTH)}Z`);
    // La del oeste: la misma tapa, (x, y) → (y, x); es la que da la tapa girada al lado oeste
    const points = (d: string) => new Set(flatten(d).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`));
    const swapped = (d: string) => new Set(flatten(d).map(([x, y]) => `${y.toFixed(3)} ${x.toFixed(3)}`));
    expect(points(CITY_PATH(west))).toEqual(swapped(CITY_PATH(north)));
    expect(points(CITY_PATH(west))).toEqual(points(capPath("W")));
  });

  it("las dos ciudades de la I se tocan solo en la esquina (0, 0), y entre sus rellenos el pasto entra por la diagonal hasta ella", () => {
    //   La tapa sale de la esquina con pendiente 45 / 50 = 0,9, menos que la diagonal: la ciudad del
    //   norte queda siempre arriba de la diagonal y la del oeste, su espejo, siempre a la izquierda.
    //
    //      (0,0) ───────────
    //        │╲  norte          ningún punto adentro de los dos rellenos;
    //        │ ╲·               por la diagonal, entre los rellenos, pasto desde la esquina
    //        │oeste
    //
    //   Ojo: esto mide solo el relleno (CITY_PATH). Lo pintado (las franjas de la muralla y la
    //   torre del encuentro) tapa la diagonal hasta cerca de (21, 21); eso lo fija la prueba que
    //   sigue.
    const [north, west] = tileById("I").cities!.map((c) => flatten(CITY_PATH(c)));
    const inBoth = (x: number, y: number) => inside([x, y], north) && inside([x, y], west);
    // Una malla fina de toda la loseta (paso 0,25)
    const both: string[] = [];
    for (let x = 0.125; x < 100; x += 0.25) for (let y = 0.125; y < 100; y += 0.25) if (inBoth(x, y)) both.push(`${x},${y}`);
    expect(both).toEqual([]);
    // La diagonal, desde muy cerca de la esquina: ni en una ciudad ni en la otra
    const diagonal: number[] = [];
    for (let d = 0.05; d <= 100; d += 0.05) if (inside([d, d], north) || inside([d, d], west)) diagonal.push(d);
    expect(diagonal).toEqual([]);
    // Y cada una sí llega a la esquina: a un paso de ella, sobre su lado, es ciudad
    expect(inside([1, 0.5], north)).toBe(true);
    expect(inside([0.5, 1], west)).toBe(true);
  });

  it("en lo pintado de la I, la muralla y la torre del encuentro tapan la diagonal hasta (21,25; 21,25) como mucho; de ahí, pasto", () => {
    //   La prueba de arriba mide los rellenos. Esta mide lo que se ve: el levantamiento de
    //   tools/survey.ts (la escena pintada, a media unidad por celda), por la diagonal que sale de la
    //   esquina común, en los cuatro giros.
    //
    //      (0,0)
    //        ╲ muralla  (las dos franjas, de 5,6 a cada lado de su curva, se montan)
    //         ╲ torre   (la del encuentro, TWIN_MEET = (16,5; 16,5))
    //          ╲·pasto  desde (20,75) o (21,25), según el giro
    //
    //   Es un tope documentado, no una meta: se midió al cerrar la etapa «ultima» (pasto desde
    //   20,75 en los giros 90 y 180, desde 21,25 en 0 y 270). Si lo pintado crece hacia adentro, la I
    //   vuelve a leerse como una ciudad en L, y esta prueba avisa. Si 21 es mucho o no, lo decide quien
    //   dirige con la lámina a la vista (bitácora, «ultima: la I y la plaza»).
    const corners = [[0, 0], [N - 1, 0], [N - 1, N - 1], [0, N - 1]];
    for (const [k, turn] of TURNS.entries()) {
      const scene = sceneOf(tileById("I"), turn);
      const [cx, cy] = corners[k];
      const along = Array.from({ length: 40 * RES }, (_, i) => {
        const x = cx === 0 ? i : cx - i, y = cy === 0 ? i : cy - i;
        return { at: (i + 0.5) / RES, cls: scene.cls[y * N + x] };
      });
      const firstGrass = along.findIndex(({ cls }) => cls === CLS.grass);
      expect(along[firstGrass].at, `${turn}°: donde empieza el pasto`).toBeLessThanOrEqual(21.25);
      // Antes del pasto, solo muralla o torre; desde el pasto hasta (40, 40), solo pasto
      expect(along.slice(0, firstGrass).every(({ cls }) => cls === CLS.wall || cls === CLS.tower), `${turn}°: antes del pasto`).toBe(true);
      expect(along.slice(firstGrass).every(({ cls }) => cls === CLS.grass), `${turn}°: después`).toBe(true);
    }
  });

  it("las murallas que son pares son espejo exacto: esquina NE de la NW, banda sur de la norte, la I oeste de la norte", () => {
    // La I oeste es la tapa de la E espejada por la diagonal (etapa «ultima»); hasta ahí era la
    // cuadrática del muro común, también espejo de la del norte.
    const set = (d: string) => new Set(flatten(d).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`));
    const mirrored = (d: string, f: (x: number, y: number) => [number, number]) => new Set(flatten(d).map(([x, y]) => f(x, y)).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`));
    expect(set(CORNER_WALL.NE)).toEqual(mirrored(CORNER_WALL.NW, (x, y) => [100 - x, y]));
    expect(set(BAND_SOUTH_WALL)).toEqual(mirrored(NORTH_WALL, (x, y) => [x, 100 - y]));
    expect(set(TWIN_WALL.W)).toEqual(mirrored(TWIN_WALL.N, (x, y) => [y, x]));
    // Y la esquina es una sola cúbica de esquina a esquina
    expect(steps(CORNER_WALL.NW).map(({ cmd }) => cmd)).toEqual(["M", "C"]);
  });

  it("todo camino cruza el borde de la loseta en ángulo recto, en las 24 losetas y en los cuatro giros", () => {
    //   Si un camino sale inclinado, al juntar dos losetas el eje quiebra en
    //   la costura. Saliendo derecho, cualquier camino empalma con el de la
    //   vecina, sea un recto, un codo o un ramal (§11 del brief, 2026-12-29).
    //
    //        loseta A │ loseta B
    //        ════════╗│
    //                ╚╪══════      ← mal: llega inclinado al borde
    //        ═════════╪══════      ← bien: la tangente es perpendicular al borde
    //
    //   Hasta la etapa caminos-y-esquina el recto salía a 18,4°.
    const onEdge = (value: number) => value === 0 || value === 100;
    let ends = 0;
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const road of t.roads ?? []) {
          const list = steps(turnPath(road, turn));
          const points = list.flatMap(({ pts }) => pts);
          // En cada punta, hacia dónde sale: el primer punto distinto de la punta
          const heading = (from: readonly number[], rest: readonly (readonly number[])[]) => {
            const next = rest.find(([x, y]) => x !== from[0] || y !== from[1])!;
            return [next[0] - from[0], next[1] - from[1]];
          };
          const tips = [
            { at: points[0], to: heading(points[0], points.slice(1)) },
            { at: points[points.length - 1], to: heading(points[points.length - 1], points.slice(0, -1).reverse()) },
          ];
          let touches = 0;
          for (const { at, to } of tips) {
            const [x, y] = at;
            if (!onEdge(x) && !onEdge(y)) continue;
            touches++;
            ends++;
            // En un borde vertical (x = 0 o 100) sale horizontal; en uno horizontal, vertical
            if (onEdge(x)) expect(to[1], `${t.id} ${turn}° ${road}: sale de (${x}, ${y}) inclinado`).toBeCloseTo(0, 9);
            if (onEdge(y)) expect(to[0], `${t.id} ${turn}° ${road}: sale de (${x}, ${y}) inclinado`).toBeCloseTo(0, 9);
          }
          // Todo camino toca al menos un borde
          expect(touches, `${t.id} ${turn}° ${road}`).toBeGreaterThan(0);
        }
    // D, U: 2 puntas; J, K, O, P, V: 2; A, S, T: 1; L, W: 3; X: 4. Por cuatro giros
    expect(ends).toBe(4 * (2 * 2 + 5 * 2 + 3 * 1 + 2 * 3 + 4));
  });

  it("todo camino es una de tres piezas de regla propia, girada o en espejo, o uno de los trazos de 0.3 escritos por nombre", () => {
    //   regla propia:  recto  D, U     codo abierto  O, P     ramal derecho  A, S, T (la puerta, recortado)
    //   trazo de 0.3:  V (WS)   J (ES)   K (WSc)   L (lowE, lowS, lowW)   W (toE, toS, toW)   X (los cuatro to)
    //
    //   Hasta la etapa caminos-y-esquina del dibujo 0.4 eran tres piezas, con un solo codo para J, K,
    //   O, P y V. Ahí salieron dos codos de la misma regla, el cerrado (J, K, V) y el abierto (O, P).
    //   En «a pedido del dueño» el codo cerrado pasó a ser un cuarto de círculo y el recto se apartó
    //   8,9 del eje. En la etapa de ramales con el vaivén afuera el ramal de los cruces (L, W, X) pasó a
    //   ser la S del recto a escala 0,3, y quedaron cinco piezas (docs/bitacora-0.4.md, «etapa extra:
    //   ramales»).
    //
    //   En «caminos del 0.3» (2026-12-29) el dueño pidió reponer tal cual los trazos de 0.3 en la V, la
    //   J, la K, la L, la W y la X (WHY_03). El codo cerrado y el ramal con vaivén dejaron de usarse y
    //   se borraron. Quedan tres piezas de regla propia; los trazos de 0.3 no son piezas (la J, la K
    //   y la V tienen cada una el suyo, como en 0.3) y se piden aquí por nombre, loseta por loseta.
    const key = (points: readonly (readonly number[])[]) => points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(";");
    const forms = (d: string) => TURNS.flatMap((turn) => [false, true].map((mirror) => key(steps(turnPath(d, turn)).flatMap(({ pts }) => pts).map(([x, y]) => (mirror ? [100 - x, y] : [x, y])))));
    const pieces = { recto: forms(ROADS.WE), abierto: forms(ROADS.ESt), derecho: forms(ROADS.abbey) };
    const used: Record<string, Set<string>> = { recto: new Set(), abierto: new Set(), derecho: new Set() };
    const from03 = new Map<string, string>(Object.entries(FROM_03).map(([name, { d }]) => [d, name]));
    const old: Record<string, string[]> = {};
    for (const t of BASE_TILES)
      for (const road of t.roads ?? []) {
        const name = from03.get(road);
        if (name) {
          (old[t.id] ??= []).push(name);
          expect(FROM_03[name as keyof typeof FROM_03].tiles, `${t.id}: ${name}`).toContain(t.id);
          continue;
        }
        const mine = key(steps(road).flatMap(({ pts }) => pts));
        const piece = Object.entries(pieces).find(([, list]) => list.includes(mine))?.[0];
        if (piece) {
          used[piece].add(t.id);
          continue;
        }
        // El ramal derecho recortado (la puerta): el mismo de la abadía, igual hasta su
        // último tramo derecho, que se corta antes de llegar al centro (y nunca pasa más allá)
        const mineSteps = steps(road);
        const spurSteps = steps(ROADS.abbey);
        expect(mineSteps.length, `${t.id}: ${road}`).toBe(spurSteps.length);
        expect(key(mineSteps.slice(0, -1).flatMap(({ pts }) => pts)), `${t.id}: ${road}`).toBe(key(spurSteps.slice(0, -1).flatMap(({ pts }) => pts)));
        const [x1, y1] = mineSteps[mineSteps.length - 1].pts[0];
        const [, yFrom] = spurSteps[spurSteps.length - 2].pts[spurSteps[spurSteps.length - 2].pts.length - 1];
        expect([x1, y1 >= 50 && y1 < yFrom], `${t.id}: ${road}`).toEqual([50, true]);
        used.derecho.add(t.id);
      }
    expect(Object.fromEntries(Object.entries(used).map(([name, ids]) => [name, [...ids].sort().join("")]))).toEqual({ recto: "DU", abierto: "OP", derecho: "AST" });
    // Los trazos de 0.3, loseta por loseta, en el orden en que los anota tiles.ts (el mismo de 0.3)
    expect(old, WHY_03).toEqual({ J: ["ES"], K: ["WSc"], L: ["lowE", "lowS", "lowW"], V: ["WS"], W: ["toE", "toS", "toW"], X: ["toN", "toE", "toS", "toW"] });
    // Y en la L los tres se juntan donde dice su cruce, como en 0.3
    expect(tileById("L").hub).toEqual([50, 55]);
  });
});

describe("TileBack: el reverso de una loseta", () => {
  it("lleva sus colores escritos, sin variables CSS (los lectores de EPUB no las leen), y queda oculto al lector de pantalla", () => {
    const svg = renderToStaticMarkup(createElement(TileBack, { size: 20 }));
    expect(svg).toMatch(/^<svg viewBox="0 0 100 100" width="20" height="20" aria-hidden="true"/);
    expect(svg).not.toContain("var(--");
    expect(renderToStaticMarkup(createElement(TileBack, {}))).toContain('width="34"');
  });

  it("lleva una torre y no una letra: una \"C\" al lado de las opciones A, B y C de un ejercicio se leía como una opción más", () => {
    const svg = renderToStaticMarkup(createElement(TileBack, {}));
    expect(svg).not.toContain("<text");
    expect(svg).not.toMatch(/font-family|font-size/);
    // La torre: un solo trazo relleno de tinta, con sus tres almenas y su puerta en arco
    expect(svg).toContain(`<path d="${TOWER}" fill="#2a241c">`);
    expect((TOWER.match(/A7 7 /g) ?? []).length).toBe(1);
    expect((TOWER.match(/V29/g) ?? []).length).toBe(3);
  });

  /**
   * El contorno de la torre como puntos. El arco de la puerta entra hacia
   * adentro, así que para medir por fuera basta con su cuerda (una recta).
   * Se toman solo las coordenadas: los radios y banderas del arco no cuentan.
   */
  const towerOutline = () => {
    const arc = /A7 7 0 0 0 (\d+) (\d+)/.exec(TOWER)!;
    return flatten(TOWER.replace(arc[0], `L${arc[1]} ${arc[2]}`));
  };

  it("la torre va entera adentro del filete interior (12 a 88) y justo al centro", () => {
    const outline = towerOutline();
    const xs = outline.map(([x]) => x);
    const ys = outline.map(([, y]) => y);
    for (const value of [...xs, ...ys]) {
      expect(value).toBeGreaterThanOrEqual(12);
      expect(value).toBeLessThanOrEqual(88);
    }
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBe(50);
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBe(50);
  });

  it("la torre no toca las volutas de las esquinas: queda a 2 unidades o más de su tinta", () => {
    //      ╭──╮
    //      │ ╭╯ ← voluta          antes la torre iba 5 más abajo y su esquina
    //      ╰╯   ┌─┐ ┌─┐ ┌─┐       de abajo se montaba 0,4 sobre la voluta de
    //           │ └─┘ └─┘ │       la esquina opuesta
    const svg = renderToStaticMarkup(createElement(TileBack, {}));
    const scrolls = [...svg.matchAll(/<path d="([^"]+)" stroke-width="2.5">/g)].map((match) => flatten(match[1]));
    expect(scrolls).toHaveLength(4);
    // El contorno, punto por punto cada 0,05
    const outline = towerOutline();
    const dense: [number, number][] = [];
    for (let k = 0; k < outline.length; k++) {
      const [ax, ay] = outline[k];
      const [bx, by] = outline[(k + 1) % outline.length];
      const parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.05));
      for (let step = 0; step < parts; step++) dense.push([ax + ((bx - ax) * step) / parts, ay + ((by - ay) * step) / parts]);
    }
    const toSegment = ([px, py]: [number, number], [ax, ay]: [number, number], [bx, by]: [number, number]) => {
      const span = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = span === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / span));
      return Math.hypot(px - (ax + (bx - ax) * t), py - (ay + (by - ay) * t));
    };
    for (const [index, scroll] of scrolls.entries()) {
      let gap = Infinity;
      for (const point of dense) for (let k = 1; k < scroll.length; k++) gap = Math.min(gap, toSegment(point, scroll[k - 1], scroll[k]));
      // La voluta se dibuja con un trazo de 2,5: su tinta llega a 1,25 del eje
      expect(gap - 1.25, `voluta ${index}`).toBeGreaterThanOrEqual(2);
    }
  });
});
