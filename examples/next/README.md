# losetario en Next

Una app de Next 16 (App Router) con una sola página. La página es un Server Component: las losetas se dibujan en el servidor y al navegador llega el SVG ya armado.

La página muestra:

- el primer ejemplo (`app/first-tile.tsx`);
- una fila de 6 losetas de día y la misma fila de noche.

No lleva `"use client"` ni `transpilePackages`.

`app/first-tile.tsx` es una copia de `examples/first-tile.tsx`. Si cambias uno, copia el otro: `node ../check.mjs` falla si no son iguales byte a byte.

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
npm run build
npm start
```

Este ejemplo instala `losetario` desde el `.tgz`, no desde el workspace.

## Contra el paquete publicado

Si copiaste esta carpeta fuera del repo, no necesitas el `.tgz`. Cambia en
`package.json` la dependencia `"losetario": "file:./losetario.tgz"` por la
versión de npm, o instálala directo:

```sh
npm install losetario@next
npm run build
npm start
```
