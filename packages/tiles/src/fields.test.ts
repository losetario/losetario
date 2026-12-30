import { describe, expect, it } from "vitest";
import { fieldPath } from "./fields";
import { flatten, inside } from "./paths";
import { allowSlowTests } from "./slow.fixture";
import { fieldRooms } from "../tools/survey";
import { BASE_TILES, layoutOf, TURNS, type TileId, type Turn } from "./tiles";

// Mide el pasto de cada campo, celda por celda, en los cuatro giros.
allowSlowTests();

const fieldsOf = (id: TileId, turn: Turn = 0) => [...new Set(layoutOf(id, turn).flat().filter((label) => label[0] === "F"))];

describe("campos dentro de una loseta", () => {
  it("cada campo del dibujo tiene su forma, y dos campos nunca comparten la misma", () => {
    for (const { id } of BASE_TILES) {
      const labels = fieldsOf(id);
      expect(new Set(labels.map((label) => fieldPath(id, label))).size).toBe(labels.length);
    }
  });

  it("pedir un campo que la loseta no tiene es un error con nombre", () => {
    expect(() => fieldPath("D", "F9")).toThrow(/has no field F9/);
    expect(() => fieldPath("D", "F9")).toThrow(expect.objectContaining({ code: "unknown-field" }));
    // Y una loseta que no existe se dice con su nombre, no con un error de JavaScript
    for (const id of ["Z", "", "d", "constructor"]) expect(() => fieldPath(id as TileId, "F1"), id).toThrow(expect.objectContaining({ code: "unknown-tile" }));
  });

  it("entre todos los campos cubren la loseta entera, sin montarse", () => {
    for (const { id } of BASE_TILES) {
      const shapes = fieldsOf(id).map((label) => flatten(fieldPath(id, label)));
      if (!shapes.length) continue;
      for (let x = 1.3; x < 100; x += 2.5)
        for (let y = 1.3; y < 100; y += 2.5) expect(shapes.filter((shape) => inside([x, y], shape)).length, `${id} (${x}, ${y})`).toBe(1);
    }
  });

  it("cada celda de campo de la grilla 5×5 cae dentro de la forma de su campo", () => {
    for (const { id } of BASE_TILES) {
      const grid = layoutOf(id, 0);
      grid.forEach((row, r) =>
        row.forEach((label, c) => {
          if (label[0] === "F") expect(inside([c * 20 + 10, r * 20 + 10], flatten(fieldPath(id, label))), `${id} fila ${r} columna ${c} (${label})`).toBe(true);
        }),
      );
    }
  });

  it("todo campo se ve de una sola pieza, con pasto de sobra y sin angosturas, en los cuatro giros", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS) {
        const rooms = fieldRooms(t, turn);
        expect([...rooms.keys()].sort(), `${t.id} ${turn}°`).toEqual(fieldsOf(t.id).sort());
        for (const [label, room] of rooms) {
          const name = `${t.id} ${turn}° ${label}`;
          // Partido en dos se leería como dos campos; el granjero acostado ocupa unas 400 unidades²
          expect(room.pieces, `${name}: piezas`).toBe(1);
          expect(room.area, `${name}: pasto`).toBeGreaterThanOrEqual(700);
          expect(room.corridor, `${name}: paso más angosto`).toBeGreaterThanOrEqual(4);
        }
      }
  });
});
