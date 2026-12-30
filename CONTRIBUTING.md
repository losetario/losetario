# Cómo contribuir

Gracias por darte el tiempo. Aquí está lo que necesitas para probar el
paquete, cambiar un dibujo y abrir un PR que se pueda aceptar.

Puedes escribir en español o en inglés.

## Antes de empezar

- Lee el [código de conducta](CODE_OF_CONDUCT.md).
- Un error de seguridad no va en un issue público: sigue [SECURITY.md](SECURITY.md).
- Si el cambio es grande (un dibujo nuevo, una función pública nueva), abre
  primero un issue y conversémoslo. Así no trabajas en algo que después no entra.

## Instalar y probar

Necesitas **Node 24** (está en `.nvmrc`) y **pnpm 10.30.3** (está en
`packageManager`; con `corepack enable` se instala solo).

```bash
pnpm install
```

El paquete vive en `packages/tiles`. Desde la raíz tienes atajos para lo de
todos los días:

```bash
pnpm test         # las pruebas (vitest)
pnpm typecheck    # tipos (tsc --noEmit)
pnpm lint         # eslint
pnpm build        # compila a packages/tiles/dist (tsdown)
pnpm test:types   # compila y corre las pruebas de tipos de test/types
```

Para revisar el paquete tal como se publica, entra a `packages/tiles` y córrelos
en este orden:

```bash
cd packages/tiles
pnpm build
pnpm publint
pnpm attw            # ojo: al terminar borra el .tgz del mismo nombre
pnpm pack:tgz        # arma losetario-<versión>.tgz con npm pack
pnpm check:tarball   # el .tgz trae justo los archivos de test/tarball-allowlist.txt
pnpm check:tree      # src/, tools/, test/ y scripts/ sin rutas de una máquina, correos ni scopes ajenos
pnpm smoke           # instala el .tgz en una carpeta temporal y compara el marcado
```

El `.tgz` se arma siempre con `npm pack` (es lo que hace `pack:tgz`). No uses
`pnpm pack`: da otros bytes.

Un PR entra con todo eso en verde.

## Cómo se cambia un dibujo

El dibujo se **mide una vez y se dibuja de tabla**:

```
src/tiles.ts + src/fixtures.ts ──▶ src/layers.ts ──┬──▶ TileArt              (mostrar)
        (los datos)                 (los trazos)   │
                                                   └──▶ tools/survey.ts ──▶ src/baked.ts ──▶ TileArt, anchorOf
                                                           (medir)          (tabla)          (solo leen)
```

Medir dónde cabe cada casa, cada mancha de pasto y cada ficha cuesta unos
segundos. Por eso no se hace al mostrar una loseta: `tools/survey.ts` mide
sobre los mismos trazos que se dibujan y `tools/bake.ts` guarda el resultado
en `src/baked.ts`.

1. Cambia el trazo o la regla (`src/` o `tools/`).
2. Vuelve a medir y guarda la tabla:

   ```bash
   cd packages/tiles
   pnpm bake
   ```

   `src/baked.ts` **no se edita a mano**. Si la tabla quedó vieja,
   `pnpm test` falla y te lo dice.
3. Revisa las **huellas de marcado**. `test/markup-hashes.json` guarda el
   SHA-256 del SVG de cada loseta, en cada giro y cada nivel de detalle. Si el
   dibujo cambió, `src/markup-hashes.test.ts` falla. Eso es lo esperado: si el
   cambio es a propósito, regenéralas.

   ```bash
   cd packages/tiles
   npx vitest run src/markup-hashes.test.ts -u
   ```

   Si no querías cambiar el dibujo y las huellas cambiaron, lo que se rompió
   es tu cambio, no el archivo guardado. No las regeneres para que pase.
4. En el PR, muestra el antes y el después (una captura de la loseta en tu
   navegador, hecha con este mismo paquete) y anota el cambio en `CHANGELOG.md`.

La tabla, las huellas y el código van en el mismo commit.

Un PR que toque `packages/tiles/src/` o `packages/tiles/tools/` se abre aquí,
como cualquier otro.

## Regla de versiones

Seguimos [semver](https://semver.org/lang/es/) con una sola regla escrita:

| Cambio | Versión |
|---|---|
| Un ancla se movió o un trazo cambió (el dibujo se ve distinto, las huellas se regeneran) | **menor** (1.**x**.0) |
| Cambian ids, atributos u orden del marcado, etiquetas (`C1`, `R2`, `F3`…), la API, los tipos públicos o las variables CSS (`--tg-*`) | **mayor** (**x**.0.0) |
| Un arreglo que no cambia ni el dibujo ni nada de lo anterior | **parche** (1.0.**x**) |

Las coordenadas de un ancla no son API; su etiqueta sí. No guardes
coordenadas: guarda etiquetas.

El `CHANGELOG.md` se escribe a mano, en español. Nunca despublicamos una
versión publicada: si sale mal, la marcamos con `npm deprecate` y publicamos otra.

## Regla dura: nada de arte oficial

**Está prohibido calcar, escanear o medir arte oficial de cualquier juego para
contribuir a este proyecto.** Eso incluye:

- calcar o vectorizar una loseta, una caja, un manual o una captura de un juego;
- poner una imagen oficial debajo del dibujo como guía;
- sacar medidas, proporciones o coordenadas de una imagen oficial;
- adjuntar fotos, escaneos o capturas de arte oficial en issues o PRs.

Quien propone un dibujo **declara que no lo hizo**: la plantilla del PR trae
esa casilla. Dibuja desde las reglas del juego (qué lados tiene cada loseta) y
desde tu propio criterio.

Esta regla no describe cómo se hizo todo el dibujo que ya está. Su historia,
incluido lo que se ajustó en versiones anteriores midiendo imágenes del arte
oficial y lo que la versión actual conserva de eso, está en
[PROVENANCE.md](PROVENANCE.md).

## Licencia de lo que aportas

Todo lo que entra sale bajo **GPL-3.0-only**, la misma licencia del proyecto
([LICENSE](LICENSE)). Al abrir un PR aceptas que tu aporte se publique así.

No hay CLA: no tienes que firmar nada ni cederle tus derechos a nadie. Tu
aporte sigue siendo tuyo; lo licencias bajo GPL-3.0-only como todo lo demás.

No subas código ni dibujos que no puedas licenciar así (copiados de otro
proyecto con otra licencia, o hechos por otra persona sin su permiso).

## El PR

- Uno por tema. Corto es mejor.
- Llena la plantilla, incluida la casilla sobre el arte oficial.
- Si cambiaste el dibujo o la API, anótalo en `CHANGELOG.md`.
- Comentarios en el código: frases cortas que expliquen el porqué.
