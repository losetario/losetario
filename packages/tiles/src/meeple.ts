// De qué tamaño y dónde se dibuja un meeple sobre una loseta de 100×100.
//
// Antes cada sitio que dibuja fichas tenía su propia copia de esta cuenta, y
// no eran iguales. Ahora es una sola: la usan todos ellos y la usa
// tools/survey.ts para elegir dónde va cada meeple, así el punto que se
// midió es el punto que se dibuja.
//
//   de pie (caballero, ladrón, monje)        acostado (granjero)
//        ┌─────┐  ancho = alto · 76/96           ┌────────┐
//        │  ●  │                                 │ ●▬▬▬▬  │  cuadrado de lado
//        │ ▟█▙ │  alto = tamaño                  │  ▬▬▬▬▬ │  tamaño · 0,85
//        │ ▛ ▜ │                                 └────────┘
//        └─────┘
//
// El tamaño va de 26 a 34 y sale de la holgura del punto de apoyo (`r`).
//
// Los nombres de verdad hablan de "figuras" (figureBox, figureSize,
// figureSpan, FIGURE_SIZE, FigurePose): la librería no sabe qué ficha pones
// encima. Los viejos (meepleBox, meepleSize, meepleSpan, MEEPLE_SIZE,
// MeeplePose) siguen vivos todo 1.x como alias: son el mismo valor, no una
// copia. Al final del archivo.
//
// La proporción de la caja (76:96 de pie, cuadrada acostada) queda congelada
// en 1.x: quien ya dibujó su ficha con esa caja no tiene que rehacerla.
import type { Anchor } from "./spots";

export type FigurePose = "standing" | "lying";

/** El tamaño más chico y el más grande con que se dibuja una figura. */
export const FIGURE_SIZE = { min: 26, max: 34 } as const;

/** De pie, la holgura es el tamaño ÷ 2,3; acostado, el tamaño × 0,425. */
const STANDING = 2.3;
const LYING = 0.425;

/** El granjero va acostado; los demás, de pie. */
export const poseOf = (label: string): FigurePose => (label[0] === "F" ? "lying" : "standing");

/** El tamaño de la figura (su alto si va de pie) para una holgura `r`. */
export function figureSize(r: number, pose: FigurePose): number {
  const raw = pose === "lying" ? r / LYING : r * STANDING;
  return Math.max(FIGURE_SIZE.min, Math.min(FIGURE_SIZE.max, Math.round(raw)));
}

/** La holgura que da justo ese tamaño: lo que survey.ts guarda como `r`. */
export const holdFor = (size: number, pose: FigurePose): number => Math.round((pose === "lying" ? size * LYING : size / STANDING) * 100) / 100;

/** Lo que mide la caja de una figura de ese tamaño: [ancho, alto]. */
export const figureSpan = (size: number, pose: FigurePose): readonly [width: number, height: number] => (pose === "lying" ? [size * 0.85, size * 0.85] : [(size * 76) / 96, size]);

/**
 * La caja donde se dibuja el meeple apoyado en `anchor`: centrada en el punto
 * y nunca a menos de 3 unidades del borde de la loseta.
 *
 * `scale` agranda el meeple (un tablero de análisis puede dibujarlos 1,25
 * veces más grandes, y 1,6 el de la jugada que comenta): la caja crece desde
 * su centro y se vuelve a acotar.
 */
export function figureBox(anchor: Anchor, pose: FigurePose, scale = 1): { x: number; y: number; width: number; height: number } {
  const [width, height] = figureSpan(figureSize(anchor.r, pose) * scale, pose);
  const clamp = (start: number, span: number) => Math.min(Math.max(start, 3), 97 - span);
  return { x: clamp(anchor.cx - width / 2, width), y: clamp(anchor.cy - height / 2, height), width, height };
}

// Los nombres viejos, vivos todo 1.x. Cada uno es el mismo valor que su
// nombre nuevo (meepleBox === figureBox), así que da lo mismo cuál uses;
// el editor los tacha para que te pases al nuevo sin apuro.

/** @deprecated Usa `FigurePose`: es el mismo tipo. Sigue vivo todo 1.x. */
export type MeeplePose = FigurePose;
/** @deprecated Usa `FIGURE_SIZE`: es el mismo objeto. Sigue vivo todo 1.x. */
export const MEEPLE_SIZE = FIGURE_SIZE;
/** @deprecated Usa `figureSize`: es la misma función. Sigue vivo todo 1.x. */
export const meepleSize = figureSize;
/** @deprecated Usa `figureSpan`: es la misma función. Sigue vivo todo 1.x. */
export const meepleSpan = figureSpan;
/** @deprecated Usa `figureBox`: es la misma función. Sigue vivo todo 1.x. */
export const meepleBox = figureBox;
