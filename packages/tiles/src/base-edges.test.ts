import { describe, expect, it } from "vitest";
import SAVED from "../test/base-edges.json?raw";
import { BASE_TILES, rotateEdges, TURNS, type Edge, type TileId, type Turn } from "./tiles";

// Los lados de las 24 losetas, congelados en test/base-edges.json.
//
//   BASE_TILES ──► id, edges, count, si tiene escudo, si tiene monasterio
//                                   │
//                                   ▼
//                       test/base-edges.json   (¿igual?)
//
// Es lo que el juego necesita saber de una loseta para encajarla: qué hay en
// cada lado, cuántas trae la caja, si su ciudad vale doble y si tiene
// monasterio. Nada de coordenadas: el dibujo puede cambiar sin tocar esto.
//
// El archivo NO se regenera solo. Es un acuerdo escrito: si alguien cambia un
// lado o la cantidad de una loseta, esta prueba falla, y el archivo se edita a
// mano, a propósito, sabiendo que cambia lo que el juego entiende de esa
// loseta (y que es una versión mayor). Si falla sin que nadie haya querido
// cambiar un lado, lo que se rompió es el cambio, no el archivo.
//
// Va en src/ y no en test/ porque test/ no entra en el `include` de las
// pruebas (solo src/ y tools/). Se lee como texto (?raw) porque el tsconfig del
// paquete no tiene los tipos de Node ni resolveJsonModule.

type Saved = { id: TileId; edges: [Edge, Edge, Edge, Edge]; count: number; shield: boolean; monastery: boolean };

const FILE: Saved[] = JSON.parse(SAVED);
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWX".split("");
const KINDS: readonly Edge[] = ["ciudad", "camino", "campo"];

/**
 * Un cuarto de vuelta en sentido horario, hecho a mano: lo que estaba al
 * oeste queda al norte, lo del norte al este, y así.
 *
 *          N                   W
 *        W   E    ──►        S   N
 *          S                   E
 *
 * No usa rotateEdges a propósito: es la cuenta con que se la compara.
 */
const quarter = ([n, e, s, w]: Saved["edges"]): Saved["edges"] => [w, n, e, s];
const turned = (edges: Saved["edges"], turn: Turn) => {
  let out = edges;
  for (let k = 0; k < turn / 90; k++) out = quarter(out);
  return out;
};

describe("el archivo congelado de lados", () => {
  it("trae las 24 letras, de la A a la X, una vez cada una", () => {
    expect(FILE.map(({ id }) => id)).toEqual(LETTERS);
  });

  it("dice de cada loseta solo sus lados, su cantidad y dos sí o no: nada de geometría", () => {
    for (const tile of FILE) {
      expect(Object.keys(tile), tile.id).toEqual(["id", "edges", "count", "shield", "monastery"]);
      expect(tile.edges.length, tile.id).toBe(4);
      for (const edge of tile.edges) expect(KINDS, tile.id).toContain(edge);
      expect(Number.isInteger(tile.count) && tile.count > 0, tile.id).toBe(true);
      expect(typeof tile.shield, tile.id).toBe("boolean");
      expect(typeof tile.monastery, tile.id).toBe("boolean");
    }
  });

  it("suma las 72 fichas de la caja", () => {
    expect(FILE.reduce((sum, { count }) => sum + count, 0)).toBe(72);
  });

  it("termina en salto de línea, como lo deja un editor", () => {
    expect(SAVED.endsWith("]\n")).toBe(true);
  });
});

describe("BASE_TILES dice lo mismo que el archivo congelado", () => {
  it("las mismas 24 letras, en el mismo orden", () => {
    expect(BASE_TILES.map(({ id }) => id)).toEqual(FILE.map(({ id }) => id));
  });

  it("cada loseta: sus cuatro lados, su cantidad, si tiene escudo y si tiene monasterio", () => {
    for (const [index, tile] of BASE_TILES.entries()) {
      const saved = FILE[index];
      expect(
        { id: tile.id, edges: tile.edges, count: tile.count, shield: Boolean(tile.shield), monastery: Boolean(tile.monastery) },
        tile.id,
      ).toEqual(saved);
    }
  });

  it("BASE_TILES también suma 72 fichas", () => {
    expect(BASE_TILES.reduce((sum, { count }) => sum + count, 0)).toBe(72);
  });

  it("en los cuatro giros, rotateEdges deja los lados donde los deja la cuenta hecha a mano", () => {
    for (const [index, tile] of BASE_TILES.entries())
      for (const turn of TURNS) expect(rotateEdges(tile.edges, turn), `${tile.id} ${turn}°`).toEqual(turned(FILE[index].edges, turn));
  });

  it("y la cuenta a mano gira hacia donde se cree: la D girada 90° tiene la ciudad al este", () => {
    // D sin girar: ciudad al norte, camino al este y al oeste, campo al sur
    const d = FILE.find(({ id }) => id === "D")!;
    expect(turned(d.edges, 0)).toEqual(["ciudad", "camino", "campo", "camino"]);
    expect(turned(d.edges, 90)).toEqual(["camino", "ciudad", "camino", "campo"]);
    expect(turned(d.edges, 180)).toEqual(["campo", "camino", "ciudad", "camino"]);
    expect(turned(d.edges, 270)).toEqual(["camino", "campo", "camino", "ciudad"]);
  });
});
