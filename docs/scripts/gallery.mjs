// Escribe las 24 fichas de la Galería, una por loseta, desde BASE_TILES.
//
//   src/content/docs/gallery/a.mdx … x.mdx
//
// Cada ficha es un .mdx corto: el título, la descripción (describeTile) y
// las piezas de src/components/gallery/, que leen el resto de la librería
// al construir el sitio. Así la ficha nunca se desfasa de la librería.
//
//   node scripts/gallery.mjs           escribe las 24
//   node scripts/gallery.mjs --check   falla si alguna no está al día
//
// Corre solo antes del build («prebuild» en package.json). La prueba
// test/gallery.test.tsx también revisa que estén al día.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { anchorOf, BASE_TILES, layoutOf } from "losetario";
import { describeTile } from "../src/lib/describe.ts";

export const GALLERY_DIR = new URL("../src/content/docs/gallery/", import.meta.url);

/** La primera etiqueta con ancla de la loseta: la que usa el ejemplo de anchorOf. */
function firstAnchor(id) {
  return [...new Set(layoutOf(id, 0).flat())].find((l) => anchorOf(id, 90, l) !== null);
}

/** El .mdx de una ficha. `order` va de 1 a 24, después del índice. */
export function sheetMdx(tile, order) {
  const id = tile.id;
  const slug = id.toLowerCase();
  const description = `${describeTile(tile, 0, "es")}. ${tile.count} en el juego base.`;
  const label = firstAnchor(id);
  return `---
# Generado por scripts/gallery.mjs desde BASE_TILES. No lo edites a mano:
# corre \`pnpm --filter losetario-docs gallery\`.
title: "Loseta ${id}"
description: "${description}"
sidebar:
  order: ${order}
# Las flechas a la loseta anterior y a la siguiente van en el cuerpo
# (SheetNav): sin la paginación de Starlight, que las repetiría.
prev: false
next: false
---

import { Code } from "@astrojs/starlight/components";
import TileSheet from "../../../components/gallery/TileSheet.astro";
import SpotsFigure from "../../../components/gallery/SpotsFigure.astro";
import GridFigure from "../../../components/gallery/GridFigure.astro";
import AnchorTable from "../../../components/gallery/AnchorTable";
import Downloads from "../../../components/gallery/Downloads.astro";
import PlayLink from "../../../components/gallery/PlayLink.astro";
import SheetNav from "../../../components/gallery/SheetNav.astro";
import { jsxFor } from "../../../components/gallery/gallery";

<p class="lamina-logro"><strong>Qué vas a lograr:</strong> conocer la loseta ${id} por dentro: sus giros, sus detalles y dónde va cada ficha.</p>

<TileSheet id="${id}" />

## Dónde va cada ficha

<SpotsFigure id="${id}" />

Cada marca está en un [ancla](../../project/glossary/#ancla), el punto que da \`anchorOf\`. El rombo es una ficha de pie; el óvalo, una acostada en un campo. Los dos caben en la caja de \`figureBox\`.

## La grilla 5×5

<GridFigure id="${id}" />

Con esta grilla se cuentan los puntos: es la que da \`layoutOf\`. No calza del todo con el dibujo, porque las formas del dibujo son curvas y la grilla es cuadrada. Para saber qué se ve en un punto, usa \`elementAt\`.

La tabla de celdas viene de Carcassonne Lab, también bajo GPL-3.0-only. Los créditos están en [Licencia y créditos](../../project/license/).

## Tabla de anclas

<AnchorTable id="${id}" />

Son las anclas sin girar. En otro giro, pídela de nuevo: \`anchorOf("${id}", 90, "${label}")\`. El punto cambia con el giro, porque lo que estorba también cambia.

## Descargar y probar

<Downloads id="${id}" />

Los dos traen los colores escritos y \`xmlns\`: abren solos, sin hoja de estilos.

<PlayLink id="${id}" />

## El JSX de esta loseta

<Code code={jsxFor("${id}")} lang="tsx" title="loseta-${slug}.tsx" />

Lleva sus colores y su nombre. Si pones dos losetas en la misma página, dale a cada una su propio \`uid\`.

<SheetNav id="${id}" />

Sigue con [Poner una ficha](../../start/place-a-figure/) o vuelve a la [Galería](../).
`;
}

/** Las 24 fichas: nombre de archivo y contenido. */
export const sheets = () => BASE_TILES.map((t, i) => ({ file: `${t.id.toLowerCase()}.mdx`, content: sheetMdx(t, i + 1) }));

/** Las fichas que no están al día en disco. */
export function stale() {
  return sheets().filter(({ file, content }) => {
    try {
      return readFileSync(new URL(file, GALLERY_DIR), "utf8") !== content;
    } catch {
      return true;
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    const bad = stale();
    if (bad.length > 0) {
      console.error(`galería: ${bad.length} fichas no están al día (${bad.map((s) => s.file).join(", ")}). Corre node scripts/gallery.mjs`);
      process.exit(1);
    }
    console.log("galería: las 24 fichas están al día");
  } else {
    for (const { file, content } of sheets()) writeFileSync(new URL(file, GALLERY_DIR), content);
    console.log(`galería: ${BASE_TILES.length} fichas escritas en src/content/docs/gallery/`);
  }
}
