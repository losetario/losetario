// La envolvente de la ficha, para publicarla como plantilla.
//
// La librería no la exporta: vive en packages/tiles/tools/envelope.ts, que
// solo usa el levantamiento. Aquí va una copia de sus vértices, y
// test/examples.test.tsx falla si deja de ser igual a la de tools/.
//
//   de pie: caja de 38 × 48           acostada: caja de 40 × 40
//   (la proporción 76:96 de figureSpan)
//
// Los vértices van en celdas de la caja, x hacia la derecha e y hacia abajo,
// en el sentido del reloj tal como se ve en pantalla.
import type { FigurePose } from "losetario";

export type Vertex = readonly [x: number, y: number];

export const ENVELOPE_GRID: Record<FigurePose, readonly [width: number, height: number]> = {
  standing: [38, 48],
  lying: [40, 40],
};

export const ENVELOPE: Record<FigurePose, readonly Vertex[]> = {
  standing: [
    [20.5, 4.5],
    [24, 5.5],
    [34, 23],
    [33, 40],
    [25.5, 44.5],
    [5.5, 33],
    [4.5, 13.5],
  ],
  lying: [
    [4, 3],
    [22.5, 3],
    [35, 17],
    [37.5, 22],
    [23, 38.5],
    [5.5, 38.5],
    [4, 35.5],
  ],
};

/** El área del polígono, con la fórmula del cordón de zapato. */
export function areaOf(polygon: readonly Vertex[]): number {
  let twice = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    twice += a[0] * b[1] - b[0] * a[1];
  });
  return Math.abs(twice) / 2;
}

/**
 * Cuánto adentro del polígono convexo queda un punto: la menor distancia a
 * la recta de cada lado. Negativa si el punto queda afuera.
 */
export function depthOf(polygon: readonly Vertex[], x: number, y: number): number {
  let twice = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    twice += a[0] * b[1] - b[0] * a[1];
  });
  const sign = Math.sign(twice);
  let depth = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    depth = Math.min(depth, (sign * (dx * (y - a[1]) - dy * (x - a[0]))) / Math.hypot(dx, dy));
  });
  return depth;
}

/** La plantilla de una pose como archivo SVG suelto: con xmlns y sin variables CSS. */
export function templateSvg(pose: FigurePose): string {
  const [width, height] = ENVELOPE_GRID[pose];
  const points = ENVELOPE[pose].map(([x, y]) => `${x},${y}`).join(" ");
  const name = pose === "standing" ? "de pie" : "acostada";
  const grid: string[] = [];
  for (let x = 2; x < width; x += 2) grid.push(`M${x} 0V${height}`);
  for (let y = 2; y < height; y += 2) grid.push(`M0 ${y}H${width}`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 10}" height="${height * 10}">`,
    `<title>Envolvente de la ficha ${name}: caja de ${width} × ${height}. Dibuja tu ficha dentro del polígono.</title>`,
    `<rect width="${width}" height="${height}" fill="#f7efdf"/>`,
    `<path d="${grid.join("")}" stroke="#d9c9a5" stroke-width="0.08"/>`,
    `<polygon points="${points}" fill="#e08a5c33" stroke="#8f3d20" stroke-width="0.25" stroke-linejoin="round"/>`,
    `<rect width="${width}" height="${height}" fill="none" stroke="#1e3a5f" stroke-width="0.25"/>`,
    `</svg>`,
  ].join("");
}
