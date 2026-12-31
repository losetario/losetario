# Cambios

Este archivo se escribe a mano. Cada versión dice qué cambió y, si cambió el
dibujo, qué losetas se ven distintas. Las reglas de versión están al final de
la entrada 1.0.0-rc.0.

## Sin publicar

Solo documentación. El código y el dibujo no cambian.

- **La garantía de las anclas se mide sobre la envolvente, no sobre la caja.**
  La promesa de la 1.0 (más abajo, en la rc.0) dice «una ficha que cabe en su
  caja». La garantía, y la prueba que la cuida, valen para una ficha que cabe
  en la **envolvente**: el polígono de la plantilla de «Dibujar tu propia
  ficha», dentro de la caja de `figureBox`. Llenar la caja entera no basta: en
  algunas anclas sus esquinas tocan algo construido. El README, la referencia
  y «Poner una ficha» ya lo dicen así.
- **Una partida completa, de ejemplo.** La guía nueva «Una partida completa»
  simula una partida de 72 losetas y la dibuja jugada a jugada: el estado en
  un archivo, el tablero en otro y los botones en un tercero. Muestra el uso
  real de `rotateEdges`, `detailFor`, `anchorOf`, `figureBox` y `poseOf`.
- **Los ejemplos, revisados por un lector de afuera.** Cuatro decían algo
  falso o no corrían al copiarlos: la clase `tile-glyph` solo la pone
  `TileSvg`; el `size` de `TileSvg` incluye el margen de la sombra; el script
  de «SVG como texto» necesita `react`, `react-dom` y `sharp`; y una variable
  de color que falta deja el relleno negro. Los demás cambios aclaran números
  sin explicar y nombres de archivo.
- **Los bloques de código escritos a mano ahora se compilan** en las pruebas
  del sitio, igual que los ejemplos.
- **El código del sitio se ve con Monokai**, y cada bloque lleva el ícono de
  su tipo de archivo.
- **El sitio entero está en inglés y en español.** Guías, referencia, «Cómo
  está hecho», galería, «Probar» y proyecto tienen su página en inglés, con
  ejemplos propios. Siguen solo en español los documentos que el sitio
  muestra tal cual (este archivo, el origen, el aviso) y los comentarios de
  los tipos.
- **Guía nueva «Girar y hacer clic».** Tres ejemplos que faltaban: un botón
  que gira la loseta, un tablero donde se elige una casilla con un clic o con
  el teclado, y una ciudad resaltada entera con `shapeOf`. La partida
  completa muestra ahora la bolsa con `TileBack`.
- **La referencia dice de qué archivo sale cada firma** y desde dónde se
  importa: `dist/meeple.d.ts` no se importa como `losetario/meeple`.
- **El tablero con clic avisa cuando hay algo construido.** `elementAt` mira
  el suelo: sobre la plaza de un cruce responde con el camino o el campo más
  cercano. El ejemplo pregunta también a `drawnAt` y lo dice. Las guías
  «Girar y hacer clic» y «Qué hay bajo el puntero» lo explican.
- **Cuándo sale la 1.0.0.** Cuando la versión candidata lleve 14 días sin
  incidentes en los sitios que ya la usan. Hasta entonces, `losetario@next`
  instala la última candidata.

## 1.0.0-rc.1 — 2026-12-30

Es la primera versión que publica el CI, sin que nadie la apruebe a mano. El
código y el dibujo no cambian: la carpeta `dist/` es byte a byte la de la
rc.0. Si usas la rc.0, no tienes que hacer nada para pasar a esta.

### Qué cambia

- **El `README.md` que viaja en el paquete.** Trae el logo, y el párrafo que
  cuenta de dónde sale el dibujo quedó separado en dos frases. Es lo que
  muestra la página del paquete en npm.
- **El `NOTICE.md` que viaja en el paquete.** Cambia cómo está escrito lo de
  la tabla de Carcassonne Lab, no lo que dice: lo único que hay es una
  comunicación informal de su autor, sin registro escrito, y eso no es una
  autorización documentada.
- Nada más. Las 604 huellas de marcado son las mismas.

### Cómo se publica

Sale de la etiqueta git `v1.0.0-rc.1`. El CI la publica con publicación
confiable (OIDC), sin tokens, y npm le pone su **sello de procedencia**
(*provenance*), que dice de qué commit y de qué workflow salió. Puedes
comprobarlo con `npm audit signatures` en un proyecto que la instale. Cómo
funciona está en `CONTRIBUTING.md` («Cómo se publica»).

Va con la etiqueta de npm `next`: `losetario@next` instala esta versión.
`losetario` a secas (`latest`) sigue instalando la rc.0 hasta que salga la
1.0.0.

## 1.0.0-rc.0 — 2026-12-30

Es la primera versión pública, y es candidata a 1.0. La publicamos con la
etiqueta de npm `next`. Como era la única versión real del paquete, npm dejó
también `latest` apuntando a ella: al publicarse, `losetario` y
`losetario@next` instalaban lo mismo. Desde la rc.1, `next` apunta a la
última candidata.

En npm aparece además una versión `0.0.0-stage`. Es un marcador vacío que npm
creó al registrar el nombre; no es una versión de la librería.

### Qué trae

- Las 24 losetas del juego base, dibujadas en SVG con código: `TileArt` (para
  poner dentro de tu propio `<svg>`), `TileSvg` (una loseta suelta) y
  `TileBack` (el reverso).
- Tres niveles de detalle (`full`, `mini`, `micro`) y `detailFor(px)`, que
  elige según el tamaño con que se ve la loseta.
- Colores de día y de noche (`DAY`, `NIGHT`) como variables CSS `--tg-*`, con
  `cssVariables` para definirlas e `inlineColors` para escribirlas en el SVG.
- Dónde va cada ficha, en cada giro: `anchorOf`, `figureBox`, `figureSize`,
  `poseOf`. Y qué hay dibujado en un punto: `elementAt`, `drawnAt`, `shapeOf`.
- La forma de cada campo, para pintarlo con el color de un jugador
  (`fieldPath` y la opción `tints`).
- Los datos de cada loseta (`BASE_TILES`, `tileById`, `isTileId`, giros) y la
  tabla de celdas de Carcassonne Lab (`LAB_LAYOUT`, `fromLab`), con crédito en
  `NOTICE.md`.
- `TilesError`, con un `code` estable y la dirección de su página en el
  mensaje.
- Solo ESM, con tipos, para Node 22.12 o más nuevo. Sin dependencias de
  ejecución; React 19 es opcional y solo hace falta para los componentes.
- Licencia `GPL-3.0-only`.

### El dibujo

Es el de la versión 0.4.0, que fue privada, byte a byte: lo prueban 604
huellas de marcado, comparadas contra el paquete ya instalado. De dónde sale
ese dibujo, incluido lo que conserva de la versión 0.2 (que se ajustó midiendo
imágenes del arte oficial del juego), está en `PROVENANCE.md`.

### Cómo se publica

Esta rc.0 la publicamos a mano, con 2FA, desde el mismo `.tgz` que armó el CI.
Su hash se comparó antes y después: el archivo del registro es byte a byte
el que salió del CI (sha256 `5c244257166fda2eb6b4c4e9c1e21e733f08a184cbd59f927f4cf13c02ddce75`).
Por publicarse a mano **no lleva sello de procedencia de npm** (*provenance*).
Sí lleva una atestación de GitHub, que puedes comprobar con
`gh attestation verify <archivo.tgz> -R losetario/losetario`. Queremos que
las versiones siguientes salgan del CI con publicación confiable y con su
sello de procedencia de npm.

No lleva etiqueta git `v*`: esa etiqueta dispara la publicación automática.
Sale del commit `6fbdde4`.

### Lo que promete la 1.0

Desde la 1.0.0, estas reglas valen para toda la serie 1.x:

**Cambia la versión mayor (2.0)** si cambia algo de esto. Los renombres
quedan para la 2.0, todos juntos.

- La API: las entradas `losetario`, `losetario/TileArt`, `losetario/TileBack`,
  `losetario/tiles`, `losetario/spots`, `losetario/fields`,
  `losetario/palette` y `losetario/package.json` (ninguna otra), los nombres
  que exporta cada una y sus tipos públicos.
- Los valores `"ciudad"`, `"camino"` y `"campo"` de los lados. Viajan en datos
  guardados, y cambiarlos no daría error de tipos.
- Las variables CSS `--tg-*`.
- Las etiquetas de cada elemento (`C1`, `R2`, `F3`…).
- Los ids del marcado (`bt-<uid>` y `bt-<uid>-<etiqueta>`), sus atributos y su
  orden: el contrato de marcado que fijan las pruebas.
- La proporción de la caja de la ficha (`figureSpan` y su alias
  `meepleSpan`): 76:96 de pie, cuadrada acostada.
- Las direcciones de las páginas de error,
  `https://losetario.github.io/losetario/en/reference/errors/<code>/`.

**Cambia la versión menor** si se mueve un ancla o cambia un trazo del dibujo.
En esa versión se regeneran las huellas de marcado, con una miniatura de antes
y de después, y este archivo dice qué cambió.

Lo que eso significa para ti:

- De un ancla prometemos lo que garantiza (una ficha que cabe en su caja no
  tapa nada construido), no sus coordenadas. Guarda etiquetas, nunca
  coordenadas.
- De una loseta prometemos `id`, `count`, `edges`, `monastery`, `hasShield` y
  `hasCity`. El resto de `BaseTile` es la geometría del dibujo y puede cambiar
  en una versión menor.
- `meepleBox`, `meepleSize`, `meepleSpan`, `MEEPLE_SIZE` y `MeeplePose` siguen
  vivos en toda la 1.x, como alias marcados `@deprecated` de los nombres
  `figure*`.

No despublicamos ninguna versión. Si una sale mal, la marcamos con
`npm deprecate` y publicamos otra.
