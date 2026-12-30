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
pnpm test         # las pruebas (vitest), unos 45 s
pnpm typecheck    # tipos (tsc --noEmit), unos segundos
pnpm lint         # eslint, unos segundos
pnpm build        # compila a packages/tiles/dist (tsdown), unos segundos
pnpm test:types   # compila y corre las pruebas de tipos de test/types
```

El CI no corre `pnpm test` a secas: corre las pruebas con cobertura y exige
un mínimo (`packages/tiles/vitest.config.ts`: 98 % de sentencias, 94 % de
ramas, 99 % de funciones y 99 % de líneas). Un PR que pasa `pnpm test` puede
quedar rojo por cobertura. Antes de abrirlo, corre:

```bash
pnpm --filter losetario test:coverage   # unos 2 minutos
```

### Si cambias el sitio o los ejemplos

El CI también arma el sitio (`docs/`) y prueba los ejemplos de `examples/`.
El sitio usa el paquete compilado, así que primero va el build:

```bash
pnpm --filter losetario build
pnpm --filter losetario-docs check    # astro check, unos 15 s
pnpm --filter losetario-docs build    # el sitio, unos 10 s
pnpm --filter losetario-docs test     # vitest, unos segundos
pnpm --filter losetario-docs exec playwright install chromium   # una vez
pnpm --filter losetario-docs test:a11y                          # accesibilidad
```

Los ejemplos de `examples/` se prueban contra el `.tgz` (ver más abajo
`pnpm pack:tgz`), desde la raíz: `node examples/check.mjs`.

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

## Cómo se publica

Publicamos empujando una etiqueta `v*`. Nadie aprueba nada después: la
etiqueta publica la versión en npm. Por eso un ruleset deja crear esa etiqueta
solo a quien es admin del repositorio (ver «Preparar la publicación (una
vez)», más abajo).

1. En un PR, sube la versión en `packages/tiles/package.json` y escribe su
   entrada en `CHANGELOG.md`.
2. Cuando el PR entra a `main`, el sitio se despliega solo. Espera a que
   termine: las imágenes del README apuntan al sitio, y npm no deja cambiar el
   README de una versión ya publicada.
3. Crea la etiqueta sobre ese commit de `main` y empújala:

   ```bash
   git switch main && git pull
   git tag -a vX.Y.Z -m "losetario X.Y.Z"
   git push origin vX.Y.Z
   ```

   Cambia `X.Y.Z` por la versión de `packages/tiles/package.json`. Una
   etiqueta que ya existe no se vuelve a crear: cada versión lleva la suya.

Con eso corre `.github/workflows/release.yml`:

```
etiqueta v*
  └─► build    ¿el commit está en main? ¿la etiqueta calza con package.json?
               ¿están el environment npm y el ruleset de etiquetas?
               ¿las imágenes del README ya responden en el sitio?
               pruebas, build, npm pack y lista blanca del .tgz
  └─► attest   atestación de GitHub del .tgz
  └─► publish  ¿la etiqueta sigue en este commit? el mismo .tgz, revisado
               byte a byte, sale con npm publish por
               OIDC y con el sello de procedencia de npm; después espera a que
               el registro lo muestre con esa misma integridad
  └─► release  la release de GitHub, con la entrada de CHANGELOG.md y el
               mismo .tgz (el único job que escribe en el repo)
```

Una versión con guion (`1.0.0-rc.1`) sale con la etiqueta de npm `next`; una
sin guion (`1.0.0`), con `latest`.

Si algo falla antes de `npm publish`, no se publicó nada: arregla en `main`,
cancela o borra en *Actions* la corrida vieja de esa versión, borra la
etiqueta y vuelve a crearla. Si alguien re-ejecuta la corrida vieja, `publish`
igual se detiene: la etiqueta ya no apunta a su commit. Si falla después de
`npm publish`, la versión ya está en npm y no se puede reemplazar: volver a
correr el job no la publica de nuevo (si el registro ya la tiene con la misma
integridad, solo la revisa), y un arreglo va en una versión nueva.

Lanzado a mano (*Run workflow*) desde `main`, el workflow arma y atesta el
`.tgz`, pero nunca publica: sirve para ensayar y para comprobar que los
controles de GitHub están puestos. Desde otra rama falla en `build`, porque el
commit no está en `main`.

### Lo que cuida la publicación

No hay aprobación manual ni tokens de npm guardados en GitHub. Lo que impide
que otra cosa publique está, sobre todo, fuera del workflow:

- **En npm**, la relación de confianza del paquete acepta solo
  `release.yml` de `losetario/losetario`, corriendo en el environment `npm`,
  con permiso para `npm publish`. Si cambia el nombre del archivo, el
  repositorio o el environment, npm rechaza la publicación.
- **En GitHub**, el environment `npm` acepta solo etiquetas `v*`: un job
  lanzado desde una rama no puede entrar a él.
- **Un ruleset** deja crear, mover o borrar etiquetas `v*` solo a quien es
  admin.
- **En npm, el paquete no acepta tokens:** publicar exige 2FA, y sin tokens
  solo queda la publicación confiable desde el CI.
- **`build` falla** si el commit de la etiqueta no está en `main`, o si faltan
  el environment `npm` (con su política de solo `v*`) o el ruleset de
  etiquetas. **`publish` falla** si la etiqueta ya no apunta al commit de la
  corrida.

### Preparar la publicación (una vez)

Esto se hace una sola vez, a mano, con una cuenta admin del repositorio y la
cuenta dueña del paquete en npm. **El orden importa:** primero GitHub, después
npm. Una relación de confianza nueva de npm vence si no publica nada en
2 días, así que la primera etiqueta va antes de ese plazo.

1. **El environment `npm`, solo para etiquetas `v*`:**

   ```bash
   gh api --method PUT repos/losetario/losetario/environments/npm --input - <<'EOF'
   {"deployment_branch_policy": {"protected_branches": false, "custom_branch_policies": true}}
   EOF
   gh api --method POST repos/losetario/losetario/environments/npm/deployment-branch-policies \
     -f name='v*' -f type=tag
   ```

2. **El ruleset de etiquetas `v*`.** Solo el rol admin del repositorio
   (`RepositoryRole` 5) puede saltárselo:

   ```bash
   gh api --method POST repos/losetario/losetario/rulesets --input - <<'EOF'
   {
     "name": "etiquetas v*",
     "target": "tag",
     "enforcement": "active",
     "conditions": {"ref_name": {"include": ["refs/tags/v*"], "exclude": []}},
     "rules": [{"type": "creation"}, {"type": "update"}, {"type": "deletion"}],
     "bypass_actors": [{"actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always"}]
   }
   EOF
   ```

   Después, en *Settings → Rules → Rulesets*, revisa que la lista de quienes
   pueden saltárselo diga solo «Repository admin».

3. **El ruleset de `main`** (recomendado; `build` no lo exige): sin
   force-push, sin borrarla y con PR obligatorio.

   ```bash
   gh api --method POST repos/losetario/losetario/rulesets --input - <<'EOF'
   {
     "name": "main",
     "target": "branch",
     "enforcement": "active",
     "conditions": {"ref_name": {"include": ["~DEFAULT_BRANCH"], "exclude": []}},
     "rules": [
       {"type": "deletion"},
       {"type": "non_fast_forward"},
       {"type": "pull_request", "parameters": {
         "required_approving_review_count": 0,
         "dismiss_stale_reviews_on_push": false,
         "require_code_owner_review": false,
         "require_last_push_approval": false,
         "required_review_thread_resolution": false
       }}
     ]
   }
   EOF
   ```

4. **Ensaya:** lanza el workflow a mano desde `main` (*Run workflow*). Si
   `build` pasa el paso «Los controles de GitHub están puestos», GitHub está
   listo.

5. **La relación de confianza en npm** (pide 2FA y confirma en el navegador;
   sin `--yes`, para leer lo que va a guardar):

   ```bash
   npm trust github losetario --repo losetario/losetario --file release.yml --env npm --allow-publish
   ```

   `--file` lleva solo el nombre del archivo, no la ruta. npm no valida la
   relación al guardarla: si algo no calza, el error recién sale al publicar.

6. **El paquete sin tokens:** en npmjs.com, en *Settings* del paquete →
   *Publishing access*, elige «Require two-factor authentication and
   disallow tokens» y revoca los tokens de publicación que queden en la
   cuenta. La publicación confiable sigue funcionando con eso.

7. **La primera etiqueta**, antes de 2 días desde el paso 5.

### Comprobar una versión publicada

- En un proyecto que instala `losetario`, `npm audit signatures` revisa la
  firma del registro y el sello de procedencia.
- Con el `.tgz` en la mano, la atestación de GitHub se revisa así (cambia
  `vX.Y.Z` por la versión):

  ```bash
  gh attestation verify <archivo.tgz> -R losetario/losetario \
    --signer-workflow losetario/losetario/.github/workflows/release.yml \
    --source-ref refs/tags/vX.Y.Z \
    --deny-self-hosted-runners
  ```

  Con solo `-R`, también pasaría una atestación hecha desde una rama o desde
  un ensayo a mano: `--source-ref` exige que venga de la etiqueta.

La `1.0.0-rc.0` la publicamos a mano y no trae sello de procedencia de npm
(está contado en `CHANGELOG.md`). Tampoco tiene etiqueta `v*`, así que para
su atestación no sirve `--source-ref refs/tags/…`.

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
