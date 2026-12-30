// Números del sitio que salen de la librería, no de un texto escrito a mano.
import { anchorOf, BASE_TILES, layoutOf, TURNS } from "losetario";

/** Cuántas anclas hay en las 24 losetas, contando cada giro por separado. */
export function anchorCount(): number {
  let n = 0;
  for (const t of BASE_TILES)
    for (const turn of TURNS)
      for (const label of new Set(layoutOf(t.id, turn).flat())) if (anchorOf(t.id, turn, label)) n += 1;
  return n;
}

/** Cuántas losetas trae el juego base, sumando las copias de cada una. */
export const tileTotal = (): number => BASE_TILES.reduce((sum, t) => sum + t.count, 0);

/**
 * El peso de importar TileSvg, medido con scripts/peso.mjs (Vite, minificado,
 * gzip 9, React afuera) contra losetario 1.0.0-rc.0 el 2026-12-30.
 * Si cambia el paquete, vuelve a medir: `pnpm --filter losetario-docs peso`.
 */
export const TILESVG_GZIP_KB = 23;
