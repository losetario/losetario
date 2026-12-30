# Seguridad

*English below.*

## Cómo reportar

No abras un issue público. Usa el canal privado de GitHub: en la pestaña
**Security** del repositorio, elige «Report a vulnerability»
([enlace directo](https://github.com/losetario/losetario/security/advisories/new)).
Lo que escribas ahí solo lo vemos nosotros.

Cuéntanos qué versión usas, qué pasa y cómo reproducirlo. Un ejemplo mínimo
ayuda mucho.

## Qué puedes esperar

- Una primera respuesta en **5 días hábiles** como máximo.
- Si el problema es real, lo arreglamos en privado, publicamos una versión
  nueva y después el aviso, con crédito para ti si lo quieres.

## Versiones con arreglos

Solo la **última versión 1.x** publicada. Si usas una anterior, el arreglo
llega actualizando a esa. Mientras no salga la 1.0.0, solo la **última
versión candidata** (la que instala `losetario@next`).

## Qué hace el paquete (y qué no)

- No tiene **dependencias de ejecución**. React es una dependencia par
  (`peerDependencies`), opcional, y la pones tú.
- **No hace red**: no descarga nada, no llama a ningún servidor y no manda
  datos a nadie. Solo arma SVG y datos en memoria.
- No lee ni escribe archivos al ejecutarse. Las herramientas de `tools/`
  (medir y hornear el dibujo) solo corren en desarrollo y no salen en el
  paquete publicado.

## Cómo sale cada versión

Publicamos cada versión nueva desde el CI de este repositorio. Una etiqueta
`v*` sobre un commit de `main` la publica en npm con publicación confiable
(OIDC): el CI no usa tokens de npm, y npm le pone su sello de procedencia, que
dice de qué commit y de qué workflow salió. Ese sello es lo que puedes
comprobar tú: una versión sin él no salió de nuestro CI. Míralo en la página
del paquete en npm o con `npm audit signatures` en tu proyecto. Cómo se arma
todo está en [CONTRIBUTING.md](CONTRIBUTING.md).

La `1.0.0-rc.0` es la excepción: la publicamos a mano y no trae ese sello. Sí
trae una atestación de GitHub (lo cuenta `CHANGELOG.md`).

---

# Security (English)

**How to report.** Please don't open a public issue. Use GitHub's private
channel: in the repository's **Security** tab, choose "Report a vulnerability"
([direct link](https://github.com/losetario/losetario/security/advisories/new)).
Only we can see it.

**Response time.** You'll get a first reply within **5 business days**.

**Supported versions.** Only the **latest 1.x** release gets fixes. Until
1.0.0 is out, only the **latest release candidate** (what `losetario@next`
installs).

**What the package does.** It has **no runtime dependencies** (React is an
optional peer dependency you install yourself). It makes **no network
requests** and sends no data anywhere. It only builds SVG and data in memory.
The tools in `tools/` run during development only and are not published.

**How releases are published.** We publish every new release from this
repository's CI: a `v*` tag on a commit in `main` publishes it to npm through
trusted publishing (OIDC). The CI uses no npm tokens, and npm adds its
provenance statement, which records the commit and workflow it came from. That
statement is what you can check: a release without it did not come from our
CI. Look for it on the package's npm page or run `npm audit signatures`.
`1.0.0-rc.0` is the exception: we published it by hand, so it has no npm
provenance, only a GitHub attestation (see `CHANGELOG.md`).
