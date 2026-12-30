// Dónde se apoya un meeple en cada elemento de cada loseta, según el dibujo.
//
// La grilla 5×5 del layout sirve para contar puntos, pero no calza con el
// dibujo: un caballero puesto en su celda puede quedar encima de la muralla,
// y un granjero, pegado a un camino. El punto bueno es donde la figura del
// meeple tapa menos (torres, puerta, murallas, casas, árboles), y su holgura
// dice de qué tamaño se dibuja.
//
// Buscar ese punto cuesta, así que no se busca aquí: lo mide tools/survey.ts una
// vez y queda guardado en baked.ts. Aquí solo se lee.
//
// Hay un punto por elemento Y POR GIRO, ya en la loseta girada. No basta con
// girar el punto de la loseta derecha: las torres suben siempre hacia arriba
// y la cara de la muralla cae siempre hacia abajo, así que lo que estorba no
// es lo mismo en cada giro.
//
//        giro 0                   giro 180
//      ▒▒▒ciudad▒▒▒             pasto ♟ ▲   ▲      ← aquí las torres le quitan
//      ╲▒▒▒▒▒▒▒▒▒▒╱             ╱‾‾‾‾‾‾█‾‾‾█‾╲       pasto al campo de arriba
//       ‾█‾‾‾‾‾█‾‾              ▒▒▒ciudad▒▒▒▒▒
//         ♟ pasto
//
// El monje es la excepción: va en la puerta del monasterio, que no gira.
import { SPOTS } from "./baked";
import { isTileId, layoutOf, toTurn, type TileId, type Turn } from "./tiles";

export { drawnAt, elementAt, shapeOf, type Cls } from "./drawn";
export { FIGURE_SIZE, figureBox, figureSize, figureSpan, holdFor, MEEPLE_SIZE, meepleBox, meepleSize, meepleSpan, poseOf, type FigurePose, type MeeplePose } from "./meeple";

/** Un punto de apoyo: el centro del meeple y su holgura (de ella sale el tamaño: meepleSize). */
export type Anchor = { cx: number; cy: number; r: number };

/**
 * El punto de apoyo del elemento `label` (por ejemplo "C2") de la loseta
 * girada, o null si la loseta no tiene ese elemento.
 *
 * El meeple se dibuja centrado en (cx, cy), del tamaño que da `meepleSize(r)`.
 * Con ese tamaño su caja cabe entera en la loseta: nadie tiene que correrla
 * (`meepleBox` la da lista).
 *
 * No falla con datos raros: una loseta que no existe, una etiqueta que no es
 * de esta loseta ("toString" incluida) o un giro fuera de 0–270 dan null o el
 * giro equivalente, nunca un error.
 */
export function anchorOf(id: TileId, turn: Turn, label: string): Anchor | null {
  if (!Object.hasOwn(SPOTS, id)) return null;
  const spots = SPOTS[id][toTurn(turn) / 90];
  if (!spots || !Object.hasOwn(spots, label)) return null;
  const [cx, cy, r] = spots[label];
  return { cx, cy, r };
}

/**
 * La celda del layout (la grilla 5×5 con que el motor cuenta puntos) que cae
 * bajo un punto de la loseta girada.
 *
 * Ojo: es la grilla, no el dibujo. La muralla es curva y la grilla es
 * cuadrada, así que cerca de un borde pueden no coincidir. Para saber qué
 * elemento se ve DIBUJADO en un punto, usa `elementAt`.
 *
 * Un punto fuera de la loseta responde por la celda del borde más cercana. Si
 * una coordenada no es un número (NaN, infinito) o la loseta no existe, no hay
 * celda: devuelve "".
 */
export function labelAt(id: TileId, turn: Turn, cx: number, cy: number): string {
  if (!isTileId(id) || !Number.isFinite(cx) || !Number.isFinite(cy)) return "";
  const g = layoutOf(id, turn);
  return g[Math.min(4, Math.max(0, Math.floor(cy / 20)))][Math.min(4, Math.max(0, Math.floor(cx / 20)))];
}
