# losetario en Node

Dos scripts que dibujan losetas como texto SVG y las guardan en `out/`. No hay navegador ni JSX: usan `createElement` y `renderToStaticMarkup`.

- `tile.mjs` dibuja la loseta D en `out/tile-D.svg`.
- `board.mjs` dibuja un tablero de 3 × 2 losetas, de día (`out/board-day.svg`) y de noche (`out/board-night.svg`).

Los archivos se abren solos, sin hoja de estilos: llevan `xmlns` y los colores escritos con `inlineColors`.

## Cómo correrlo

Primero arma el paquete. Desde la raíz del repo:

```sh
pnpm --filter losetario pack:tgz
```

Después, en esta carpeta, copia el `.tgz` con el nombre fijo que espera
`package.json` (`losetario.tgz`, así no cambia con cada versión):

```sh
cp ../../packages/tiles/losetario-*.tgz losetario.tgz
npm install
npm start
```

Este ejemplo instala `losetario` desde el `.tgz`, igual que lo haría cualquiera desde npm. No usa el código del workspace.

`node ../check.mjs` corre este ejemplo y el de Next, y revisa lo que dibujan.

## Contra el paquete publicado

Si copiaste esta carpeta fuera del repo, no necesitas el `.tgz`. Cambia en
`package.json` la dependencia `"losetario": "file:./losetario.tgz"` por la
versión de npm, o instálala directo:

```sh
npm install losetario@next
npm start
```
