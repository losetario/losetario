import { describe, expect, it } from "vitest";
import { boxSum, distances, far, fillOval, fillPath, fillPolygon, N, polygonsOf, RES, rowSums, strokeLine, touches } from "./raster";

const count = (grid: Uint8Array) => grid.reduce((sum, value) => sum + (value ? 1 : 0), 0);
const blank = () => new Uint8Array(N * N);

describe("raster: la grilla con que se mide el dibujo", () => {
  it("lee los trazos que escriben shapes.ts y tiles.ts: absolutos, relativos, curvas y arcos", () => {
    expect(polygonsOf("M10 10H30V20H10Z")).toEqual([[[10, 10], [30, 10], [30, 20], [10, 20]]]);
    expect(polygonsOf("M10 10h20v10h-20z")).toEqual([[[10, 10], [30, 10], [30, 20], [10, 20]]]);
    // Tras un M, los pares que siguen son líneas; y los números pegados con signo se separan solos
    expect(polygonsOf("M0 0 10 0 10-5")).toEqual([[[0, 0], [10, 0], [10, -5]]]);
    expect(polygonsOf("M3 4l1-2")).toEqual([[[3, 4], [4, 2]]]);
    // Dos figuras: cada M empieza una
    expect(polygonsOf("M0 0h1v1zM5 5h1v1z")).toHaveLength(2);
    // Una curva termina en su último punto, y un arco se toma como una recta hasta su final
    const curve = polygonsOf("M0 0Q50 100 100 0")[0];
    expect(curve[curve.length - 1]).toEqual([100, 0]);
    expect(curve[curve.length / 2 | 0][1]).toBeCloseTo(50, 0);
    expect(polygonsOf("M0 0C0 50 100 50 100 0")[0]).toHaveLength(17);
    expect(polygonsOf("M2 9v-4a3 3 0 0 1 6 0v4z")[0]).toEqual([[2, 9], [2, 5], [8, 5], [8, 9]]);
    expect(polygonsOf("")).toEqual([]);
  });

  it("no se salta lo que no sabe medir: una orden desconocida o un número suelto es un error", () => {
    expect(() => polygonsOf("M0 0S10 10 20 0")).toThrow(/no sabe medir la orden "S"/);
    expect(() => polygonsOf("M0 0T20 0")).toThrow(/no sabe medir/);
    expect(() => polygonsOf("5 5L1 1")).toThrow(/números sueltos/);
    expect(() => polygonsOf("M0 0h5v5z 3 3")).toThrow(/números sueltos/);
  });

  it("lee los números igual que paths.ts, y si a una orden le falta uno falla en vez de pintar con un NaN", () => {
    //   Los dos lectores del paquete salen del mismo molde (pathReader): lo
    //   que uno acepta lo acepta el otro, y lo que a uno le falta, también.
    expect(polygonsOf("M+10 .5L1e2 5e-1")).toEqual([[[10, 0.5], [100, 0.5]]]);
    expect(polygonsOf("M1.5.5l-2-3")).toEqual([[[1.5, 0.5], [-0.5, -2.5]]]);
    expect(polygonsOf("M0,0 L 1E1 , 5.")).toEqual([[[0, 0], [10, 5]]]);
    for (const d of ["M0 0L5 5 6Z", "M0 0L5", "M0 0Q1 1 2 2 3 3", "M0 0C1 2 3 4 5Z", "M0 0h", "M0 0v", "M0", "m", "M2 9a3 3 0 0 1 6z", "M2 9a3 3 0 0 1 6"])
      expect(() => polygonsOf(d), d).toThrow(/raster\.ts esperaba un número/);
    expect(() => polygonsOf("M0 0L5 5 6Z")).toThrow('encontró la orden "Z" en este trazo: M0 0L5 5 6Z');
    // Un arco trae cinco números que aquí no se usan (radios, giro y dos banderas). Igual se leen uno por
    // uno: si en su lugar viene una orden, no se la traga
    //        a 3 3 0 0 h 6 0
    //                  ▲ falta la segunda bandera: esa "h" no es un número del arco
    expect(() => polygonsOf("M2 9a3 3 0 0h6 0")).toThrow('encontró la orden "h" en este trazo');
    // Un número que no cabe y un pedazo que no es ni orden ni número
    expect(() => polygonsOf("M0 0L1e400 0")).toThrow(/que no cabe en un número/);
    for (const d of ["M0 0L1e 5", "M0 0L+ 5", "M0 0L5 5#", "M0 0L. 5"]) expect(() => polygonsOf(d), d).toThrow(/raster\.ts no sabe medir/);
  });

  it("pinta las celdas cuyo centro cae dentro: un rectángulo de 20×10 son 800 celdas de media unidad", () => {
    const grid = blank();
    fillPolygon(grid, [[10, 10], [30, 10], [30, 20], [10, 20]], 7);
    expect(count(grid)).toBe(20 * 10 * RES * RES);
    expect(grid[10 * RES * N + 10 * RES]).toBe(7);
    expect(grid[10 * RES * N + 10 * RES - 1]).toBe(0);
    const disc = blank();
    fillOval(disc, 50, 50, 10, 10, 1);
    expect(count(disc) / RES / RES).toBeCloseTo(Math.PI * 100, -1);
    const line = blank();
    strokeLine(line, [[10, 50], [90, 50]], 5, 1);
    expect(count(line) / RES / RES).toBeCloseTo(80 * 10 + Math.PI * 25, -1);
    // fillPath le suma la tinta del contorno
    const inked = blank();
    fillPath(inked, "M10 10h20v10h-20z", 1, 1);
    expect(count(inked)).toBeGreaterThan(20 * 10 * RES * RES);
    // Fuera de la loseta no pinta ni falla
    fillOval(blank(), -50, -50, 10, 10, 1);
    fillPolygon(blank(), [[-10, -10], [300, -10], [300, 300]], 1);
  });

  it("mide la distancia exacta a la celda marcada más cercana", () => {
    const grid = blank();
    grid[100 * N + 100] = 1;
    grid[20 * N + 180] = 1;
    const d = distances(grid);
    expect(d[100 * N + 100]).toBe(0);
    expect(d[100 * N + 106]).toBe(6 / RES);
    expect(d[104 * N + 103]).toBeCloseTo(5 / RES, 10);
    expect(d[20 * N + 170]).toBe(10 / RES);
    // Contra la cuenta directa, en una muestra de celdas
    for (let i = 7; i < N * N; i += 997) {
      const [x, y] = [i % N, Math.floor(i / N)];
      expect(d[i]).toBeCloseTo(Math.min(far(x - 100, y - 100), far(x - 180, y - 20)) / RES, 10);
    }
    expect(far(3, 4)).toBe(5);
  });

  it("suma lo que hay bajo una caja con las sumas por fila", () => {
    const grid = blank();
    fillPolygon(grid, [[10, 10], [30, 10], [30, 20], [10, 20]], 1);
    const sums = rowSums(grid);
    expect(boxSum(sums, 0, 0, 100, 100)).toBe(800);
    expect(boxSum(sums, 10, 10, 30, 20)).toBe(800);
    expect(boxSum(sums, 20, 15, 40, 40)).toBe(10 * 5 * RES * RES);
    expect(boxSum(sums, 31, 0, 100, 100)).toBe(0);
    // Una caja que se sale de la loseta se recorta
    expect(boxSum(sums, -20, -20, 200, 200)).toBe(800);
  });

  //        ┆ 9,5 ┆ 10  ┆ 10,5┆
  //        ┆     ┆▓▓▓▓▓┆     ┆      ▓ la única celda marcada: de 10 a 10,5 a lo ancho y a lo alto
  it("touches: mira toda celda que la caja alcance, aunque la tape a medias", () => {
    const grid = blank();
    grid[20 * N + 20] = 1;
    const sums = rowSums(grid);
    // Encima de la celda: la toca, claro
    expect(touches(sums, 10, 10, 10.5, 10.5)).toBe(true);
    // Le pisa una décima por la izquierda: boxSum no la cuenta (redondea a la raya más cercana), touches sí
    expect(boxSum(sums, 5, 5, 10.1, 12)).toBe(0);
    expect(touches(sums, 5, 5, 10.1, 12)).toBe(true);
    // Lo mismo por los otros tres lados
    expect(touches(sums, 10.4, 5, 15, 12)).toBe(true);
    expect(touches(sums, 5, 5, 12, 10.1)).toBe(true);
    expect(touches(sums, 5, 10.4, 12, 15)).toBe(true);
    // Basta pasarse de la raya por una milésima para tocarla
    expect(touches(sums, 5, 5, 10.001, 12)).toBe(true);
    expect(touches(sums, 10.499, 5, 15, 12)).toBe(true);
    expect(touches(sums, 5, 5, 12, 10.001)).toBe(true);
    expect(touches(sums, 5, 10.499, 12, 15)).toBe(true);
    // Justo en la raya, por cada lado: no la toca
    expect(touches(sums, 5, 5, 10, 12)).toBe(false);
    expect(touches(sums, 10.5, 5, 15, 12)).toBe(false);
    expect(touches(sums, 5, 5, 12, 10)).toBe(false);
    expect(touches(sums, 5, 10.5, 12, 15)).toBe(false);
    // La raya justa con el error de la coma flotante (8,2 − 1,2 da 6,999999999999999): tampoco
    const under = blank();
    under[20 * N + 13] = 1; // de 6,5 a 7 a lo ancho
    expect(8.2 - 1.2).toBeLessThan(7);
    expect(touches(rowSums(under), 8.2 - 1.2, 5, 20, 12)).toBe(false);
    expect(touches(rowSums(under), 6.99, 5, 20, 12)).toBe(true);
    // Y por el otro lado (2,2 − 1,2 da 1,0000000000000002)
    const over = blank();
    over[20 * N + 2] = 1; // de 1 a 1,5 a lo ancho
    expect(2.2 - 1.2).toBeGreaterThan(1);
    expect(touches(rowSums(over), 0, 5, 2.2 - 1.2, 12)).toBe(false);
    expect(touches(rowSums(over), 0, 5, 1.01, 12)).toBe(true);
    // Una caja que se sale de la loseta se recorta, y una loseta vacía no tiene nada que tocar
    expect(touches(sums, -20, -20, 200, 200)).toBe(true);
    expect(touches(rowSums(blank()), -20, -20, 200, 200)).toBe(false);
  });
});
