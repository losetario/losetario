import { describe, expect, it } from "vitest";
import { cellArea, depthOf, ENVELOPE, ENVELOPE_GRID, FIGURE, FIGURE_INSET, REACH, type EnvelopeVertex } from "./envelope";
import { meepleSpan, type MeeplePose } from "../src/meeple";

const POSES: readonly MeeplePose[] = ["standing", "lying"];
const cells = (rows: readonly string[]) => rows.join("").split("#").length - 1;

/** El área del polígono, con la fórmula del cordón de zapato (con signo). */
const signedArea = (polygon: readonly EnvelopeVertex[]) =>
  polygon.reduce((sum, a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2;

describe("envelope: la forma de la ficha", () => {
  it("cada polígono cabe en su caja, y cada máscara tiene la forma de esa caja: 38×48 de pie y 40×40 acostada", () => {
    for (const pose of POSES) {
      const [width, height] = ENVELOPE_GRID[pose];
      // La caja en celdas guarda la proporción de meeple.ts (76:96 de pie, cuadrada acostada)
      const [spanW, spanH] = meepleSpan(48, pose);
      expect(height / width, pose).toBeCloseTo(spanH / spanW, 1);
      for (const [x, y] of ENVELOPE[pose]) {
        expect(x, pose).toBeGreaterThanOrEqual(0);
        expect(x, pose).toBeLessThanOrEqual(width);
        expect(y, pose).toBeGreaterThanOrEqual(0);
        expect(y, pose).toBeLessThanOrEqual(height);
      }
      for (const mask of [FIGURE, REACH]) {
        expect(mask[pose].length, pose).toBe(height);
        for (const row of mask[pose]) expect(row, pose).toMatch(new RegExp(`^[.#]{${width}}$`));
      }
    }
  });

  it("es convexo: cada vértice dobla hacia el mismo lado, el del reloj en pantalla", () => {
    for (const pose of POSES) {
      const polygon = ENVELOPE[pose];
      expect(polygon.length, pose).toBe(7);
      polygon.forEach((a, i) => {
        const b = polygon[(i + 1) % polygon.length];
        const c = polygon[(i + 2) % polygon.length];
        const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        // Con y hacia abajo, positivo es doblar en el sentido del reloj
        expect(cross, `${pose}, vértice ${(i + 1) % polygon.length}`).toBeGreaterThan(0);
      });
      expect(signedArea(polygon), pose).toBeGreaterThan(0);
    }
  });

  it("sus vértices están en medias celdas", () => {
    for (const pose of POSES) for (const [x, y] of ENVELOPE[pose]) expect([x * 2, y * 2].every(Number.isInteger), `${pose} (${x}, ${y})`).toBe(true);
  });

  it("el alcance contiene a la figura, celda por celda", () => {
    for (const pose of POSES) {
      FIGURE[pose].forEach((row, y) => [...row].forEach((cell, x) => cell === "#" && expect(REACH[pose][y][x], `${pose} (${x}, ${y})`).toBe("#")));
      expect(cells(REACH[pose]), pose).toBeGreaterThan(cells(FIGURE[pose]));
    }
  });

  it("sale igual en cada corrida: las máscaras son las que dan los vértices, y nada más", async () => {
    // La huella de cada máscara, celda por celda. Si cambia sin que cambie un
    // vértice, cambió la regla de rasterizado, y eso mueve anclas.
    const hash = async (rows: readonly string[]) => {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rows.join("\n")));
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16);
    };
    expect(await hash(REACH.standing)).toBe("1927be037ce76090");
    expect(await hash(FIGURE.standing)).toBe("aab09e7669a8cd4d");
    expect(await hash(REACH.lying)).toBe("91b7a3ea3f989c8e");
    expect(await hash(FIGURE.lying)).toBe("4c46d9e3eb5279a1");

    for (const pose of POSES) {
      const [width, height] = ENVELOPE_GRID[pose];
      const polygon = ENVELOPE[pose];
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const inReach = REACH[pose][y][x] === "#";
          expect(inReach, `REACH ${pose} (${x}, ${y})`).toBe(cellArea(polygon, x, y) > 1e-9);
          expect(FIGURE[pose][y][x] === "#", `FIGURE ${pose} (${x}, ${y})`).toBe(depthOf(polygon, x + 0.5, y + 0.5) >= FIGURE_INSET - 1e-9);
          // Otra regla, escrita aparte: 8×8 muestras por celda. Toda celda con
          // una muestra dentro del polígono tiene que estar en el alcance
          let sampled = false;
          for (let i = 0; i < 8 && !sampled; i++) for (let j = 0; j < 8 && !sampled; j++) sampled = depthOf(polygon, x + (i + 0.5) / 8, y + (j + 0.5) / 8) > 0;
          if (sampled) expect(inReach, `muestra dentro ${pose} (${x}, ${y})`).toBe(true);
        }
      // Lo que cae en cada celda suma el área del polígono entero: el recorte no pierde nada
      let total = 0;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) total += cellArea(polygon, x, y);
      expect(total, pose).toBeCloseTo(signedArea(polygon), 6);
    }
  });

  it("el área de cada polígono y el llenado de cada máscara son los medidos (2026-12-29)", () => {
    // Si cambias un vértice, cambian estos números: es a propósito. Después
    // hay que volver a hornear (pnpm bake) y mirar qué anclas se movieron.
    //
    //                 área (celdas²)   REACH (celdas, llenado)   FIGURE (celdas, llenado)
    //   de pie (1824)      842,625         912 · 0,500               735 · 0,403
    //   acostada (1600)    938,625         981 · 0,613               831 · 0,519
    expect(signedArea(ENVELOPE.standing)).toBeCloseTo(842.625, 6);
    expect(signedArea(ENVELOPE.lying)).toBeCloseTo(938.625, 6);
    expect(cells(REACH.standing)).toBe(912);
    expect(cells(FIGURE.standing)).toBe(735);
    expect(cells(REACH.lying)).toBe(981);
    expect(cells(FIGURE.lying)).toBe(831);
  });
});
