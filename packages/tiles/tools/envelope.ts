// La envolvente de la ficha: hasta dónde puede llegar una figura dentro de su
// caja, dicha como un polígono propio y no como la silueta de un sprite.
//
// Solo la lee survey.ts, que mide al diseñar: nada de esto llega a quien
// dibuja. Los vértices se exportan para que el sitio pueda publicarlos como
// plantilla ("dibuja tu ficha dentro de este polígono").
//
//      de pie, caja de 38×48           acostada, caja de 40×40
//   ┌───────────────────┐    ┌────────────────────┐
//   │                   │    │                    │
//   │                   │    │  ░░░░░░░░░░        │
//   │        ░░░░░      │    │  ▓▓▓▓▓▓▓▓▓░░       │
//   │       ░░▓▓▓░      │    │  ▓▓▓▓▓▓▓▓▓▓░░      │
//   │     ░░▓▓▓▓▓▓░     │    │  ▓▓▓▓▓▓▓▓▓▓▓░░     │
//   │   ░░▓▓▓▓▓▓▓▓░     │    │  ▓▓▓▓▓▓▓▓▓▓▓▓░░    │
//   │  ░░▓▓▓▓▓▓▓▓▓▓░    │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓░░   │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓░    │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░  │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓░   │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░  │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓░░  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░ │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓░  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░ │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░ │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░  │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░   │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓▓░░   │
//   │  ░▓▓▓▓▓▓▓▓▓▓▓▓▓░  │    │  ▓▓▓▓▓▓▓▓▓▓▓▓░░    │
//   │  ░░▓▓▓▓▓▓▓▓▓▓▓▓░  │    │  ▓▓▓▓▓▓▓▓▓▓▓░░     │
//   │   ░░▓▓▓▓▓▓▓▓▓▓▓░  │    │  ░▓▓▓▓▓▓▓▓▓░       │
//   │     ░░▓▓▓▓▓▓▓▓▓░  │    │  ░░░░░░░░░░        │
//   │       ░░▓▓▓▓▓▓▓░  │    └────────────────────┘
//   │        ░░░▓▓▓▓░░  │
//   │          ░░▓░░    │    ▓ FIGURE (la figura típica)
//   │            ░░     │    ░ solo REACH (el alcance)
//   │                   │    esquema a mano: la forma exacta son los vértices
//   └───────────────────┘
//
// De pie, el heptágono es casi un hexágono inclinado, con un chaflán corto
// arriba. Acostado, es un rectángulo con una punta de flecha a la derecha y
// la esquina de abajo a la izquierda cortada.
//
// La verdad sobre su origen. La forma es un heptágono propio por pose, con
// vértices en medias celdas de la caja. Pero esos vértices se buscaron,
// directo sobre la grilla de medias celdas (no hubo un redondeo aparte), como
// un polígono convexo de poca área que contiene los sprites de fichas de la
// plataforma donde nació el paquete (la segunda versión de esos sprites), sin
// la sombra y sin dos motas sueltas de menos de 0,3 celdas² que traen los
// sprites celeste y fucsia en la orilla de arriba. La búsqueda es
// heurística: no prueba que sea el mínimo.
//
// De pie quedó el de menor área que dio la búsqueda (842,6 celdas²).
// Acostado no: la búsqueda dio uno de 935,6 celdas², y se eligió este, de
// 938,6, que salió de una primera pasada y corta la esquina de abajo a la
// izquierda. Ganó por dos razones que no son el área: es el que menos anclas
// mueve respecto de la tabla horneada anterior, la de 0.3.1 (58 de 332,
// contra 62), y se comprobó con 0 roces también con un rasterizado más
// generoso del alcance (el de 935,6 no se probó con ese).
//
// O sea: está dimensionada para que quepan esos sprites, y queda tangente a
// ellos en un borde (con un margen de centésimas de celda). No es
// independiente de los sprites; lo que cambia es que ahora la vara es una
// forma geométrica que se puede escribir, publicar y revisar, y no la huella
// píxel a píxel de un dibujo. Que los sprites de la plataforma sigan cabiendo
// lo cuida una prueba de esa plataforma, no de este repositorio.
//
// La caja es la de siempre (meeple.ts): 76:96 de pie, proporción que también
// salió de un sprite de la plataforma, y cuadrada acostada. Aquí
// se mira en celdas cuadradas: 38×48 de pie y 40×40 acostada.
//
// Dos máscaras salen de cada polígono, con la misma forma de antes (filas de
// texto, "#" es figura), así survey.ts las lee igual:
//
//   REACH   el alcance: toda celda a la que el polígono le cubre algo de
//           área. Una celda que el borde solo roza por la línea de la grilla
//           no cuenta. Con ella se pregunta "¿toca algo construido?".
//   FIGURE  la figura típica: las celdas cuyo centro queda dentro del polígono
//           encogido 1 celda hacia adentro (a 1 celda o más de cada lado).
//           Con ella se calcula el costo de un sitio y lo que informa coverOf.
//
//           ┌──────┐
//           │ ▓▓▓▓ │   ▓ FIGURE: el centro de la celda está a 1 o más
//           │ ▓▓▓▓ │     del borde
//           │ ░░░░ │   ░ solo REACH: la celda toca el polígono
//           └──────┘
//
// Las dos salen por código desde los vértices: no hay tabla a mano que se
// pueda quedar vieja.
import type { MeeplePose } from "../src/meeple";

/** Un vértice, en celdas de la caja: x hacia la derecha, y hacia abajo. */
export type EnvelopeVertex = readonly [x: number, y: number];

/** Cuántas celdas mide la caja de cada pose: [ancho, alto]. */
export const ENVELOPE_GRID: Record<MeeplePose, readonly [width: number, height: number]> = {
  standing: [38, 48],
  lying: [40, 40],
};

/**
 * Los vértices de cada pose, en medias celdas, en el sentido del reloj (tal
 * como se ve en pantalla, con y hacia abajo), empezando por el de arriba.
 */
export const ENVELOPE: Record<MeeplePose, readonly EnvelopeVertex[]> = {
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

/** Cuánto se encoge el polígono, en celdas, para la figura típica. */
export const FIGURE_INSET = 1;

const EPS = 1e-9;
const POSES: readonly MeeplePose[] = ["standing", "lying"];

/**
 * El área del polígono que cae dentro de la celda (x, y). Recorta el polígono
 * con los cuatro lados de la celda, uno por uno (Sutherland–Hodgman), y mide
 * lo que queda con la fórmula del cordón de zapato.
 */
export function cellArea(polygon: readonly EnvelopeVertex[], x: number, y: number): number {
  type P = readonly [number, number];
  const clip = (points: readonly P[], keep: (p: P) => number): P[] => {
    const out: P[] = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      const da = keep(a);
      const db = keep(b);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    });
    return out;
  };
  let points: readonly P[] = polygon;
  for (const keep of [(p: P) => p[0] - x, (p: P) => x + 1 - p[0], (p: P) => p[1] - y, (p: P) => y + 1 - p[1]]) {
    if (points.length === 0) return 0;
    points = clip(points, keep);
  }
  let twice = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    twice += a[0] * b[1] - b[0] * a[1];
  });
  return Math.abs(twice) / 2;
}

/**
 * Cuánto adentro del polígono queda el punto: la menor distancia a la recta
 * de cada lado, con signo (negativa si está fuera). En un polígono convexo,
 * para un punto de adentro es la distancia al borde.
 */
export function depthOf(polygon: readonly EnvelopeVertex[], px: number, py: number): number {
  // El signo del área dice hacia qué lado gira el polígono, y con él hacia
  // dónde queda "adentro" de cada lado.
  let twice = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    twice += a[0] * b[1] - b[0] * a[1];
  });
  const turn = Math.sign(twice);
  let depth = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    depth = Math.min(depth, (turn * (dx * (py - a[1]) - dy * (px - a[0]))) / Math.hypot(dx, dy));
  });
  return depth;
}

/** Una máscara de la caja: una fila de texto por fila de celdas, "#" donde `has` dice que sí. */
function maskOf(pose: MeeplePose, has: (x: number, y: number) => boolean): readonly string[] {
  const [width, height] = ENVELOPE_GRID[pose];
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => (has(x, y) ? "#" : ".")).join(""));
}

const each = (make: (pose: MeeplePose) => readonly string[]) => Object.fromEntries(POSES.map((pose) => [pose, make(pose)])) as Record<MeeplePose, readonly string[]>;

/** El alcance: toda celda a la que el polígono le cubre algo de área. */
export const REACH: Record<MeeplePose, readonly string[]> = each((pose) => maskOf(pose, (x, y) => cellArea(ENVELOPE[pose], x, y) > EPS));

/** La figura típica: celdas cuyo centro está a FIGURE_INSET o más del borde, por dentro. */
export const FIGURE: Record<MeeplePose, readonly string[]> = each((pose) => maskOf(pose, (x, y) => depthOf(ENVELOPE[pose], x + 0.5, y + 0.5) >= FIGURE_INSET - EPS));
