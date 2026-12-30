import { BASE_TILES, tileById, TURNS } from "losetario";
import { describe, expect, it } from "vitest";
import { describeTile } from "../src/lib/describe";

describe("describeTile", () => {
  it("nombra la D como el primer ejemplo, en los dos idiomas", () => {
    expect(describeTile(tileById("D"), 0, "es")).toBe("Ciudad al norte, camino de este a oeste");
    expect(describeTile(tileById("D"), 0, "en")).toBe("City to the north, road from east to west");
  });

  it("la nombra en su giro", () => {
    expect(describeTile(tileById("D"), 90, "es")).toBe("Ciudad al este, camino de norte a sur");
    expect(describeTile(tileById("D"), 180, "en")).toBe("City to the south, road from east to west");
  });

  it("distingue dos ciudades de una que cruza", () => {
    expect(describeTile(tileById("H"), 0, "es")).toBe("Dos ciudades, al norte y al sur");
    expect(describeTile(tileById("G"), 0, "es")).toBe("Ciudad de este a oeste");
    expect(describeTile(tileById("F"), 0, "es")).toBe("Ciudad de este a oeste con escudo");
  });

  it("cubre monasterios, cruces y ciudades de tres y cuatro lados", () => {
    expect(describeTile(tileById("A"), 0, "es")).toBe("Monasterio, camino al sur");
    expect(describeTile(tileById("B"), 0, "en")).toBe("Monastery surrounded by fields");
    expect(describeTile(tileById("X"), 0, "es")).toBe("Cruce de cuatro caminos");
    expect(describeTile(tileById("L"), 0, "es")).toBe("Ciudad al norte, cruce de caminos al este, sur y oeste");
    expect(describeTile(tileById("R"), 0, "en")).toBe("City on three sides, field to the south");
    expect(describeTile(tileById("C"), 0, "es")).toBe("Ciudad en los cuatro lados con escudo");
  });

  it("da un texto limpio para las 24 losetas en los cuatro giros", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const lang of ["es", "en"] as const) {
          const name = describeTile(t, turn, lang);
          expect(name).toMatch(/^[A-ZÁÉÍÓÚ]/);
          expect(name).not.toMatch(/undefined|null|NaN|\s{2}/);
        }
  });
});
