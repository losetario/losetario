import { describe, expect, it } from "vitest";
import { draw, shortNumber } from "./shapes";

// La versión de siempre, con String y expresiones regulares: la nueva tiene
// que dar exactamente lo mismo, número por número.
const before = (value: number) => String(Math.round(value * 10) / 10).replace(/^(-?)0\./, "$1.");
function drawBefore(parts: readonly (string | number)[]): string {
  let path = "";
  for (const part of parts) {
    if (typeof part === "string") path += part;
    else {
      const text = before(part);
      path += /[\d.]$/.test(path) && !text.startsWith("-") ? ` ${text}` : text;
    }
  }
  return path;
}

/** Un azar con semilla: la prueba da lo mismo cada vez. */
function seeded(seed: number) {
  return () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
}

describe("shortNumber: un decimal y sin el cero de adelante", () => {
  it.each([
    [0, "0"],
    [-0, "0"],
    [12, "12"],
    [-12, "-12"],
    [3.14, "3.1"],
    [0.25, ".3"],
    [-0.25, "-.2"],
    [0.05, ".1"],
    [-0.05, "0"],
    [-0.04, "0"],
    [0.04, "0"],
    [-0.06, "-.1"],
    [9.95, "10"],
    [-9.95, "-9.9"],
    [99.99, "100"],
    [1.5, "1.5"],
    [-100.7, "-100.7"],
    [1e-9, "0"],
    [1e21, "1e+21"],
    [-1e21, "-1e+21"],
    [NaN, "NaN"],
    [Infinity, "Infinity"],
    [-Infinity, "-Infinity"],
  ])("%s → %s", (value: number, wanted: string) => {
    expect(shortNumber(value)).toBe(wanted);
    expect(shortNumber(value)).toBe(before(value));
  });

  it("da lo mismo que la versión de siempre en un millón de valores", () => {
    const random = seeded(7);
    const values: number[] = [];
    for (let k = -50_000; k <= 50_000; k++) values.push(k / 100, k / 20 + 0.05, k / 20 - 0.05, k);
    for (let i = 0; i < 400_000; i++) values.push((random() - 0.5) * 300);
    for (let i = 0; i < 150_000; i++) values.push((random() - 0.5) * 0.4);
    for (let i = 0; i < 50_000; i++) values.push((random() - 0.5) * 10 ** (random() * 30 - 8));
    expect(values.length).toBeGreaterThanOrEqual(1_000_000);
    const wrong = values.filter((value) => shortNumber(value) !== before(value));
    expect(wrong.slice(0, 5)).toEqual([]);
  });
});

describe("draw: junta comandos y números", () => {
  it.each([
    [["M", 3, 4, "l", 1, -2], "M3 4l1-2"],
    [["M", 0.5, 0.25], "M.5 .3"],
    [["h", -0.04, "v", 0.04], "h0v0"],
    [[1, 2, 3], "1 2 3"],
    [[], ""],
    [["a", 2.9, 2.9, 0, 0, 1, 5.8, 0], "a2.9 2.9 0 0 1 5.8 0"],
    [["M", NaN, 1], "MNaN1"],
  ] as const)("%j → %s", (parts: readonly (string | number)[], wanted: string) => {
    expect(draw(parts)).toBe(wanted);
    expect(draw(parts)).toBe(drawBefore(parts));
  });

  it("da lo mismo que la versión de siempre en trazos al azar", () => {
    const random = seeded(11);
    for (let i = 0; i < 50_000; i++) {
      const parts: (string | number)[] = [];
      const length = 1 + Math.floor(random() * 10);
      for (let j = 0; j < length; j++) parts.push(random() < 0.3 ? "MlhvqZ"[Math.floor(random() * 6)] : (random() - 0.5) * (random() < 0.2 ? 0.3 : 200));
      expect(draw(parts)).toBe(drawBefore(parts));
    }
  });
});
