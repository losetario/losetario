# Seguridad

*English below.*

## Cómo reportar

No abras un issue público. Usa el canal privado de GitHub: en la pestaña
**Security** del repositorio, elige «Report a vulnerability»
([enlace directo](https://github.com/losetario/losetario/security/advisories/new)).
Lo que escribas ahí solo lo ve quien mantiene el proyecto.

Cuéntanos qué versión usas, qué pasa y cómo reproducirlo. Un ejemplo mínimo
ayuda mucho.

## Qué puedes esperar

- Una primera respuesta en **5 días hábiles** como máximo.
- Si el problema es real, lo arreglamos en privado, publicamos una versión
  nueva y después el aviso, con crédito para ti si lo quieres.

## Versiones con arreglos

Solo la **última versión 1.x** publicada. Si usas una anterior, el arreglo
llega actualizando a esa.

## Qué hace el paquete (y qué no)

- No tiene **dependencias de ejecución**. React es una dependencia par
  (`peerDependencies`), opcional, y la pones tú.
- **No hace red**: no descarga nada, no llama a ningún servidor y no manda
  datos a nadie. Solo arma SVG y datos en memoria.
- No lee ni escribe archivos al ejecutarse. Las herramientas de `tools/`
  (medir y hornear el dibujo) solo corren en desarrollo y no salen en el
  paquete publicado.

---

# Security (English)

**How to report.** Please don't open a public issue. Use GitHub's private
channel: in the repository's **Security** tab, choose "Report a vulnerability"
([direct link](https://github.com/losetario/losetario/security/advisories/new)).
Only the maintainer can see it.

**Response time.** You'll get a first reply within **5 business days**.

**Supported versions.** Only the **latest 1.x** release gets fixes.

**What the package does.** It has **no runtime dependencies** (React is an
optional peer dependency you install yourself). It makes **no network
requests** and sends no data anywhere. It only builds SVG and data in memory.
The tools in `tools/` run during development only and are not published.
