// El contraste de cada par de colores del sitio, de día y de noche.
// La lista de pares y la forma de medir viven en scripts/contrast.mjs.
import { describe, expect, it } from "vitest";
import { measureAll, PAIRS, ratio, TEXT, UI } from "../scripts/contrast.mjs";

type Row = { theme: string; what: string; fg: string; bg: string; min: number; ratio: number };

describe("contraste", () => {
  it("la fórmula da los valores conocidos", () => {
    expect(ratio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(ratio("#8f3d20", "#f7efdf")).toBeCloseTo(6.43, 2);
    expect(ratio("hsl(0, 0%, 100%)", "#ffffff")).toBeCloseTo(1, 5);
  });

  it("mide todos los pares en los dos temas, más el código", async () => {
    const rows: Row[] = await measureAll();
    expect(rows.filter((r) => r.theme === "day" && !r.what.startsWith("código")).length).toBe(PAIRS.length);
    expect(rows.some((r) => r.what.startsWith("código: sintaxis"))).toBe(true);
    expect(rows.every((r) => Number.isFinite(r.ratio))).toBe(true);
  });

  it("el texto pasa 4,5:1 y los controles y el foco 3:1", async () => {
    const rows: Row[] = await measureAll();
    expect(TEXT).toBe(4.5);
    expect(UI).toBe(3);
    const bad = rows.filter((r) => r.ratio < r.min).map((r) => `${r.theme} ${r.what}: ${r.ratio.toFixed(2)}:1 (${r.fg} sobre ${r.bg})`);
    expect(bad).toEqual([]);
  });
});
