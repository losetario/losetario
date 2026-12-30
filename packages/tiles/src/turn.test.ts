import { describe, expect, it } from "vitest";
import { quartersToDegrees, toTurn, TURNS } from "./turn";

describe("toTurn: lo que llegue como giro, llevado a 0, 90, 180 o 270", () => {
  it("deja igual los cuatro giros de siempre", () => {
    expect(TURNS).toEqual([0, 90, 180, 270]);
    for (const turn of TURNS) expect(toTurn(turn)).toBe(turn);
  });

  it("da la vuelta completa: 360 es 0, 450 es 90 y -90 es 270", () => {
    expect([360, 720, -360].map(toTurn)).toEqual([0, 0, 0]);
    expect([450, -270, 810].map(toTurn)).toEqual([90, 90, 90]);
    expect([-180, 540].map(toTurn)).toEqual([180, 180]);
    expect([-90, 630, -450].map(toTurn)).toEqual([270, 270, 270]);
    // -0 también es "sin girar", y sale como 0 de verdad (no como -0)
    expect(Object.is(toTurn(-0), 0)).toBe(true);
  });

  it("lee un giro que viene como texto, como en una URL o un JSON", () => {
    expect(["0", "90", "180", "270", "-90", " 450 "].map(toTurn)).toEqual([0, 90, 180, 270, 270, 90]);
  });

  it("un giro a medias va al cuarto de vuelta más cercano", () => {
    expect([44, 46, 88, 134, 136, 314, 316].map(toTurn)).toEqual([0, 90, 90, 90, 180, 270, 0]);
  });

  it("lo que no se entiende queda sin girar", () => {
    for (const odd of [undefined, null, Number.NaN, Infinity, -Infinity, "hola", "", {}, [], true]) expect(toTurn(odd), String(odd)).toBe(0);
  });

  it("nunca lanza: ni con un Symbol ni con un objeto que no se deja convertir en número", () => {
    const stubborn = { valueOf: () => { throw new Error("no"); } };
    for (const odd of [Symbol("giro"), Symbol.iterator, Object.create(null), stubborn]) expect(toTurn(odd)).toBe(0);
    // Un número grande de los nuevos (BigInt) sí se entiende
    expect(toTurn(BigInt(450))).toBe(90);
  });
});

describe("quartersToDegrees: el giro que llega en cuartos de vuelta, como lo guarda el motor", () => {
  it("un cuarto de vuelta son 90 grados, hacia adelante o hacia atrás, venga como número, como texto o como BigInt", () => {
    expect([0, 1, 2, 3, 5, -1].map(quartersToDegrees)).toEqual([0, 90, 180, 270, 450, -90]);
    expect(quartersToDegrees("3")).toBe(270);
    expect(quartersToDegrees(BigInt(2))).toBe(180);
  });

  it("lo que no se entiende vale sin girar, y nunca lanza", () => {
    const stubborn = { valueOf: () => { throw new Error("no"); } };
    for (const odd of [undefined, Number.NaN, Infinity, -Infinity, "hola", {}, Symbol("giro"), Object.create(null), stubborn, 1e308]) expect(quartersToDegrees(odd)).toBe(0);
  });
});
