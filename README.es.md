[Read in English](https://github.com/losetario/losetario/blob/main/README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://losetario.github.io/losetario/readme/strip-night.svg">
  <img src="https://losetario.github.io/losetario/readme/strip-day.svg" alt="Una fila de losetas dibujadas con losetario">
</picture>

# <img src="https://losetario.github.io/losetario/logo.svg" width="40" height="40" alt=""> losetario

Las 24 losetas del juego base dibujadas en SVG + React con código, para usar con el juego de mesa Carcassonne.
**No oficial.** No es un producto oficial ni está afiliado a Hans im Glück.

## Instalación

```sh
pnpm add losetario
# o
npm i losetario
```

Mientras no salga la 1.0.0, pide la versión candidata: `pnpm add losetario@next`.

React 19 es opcional (va como `peerDependency`). Lo necesitas para los componentes
(`TileSvg`, `TileArt`, `TileBack`). Las entradas de datos (`losetario/tiles`,
`losetario/spots`, `losetario/fields`, `losetario/palette`) funcionan sin él.

## La primera loseta

```tsx
// El primer ejemplo: una loseta con color, con su `uid` y con nombre accesible.
// Este mismo archivo es el que muestran el README y el sitio, y el que compila
// la prueba de humo: si deja de funcionar, se nota en los tres lados.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function FirstTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} uid="d" size={160} label="Ciudad al norte, camino de este a oeste" />
    </>
  );
}
```

`uid` tiene que ser único en la página: nombra el recorte de la loseta.

Ese archivo es TSX. Necesita un proyecto que compile JSX (Next.js, Vite) y
React 19 con `react-dom`. En un script de Node sin JSX, usa `createElement` y
`react-dom/server`:

```js
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const svg = renderToStaticMarkup(createElement(TileSvg, { t: tileById("D"), uid: "d", size: 160 }));
console.log(inlineColors(svg, DAY));
```

## Qué más hace

- **Día y noche.** El dibujo usa solo variables CSS `--tg-*`. Defínelas con
  `cssVariables(DAY)` o `cssVariables(NIGHT)`.
- **Dónde va cada ficha.** `anchorOf(id, turn, label)` da el punto de la ficha
  en una ciudad, un camino, un campo o un monasterio, para cada giro, y
  `figureBox` da la caja donde dibujarla. Una ficha que cabe en la envolvente
  (el polígono de la plantilla, en la guía «Dibujar tu propia ficha») no tapa
  nada construido de la loseta; llenar la caja entera no basta. El monje va
  en la puerta de su iglesia.
- **Tres niveles de detalle.** `full`, `mini` y `micro`. `detailFor(px)` elige
  según el tamaño con que se ve la loseta, y así un tablero entero pesa poco.
- **SVG como texto.** Dibuja con `react-dom/server`, e `inlineColors(svg, DAY)`
  escribe los colores en el marcado: para un `<img>`, un correo o una
  herramienta de imágenes, sin hoja de estilos.
- **Liviano.** Unos 200 kB empaquetado, sin dependencias de ejecución. Solo
  ESM, con tipos, para Node 22.12 o más nuevo.

## Para saber más

- Sitio y referencia: https://losetario.github.io/losetario/
- Preguntas y errores (no de seguridad): https://github.com/losetario/losetario/issues
- Código: https://github.com/losetario/losetario
- Cambios: https://github.com/losetario/losetario/blob/main/CHANGELOG.md
- Errores: cada `TilesError` trae un `code` estable, y su mensaje termina con
  la dirección de su página, `https://losetario.github.io/losetario/en/reference/errors/<code>/`

## De dónde sale el dibujo

Antes de publicarse, el dibujo tuvo versiones privadas. La 0.2 se ajustó
midiendo imágenes del arte oficial del juego. La 0.4, que es la que se
publica, se rehízo con reglas propias escritas, pero conserva de la 0.2 lo que
lista PROVENANCE.md, entre ello seis trazos de camino copiados tal cual.
Algunas reglas se escribieron sabiendo el resultado, y algunas decisiones se
tomaron a ojo después de mirar las losetas originales. Las casas del cruce se
eligieron para parecerse al dibujo anterior. Cada loseta tiene los mismos lados
y motivos que la del juego, para que se reconozca. Lo
dibujó un modelo de IA (Claude, de Anthropic) por encargo nuestro, y las
decisiones las tomamos nosotros. La historia completa:
https://github.com/losetario/losetario/blob/main/PROVENANCE.md

El paquete no trae imágenes ni arte del juego. No dibuja fichas: solo dice
dónde van.

## Licencia

GPL-3.0-only, © 2026 Jc Ayala. Si lo entregas a otros, o una obra hecha a
partir de él, esa obra también tiene que ser GPL-3.0, y su código fuente tiene que quedar disponible.
Texto completo: https://github.com/losetario/losetario/blob/main/LICENSE
Créditos y material de terceros (la tabla de celdas 5×5 de Carcassonne Lab):
https://github.com/losetario/losetario/blob/main/NOTICE.md

Carcassonne es una marca de sus titulares. losetario no está afiliado a
Hans im Glück. Ver https://github.com/losetario/losetario/blob/main/TRADEMARKS.md
