# Créditos y avisos

`losetario`: las 24 losetas del juego base de un juego de mesa de losetas,
dibujadas en SVG con código, con sus colores y el lugar de cada ficha. No es
un producto oficial.

Repositorio: https://github.com/losetario/losetario

Copyright © 2026 Jc Ayala, salvo el material de terceros que se nombra abajo,
que sigue siendo de sus autores.

## Licencia

Este paquete es software libre bajo la Licencia Pública General de GNU,
versión 3 **y solo esa versión** (`GPL-3.0-only`). El texto completo está en
`LICENSE`, que viaja junto a este aviso. Puedes usarlo, estudiarlo, cambiarlo
y compartirlo con las condiciones de esa licencia. Se entrega sin ninguna
garantía, en la medida que la ley lo permita (secciones 15 a 17 de `LICENSE`).

Quien entregue copias a otros, enteras o modificadas, tiene que conservar este
aviso, el de copyright y el de falta de garantía; entregar el texto de
`LICENSE`; si lo modificó, decirlo con fecha; licenciar bajo la GPL 3.0 la
obra entera que hizo a partir de este paquete, y dar acceso a su código fuente
(secciones 4 a 6 de `LICENSE`). Este resumen no reemplaza a la licencia: si
algo no calza, manda `LICENSE`.

### Por qué GPL

La decidimos el 2026-12-29. El paquete incluye una tabla
de datos de otro proyecto, publicada bajo `GPL-3.0-only` (abajo). Con la misma
licencia para todo el paquete, esa tabla entra bajo sus propios términos, sin
pedirle a su autor un permiso aparte.

## Material de terceros incluido

### La tabla de celdas, de Carcassonne Lab

- **Qué es:** `LAB_LAYOUT` (en el repositorio, `packages/tiles/src/tiles.ts`;
  en el paquete, `dist/tiles.js`). Dice, para cada uno de los 24 tipos de
  loseta de Carcassonne Lab, qué hay en cada una de sus 25 celdas (ciudad,
  camino, campo, monasterio o cruce) y a qué pieza de la loseta pertenece. Es
  un dato de juego, no dibujo.
- **De dónde viene:** es copia literal de la columna «Feature layout» del
  catálogo de losetas («Tile catalog») de `docs/game-url-format.md`, del
  proyecto Carcassonne Lab (https://github.com/DavidEGx/carcassonne-lab; su
  autor figura ahí como David Escribano García). Las 24 filas se compararon
  una por una con ese documento el 2026-12-30: son iguales y están en el mismo
  orden.
- **Licencia:** `GPL-3.0-only`. Comprobado el 2026-12-29 en su archivo
  `LICENSE`, su `package.json` y su README.
- **Aviso de copyright original:** su repositorio no trae una línea de
  copyright propia del proyecto (comprobado el 2026-12-30); por eso aquí se
  nombra al proyecto y a su autor en vez de copiar un aviso.
- **Qué se cambió:** nada en los datos de `LAB_LAYOUT`. `LAB_LETTER` (qué
  letra de este paquete corresponde a cada tipo 1–24 de Lab) se armó aquí, lo
  mismo que el código que lee la tabla, la gira y la usa.
- **Lo que dijo su autor:** solo hay una comunicación informal suya a este
  proyecto, según la cual Carcassonne Lab es código abierto y libre. No hay
  registro escrito de ella: la única fuente es lo que cuenta este proyecto
  (losetario), y su fecha y su medio no constan. No es una autorización
  documentada. Nunca se le pidió permiso para otra licencia: por eso este
  paquete usa la suya. Fuera de eso, no consta ninguna autorización.

### Algoritmos conocidos, escritos aquí

No son material copiado, pero no son invento de este paquete: el generador de
azar `mulberry32` y el hash FNV-1a de 32 bits (en el repositorio,
`packages/tiles/src/fixtures.ts` y `packages/tiles/tools/survey.ts`), y la
fórmula de contraste de WCAG 2 (`packages/tiles/tools/color.ts`, que no viaja
en el paquete).

## Lo que este paquete no incluye

- **Imágenes o arte del juego.** Todo se dibuja en SVG con código. Pero el
  dibujo no es independiente de ese arte: una versión anterior se ajustó
  midiendo imágenes del arte oficial, y la actual conserva cosas de ella. De
  dónde sale cada forma, qué se rehízo por regla propia y qué sigue al dibujo
  anterior está contado entero en `PROVENANCE.md`:
  https://github.com/losetario/losetario/blob/main/PROVENANCE.md . Este aviso
  no lo resume ni lo reemplaza.
- **Fichas.** El paquete dice dónde cabe una ficha, con un polígono propio; no
  dibuja ninguna. Ese polígono se buscó para que contenga los sprites de
  fichas de la plataforma donde nació el paquete, y la proporción 76:96 de la
  caja salió de uno de ellos (`PROVENANCE.md`, §4). Los sprites no viajan en
  el paquete.

## Marcas

Carcassonne es una marca de sus titulares. Este paquete no es un producto
oficial, no está afiliado a Hans im Glück ni a otros titulares de la marca, y
no cuenta con su respaldo. Representa las 24 losetas del juego base para poder
mostrar partidas, y usa el nombre solo para decir con qué juego se
corresponde. La licencia de este paquete no da ningún derecho sobre esa marca.
El detalle está en `TRADEMARKS.md`:
https://github.com/losetario/losetario/blob/main/TRADEMARKS.md .

Ningún abogado revisó este aviso ni `PROVENANCE.md`. No son una opinión
legal.
