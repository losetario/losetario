import { describe, expect, it } from "vitest";
// Se importa la tabla guardada además de rehacerla: si baked.ts quedó roto (un
// conflicto mal resuelto, una edición a mano), esta prueba no llega ni a cargar.
import { GROUNDS, LANDSCAPES, SPOTS, TOWNS, VILLAGES } from "./baked";
import { bakedSource } from "../tools/bake";
import { allowSlowTests } from "./slow.fixture";
import { BASE_TILES } from "./tiles";

// Rehace la tabla entera para compararla con la guardada.
allowSlowTests();

describe("la tabla guardada (baked.ts)", () => {
  // Con `vitest -u` (pnpm bake) esta misma prueba reescribe el archivo.
  it("está al día con el dibujo: es lo que survey.ts mediría hoy", async () => {
    await expect(bakedSource()).toMatchFileSnapshot("./baked.ts");
  });

  it("trae las 24 losetas, con sus cuatro giros, y casas solo donde hay ciudad", () => {
    const ids = BASE_TILES.map((t) => t.id);
    expect(Object.keys(SPOTS)).toEqual(ids);
    expect(Object.keys(GROUNDS)).toEqual(ids);
    expect(Object.keys(LANDSCAPES)).toEqual(ids);
    expect(Object.keys(TOWNS)).toEqual(BASE_TILES.filter((t) => t.cities).map((t) => t.id));
    for (const id of ids) expect(SPOTS[id]).toHaveLength(4);
  });

  it("trae la aldea de cada loseta con ciudad: una lista por giro, aunque en ese giro no quepa ninguna casa", () => {
    expect(Object.keys(VILLAGES)).toEqual(Object.keys(TOWNS));
    for (const [id, turns] of Object.entries(VILLAGES)) {
      expect(turns, id).toHaveLength(4);
      for (const village of turns) expect(Array.isArray(village), id).toBe(true);
    }
    // Y trae casas de verdad: la tabla no quedó vacía por un horneado a medias
    expect(Object.values(VILLAGES).flat(2).length).toBeGreaterThan(100);
  });
});
