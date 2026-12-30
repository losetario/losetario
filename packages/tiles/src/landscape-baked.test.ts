import { describe, expect, it } from "vitest";
// Este archivo no importa tools/survey.ts a propósito: el levantamiento apaga
// la lectura de la tabla (measureLandscape), y aquí se prueba justo esa lectura.
import { LANDSCAPES } from "./baked";
import { bushesOf, farmOf, landscapeFromFields, landscapeOf, measureLandscape, pinesOf, placeLandscape, turnProp } from "./fixtures";
import { BASE_TILES, tileById, TURNS, type BaseTile } from "./tiles";

describe("el paisaje horneado (LANDSCAPES en baked.ts)", () => {
  it("al dibujar una loseta del catálogo se lee de la tabla, sin correr la regla", () => {
    for (const t of BASE_TILES) {
      // El mismo objeto de la tabla: no se armó de nuevo con la regla
      expect(landscapeOf(t), t.id).toBe(LANDSCAPES[t.id]);
      // Una copia con el mismo contenido también lee la tabla
      expect(landscapeOf({ ...t }), t.id).toBe(LANDSCAPES[t.id]);
      const { farm, pines, bushes } = LANDSCAPES[t.id];
      for (const turn of TURNS) {
        expect(farmOf(t, turn), `${t.id} ${turn}°`).toEqual(farm && turnProp(farm, turn));
        expect(new Set(pinesOf(t, turn).map(String)), `${t.id} ${turn}°`).toEqual(new Set(pines.map((pine) => String(turnProp(pine, turn)))));
        expect(new Set(bushesOf(t, turn).map(String)), `${t.id} ${turn}°`).toEqual(new Set(bushes.map((bush) => String(turnProp(bush, turn)))));
      }
    }
  });

  it("una loseta que no es la del catálogo (otros caminos) no lee la tabla: sale de la regla", () => {
    const own: BaseTile = { ...tileById("U"), roads: ["M0 50L100 50"] };
    expect(landscapeOf(own)).not.toBe(LANDSCAPES.U);
    expect(landscapeOf(own)).toEqual(landscapeFromFields(placeLandscape(own)));
  });

  // Va al final: apaga la lectura de la tabla para lo que queda de este archivo
  it("con measureLandscape() (lo llama el levantamiento) sale siempre de la regla, y da lo mismo que la tabla", () => {
    measureLandscape();
    for (const t of BASE_TILES) {
      expect(landscapeOf(t), t.id).not.toBe(LANDSCAPES[t.id]);
      expect(landscapeOf(t), t.id).toEqual(LANDSCAPES[t.id]);
    }
  });
});
