import { describe, expect, it } from "vitest";
import { compareScores, contrast, criteriaFor, CRITERIA, hexToRgb, hslToRgb, lightness, luminance, MIN, MIN_COLOR_2, nearEdge, over, parseColor, rgbToHex, rgbToHsl, scoreOf, shadeFor, shiftLightness, SOLVED } from "./color";

describe("color: la cuenta de la paleta, sin dependencias", () => {
  it("pasa de hex a HSL y de vuelta sin perder el color", () => {
    for (const hex of ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff00", "#0000ff", "#93b74d", "#1d4fa3", "#c9572f", "#ff00ff", "#00ffff"]) {
      expect(rgbToHex(hslToRgb(rgbToHsl(hexToRgb(hex))))).toBe(hex);
    }
    expect(rgbToHsl([255, 0, 0])).toEqual([0, 100, 50]);
    expect(rgbToHsl([128, 128, 128])[1]).toBe(0);
    // Un canal fuera de rango se recorta al escribir el hex
    expect(rgbToHex([300, -4, 127.6])).toBe("#ff0080");
    expect(() => hexToRgb("#fff")).toThrow();
  });

  it("mueve solo la claridad, y la deja entre 0 y 100", () => {
    expect(lightness(shiftLightness("#808080", 10))).toBeCloseTo(60.2, 0);
    expect(shiftLightness("#93b74d", 0)).toBe("#93b74d");
    expect(shiftLightness("#93b74d", 200)).toBe("#ffffff");
    expect(shiftLightness("#93b74d", -200)).toBe("#000000");
  });

  it("calcula el contraste WCAG: 21 entre negro y blanco, 1 entre iguales, simétrico", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#93b74d", "#93b74d")).toBe(1);
    expect(contrast("#4a3519", "#f1dfb8")).toBeCloseTo(contrast("#f1dfb8", "#4a3519"), 10);
    expect(luminance("#ffffff")).toBeCloseTo(1, 10);
    expect(luminance([0, 0, 0])).toBe(0);
  });

  it("mezcla un color translúcido sobre uno opaco, como el navegador", () => {
    expect(parseColor("rgba(10, 20, 30, 0.5)")).toEqual({ rgb: [10, 20, 30], alpha: 0.5 });
    expect(over("rgba(0, 0, 0, 0.5)", "#ffffff")).toEqual([127.5, 127.5, 127.5]);
    expect(over("#000000", "#ffffff")).toEqual([0, 0, 0]);
    expect(() => parseColor("red")).toThrow();
  });

  it("la sombra es la tinta con el menor alfa que oscurece el muro 4 puntos; si no alcanza, la tinta entera", () => {
    expect(shadeFor("#4a3519", "#f1dfb8")).toBe("rgba(74, 53, 25, 0.1)");
    expect(shadeFor("#4a3519", "#4b361a")).toBe("rgba(74, 53, 25, 1)");
  });

  it("los umbrales: 1,3 / 1,3 entre rellenos (antes 1,5 / 1,3, ver ajustes-color), 3 para la tinta (antes 4,5, ver color-2)", () => {
    // Un solo umbral entre áreas, de día y de noche: lo decidió quien dirige en
    // ajustes-color (docs/bitacora-0.4.md, sección «ajustes de la comparación: color»). Antes 1,5 de día.
    expect(MIN).toEqual({ pair: { day: 1.3, night: 1.3 }, ink: { day: 3, night: 3 } });
    expect(MIN_COLOR_2).toEqual({ pair: { day: 1.5, night: 1.3 }, ink: { day: 3, night: 3 } });
  });

  it("los criterios llevan los umbrales que se les pasan: los cuatro pares el de áreas, la tinta el suyo", () => {
    for (const [min, criteria] of [[MIN, CRITERIA], [MIN_COLOR_2, criteriaFor(MIN_COLOR_2)]] as const) {
      expect(criteria).toHaveLength(CRITERIA.length);
      for (const c of criteria) expect(c.min, c.id).toEqual(c.id.startsWith("T ") ? min.ink : min.pair);
      expect(criteria.filter((c) => c.id.startsWith("C")).map((c) => c.id)).toEqual(["C1 pasto/ciudad", "C2 ciudad/camino", "C3 ciudad/muro de casa", "C4 pasto/camino"]);
    }
  });

  it("entre dos paletas gana la que mueve menos tonos; después, la que pega menos tonos al borde (se cuentan); después, la de menos puntos", () => {
    // 1.º: menos tonos movidos gana aunque sume más puntos y toque el borde
    expect(compareScores({ moved: 3, nearEdge: 1, points: 90 }, { moved: 5, nearEdge: 0, points: 10 })).toBeLessThan(0);
    // 2.º: a igual número, la que deja menos pegados al blanco o al negro. Se cuentan, no es un sí o no:
    // con 1 contra 2 gana la de 1, aunque las dos tengan alguno y la de 2 sume menos puntos
    expect(compareScores({ moved: 4, nearEdge: 0, points: 90 }, { moved: 4, nearEdge: 1, points: 10 })).toBeLessThan(0);
    expect(compareScores({ moved: 4, nearEdge: 1, points: 90 }, { moved: 4, nearEdge: 2, points: 10 })).toBeLessThan(0);
    // 3.º: a igualdad, la que suma menos
    expect(compareScores({ moved: 4, nearEdge: 0, points: 20 }, { moved: 4, nearEdge: 0, points: 21 })).toBeLessThan(0);
    expect(compareScores({ moved: 4, nearEdge: 0, points: 20 }, { moved: 4, nearEdge: 0, points: 20 })).toBe(0);
  });

  it("cuenta los tonos pegados al blanco o al negro (a menos de 2 puntos de L) y arma el puntaje", () => {
    const flat = Object.fromEntries([...SOLVED, "--tg-city-deep"].map((k) => [k, "#808080"]));
    expect(nearEdge(flat)).toBe(0);
    // #fffefc está en L 99,4 y #040404 en L 1,6: cuentan; #060606 está en L 2,4: no
    expect(nearEdge({ ...flat, "--tg-road": "#fffefc", "--tg-roof": "#060606", "--tg-city-deep": "#040404" })).toBe(2);
    const steps = Object.fromEntries(SOLVED.map((k) => [k, 0])) as Parameters<typeof scoreOf>[0];
    expect(scoreOf({ ...steps, "--tg-city": -27, "--tg-roof": 8 }, flat)).toEqual({ moved: 2, nearEdge: 0, points: 35 });
  });
});
