# Piezas del sitio

Todo lo que se ve en el sitio lo dibuja la librería al construirse. Estas
piezas son componentes de React **sin JavaScript en el cliente**: Astro los
convierte en HTML en el build. No les pongas `client:*`.

Siguen el tema del sitio solas: de día usan `DAY`, de noche `NIGHT` (el CSS
lo genera el build desde la librería, en `src/styles/generated/tiles.css`).

## Reglas que no se ven y rompen la página

1. **Nunca escribas un `uid` a mano en estas piezas.** Cada una pide uno
   nuevo a `uid()` (`src/lib/uid.ts`), que no se repite en todo el build.
   Dos losetas con el mismo `uid` en una página salen recortadas una con la
   forma de la otra. Si dibujas `TileSvg` o `TileArt` directo, usa
   `uid()` también: `import { uid } from "../../lib/uid"`.
2. **Un ejemplo vivo va dentro de `<div class="lamina-demo">`.** Ahí el sitio
   deja de poner sus colores, y mandan los que pone el propio ejemplo
   (`cssVariables(DAY)`…). Sin ese envoltorio, el tema del sitio pisa los
   colores del ejemplo.
3. **Nombre accesible: uno por idea.** Una loseta suelta lleva `label`. En una
   figura con variantes, las losetas van decorativas y el nombre va en la
   leyenda (`TileFigure`). Dos `role="img"` con el mismo nombre en una página
   es un error.
4. **Enlaces relativos o con `import.meta.env.BASE_URL`.** El sitio vive en
   `/losetario/`: un `href="/algo"` a secas sale roto (la prueba lo detecta).
5. **Nada de meeples.** Para mostrar una ficha usa `Spots` (un rombo o un
   disco dentro de la caja que da la librería).

## Rutas de importación

Desde una página `.mdx` en `src/content/docs/<sección>/pagina.mdx`:

```mdx
import Tile from "../../../components/Tile";
```

Cuenta los niveles: `src/content/docs/index.mdx` usa `../../components/…`;
una página dentro de `en/<sección>/` usa `../../../../components/…`.

---

## `Tile`: una loseta

| Prop | Tipo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `id` | `"A"`…`"X"` | (obligatorio) | La loseta |
| `turn` | `0 \| 90 \| 180 \| 270` | `0` | Giro horario |
| `size` | número | `96` | Lado en px, margen de la sombra incluido |
| `detail` | `"full" \| "mini" \| "micro"` | según `size` | Nivel de detalle |
| `houses` | `"town" \| "village"` | según `detail` | Pueblo o aldea |
| `label` | texto o `"auto"` | sin nombre | Con texto: imagen con ese nombre. `"auto"`: lo escribe `describeTile` en su giro. Sin él: decorativa |
| `lang` | `"es" \| "en"` | `"es"` | Idioma del nombre automático |
| `theme` | `"day" \| "night"` | sigue al sitio | Fija el tema de esta loseta |

```mdx
import Tile from "../../../components/Tile";

<Tile id="D" turn={90} size={160} label="auto" />
<Tile id="E" size={56} theme="night" />
```

```astro
---
import Tile from "../components/Tile";
---
<Tile id="D" turn={90} size={160} label="auto" lang="en" />
```

## `TileStrip`: varias losetas unidas

Un solo `<svg>`, lado contra lado, como sobre la mesa. Sin `tiles`, dibuja la
franja del Inicio (seis losetas con un camino continuo).

| Prop | Tipo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `tiles` | `{ id, turn? }[]` | la franja del Inicio | Las losetas, de izquierda a derecha |
| `height` | número | `112` | Alto en px; en pantallas chicas se achica a la columna |
| `label` | texto | decorativa | Nombre accesible de la franja entera |
| `detail` | `"full" \| "mini" \| "micro"` | según el alto | Nivel de detalle |
| `theme` | `"day" \| "night"` | sigue al sitio | Fija el tema |

Ojo: la franja no revisa que los lados calcen. Elige tú losetas cuyos lados
vecinos coincidan (`rotateEdges` te dice qué hay en cada lado).

```mdx
import TileStrip from "../../../components/TileStrip";

<TileStrip
  tiles={[{ id: "D" }, { id: "U", turn: 90 }, { id: "X" }]}
  height={96}
  label="Tres losetas unidas por un camino"
/>
```

```astro
---
import TileStrip from "../components/TileStrip";
---
<TileStrip height={150} label="Six tiles joined by a road" />
```

## `TileFigure`: figura con variantes y leyenda

Un `<figure>` con varias losetas decorativas (`aria-hidden`) y su
`<figcaption>`. La leyenda es la que dice qué se muestra. Úsala para giros,
día y noche, o los tres detalles.

| Prop | Tipo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `caption` | texto o JSX | (obligatorio) | La leyenda |
| `items` | lista (abajo) | (obligatorio) | Las losetas |
| `size` | número | `96` | Tamaño de cada loseta |

Cada item: `{ id, turn?, detail?, houses?, theme?, note?, size? }`. `note` es
una nota corta bajo la loseta, en Geist Mono («90°», «micro», «36 px»).

```mdx
import TileFigure from "../../../components/TileFigure";

<TileFigure
  caption="La D en sus cuatro giros."
  items={[
    { id: "D", note: "0°" },
    { id: "D", turn: 90, note: "90°" },
    { id: "D", turn: 180, note: "180°" },
    { id: "D", turn: 270, note: "270°" },
  ]}
/>

<TileFigure
  caption="Completo, mini y micro."
  items={[
    { id: "L", detail: "full", note: "full" },
    { id: "L", detail: "mini", note: "mini" },
    { id: "L", detail: "micro", note: "micro" },
  ]}
  size={160}
/>
```

```astro
---
import TileFigure from "../components/TileFigure";
---
<TileFigure caption="Tile R by day and by night." items={[{ id: "R", theme: "day", note: "DAY" }, { id: "R", theme: "night", note: "NIGHT" }]} />
```

## `Spots`: la loseta con sus anclas

Marca cada ancla (`anchorOf`) con una figura abstracta dentro de la caja que
da `figureBox`: un rombo si va de pie, un disco aplastado si va acostada
(los campos, `F…`). Lee las etiquetas de la grilla de la loseta y salta las
que no tienen ancla (el caserío `X0` de los cruces).

| Prop | Tipo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `id` | `"A"`…`"X"` | (obligatorio) | La loseta |
| `turn` | giro | `0` | Giro |
| `size` | número | `240` | Lado en px |
| `only` | `string[]` | todas | Solo esas etiquetas (`["C2"]`) |
| `names` | `"none" \| "text"` | `"none"` | `"text"` escribe la etiqueta sobre cada figura |
| `label` | texto o `"auto"` | decorativa | `"auto"`: `describeTile` + la lista de anclas |
| `lang` | `"es" \| "en"` | `"es"` | Idioma del nombre automático |
| `theme` | `"day" \| "night"` | sigue al sitio | Fija el tema |

También exporta `spotLabels(id, turn)`: las etiquetas con ancla, en orden.

```mdx
import Spots from "../../../components/Spots";

<figure class="lamina-figura">
  <Spots id="D" size={200} names="text" label="auto" />
  <figcaption>Las cuatro anclas de la D.</figcaption>
</figure>

<Spots id="L" turn={90} only={["R1", "R2", "R3"]} size={160} />
```

```astro
---
import Spots, { spotLabels } from "../components/Spots";
---
<Spots id="W" names="text" label="auto" lang="en" />
<p>{spotLabels("W", 0).join(", ")}</p>
```

## `describeTile(tile, turn, lang)`: el nombre de una loseta en su giro

En `src/lib/describe.ts`. Lee los lados ya girados y cuenta las ciudades de
la grilla, así que a 90° la ciudad ya no está al norte:

```ts
import { tileById } from "losetario";
import { describeTile } from "../../lib/describe";

describeTile(tileById("D"), 0, "es");   // "Ciudad al norte, camino de este a oeste"
describeTile(tileById("D"), 90, "es");  // "Ciudad al este, camino de norte a sur"
describeTile(tileById("H"), 0, "es");   // "Dos ciudades, al norte y al sur"
describeTile(tileById("D"), 0, "en");   // "City to the north, road from east to west"
```

Dos giros de una loseta simétrica dan el mismo nombre (la U a 0° y a 180°):
es la misma imagen. Si los muestras juntos con nombre, distínguelos tú.

## `uid(prefijo?)`

En `src/lib/uid.ts`. Da `"lam-1"`, `"lam-2"`… sin repetir en todo el build.
Úsalo cuando dibujes `TileSvg` o `TileArt` directo en una página.

## Números que salen de la librería

En `src/lib/numbers.ts`: `anchorCount()` (332 hoy: anclas en las 24 losetas,
giro por giro), `tileTotal()` (72 losetas con sus copias) y
`TILESVG_GZIP_KB` (23: medido con `pnpm --filter losetario-docs peso`). Usa
estos en vez de escribir el número en el texto.

## Ejemplos vivos

Un ejemplo es un `.tsx` real en `src/examples/`. La página lo dibuja y
muestra ese mismo archivo como código, sin copiarlo:

```mdx
import { Code } from "@astrojs/starlight/components";
import MiEjemplo from "../../../examples/mi-ejemplo.tsx";
import source from "../../../examples/mi-ejemplo.tsx?raw";

<div class="lamina-ejemplo">
  <div class="lamina-ejemplo-codigo">
    <Code code={source} lang="tsx" title="mi-ejemplo.tsx" />
  </div>
  <div class="lamina-ejemplo-dibujo lamina-demo">
    <MiEjemplo />
  </div>
</div>
```

El ejemplo importa desde `"losetario"` (el paquete compilado), nunca desde
`packages/tiles/src`. Lleva sus colores puestos y un `uid` fijo que no choque
con otro ejemplo de la misma página.

## Clases de CSS que puedes usar

Están en `src/styles/lamina.css`:

| Clase | Para qué |
| --- | --- |
| `lamina-logro` | La línea «Qué vas a lograr» al abrir la página |
| `lamina-demo` | Envoltorio de un ejemplo vivo (ver arriba) |
| `lamina-ejemplo`, `-codigo`, `-dibujo` | Código y dibujo juntos |
| `lamina-figura`, `lamina-figura-items`, `lamina-figura-item`, `lamina-figura-nota` | Armar una figura a mano |
| `lamina-borde` | Separador de sección (`<hr class="lamina-borde" />`) |
| `lamina-mono` | Un número o una medida en Geist Mono |

Los títulos (`h1` a `h3`) van en Fraunces, una letra de rótulo: un
identificador escrito en ella se lee como una palabra más. Un título
nunca es un identificador: escribe «Componente de la loseta» y pon
`TileArt` en `<code>` en la primera línea.
