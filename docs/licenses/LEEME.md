# Licencias de las tipografías

El sitio sirve sus tres tipografías desde su propio dominio, en woff2 y solo
con el subconjunto latino. Las tres van bajo la SIL Open Font License 1.1:

| Tipografía | Paquete (versión exacta) | Licencia |
| --- | --- | --- |
| Fraunces | `@fontsource/fraunces` 6.0.3 | [OFL-fraunces.txt](OFL-fraunces.txt) |
| Source Serif 4 | `@fontsource/source-serif-4` 6.0.2 | [OFL-source-serif-4.txt](OFL-source-serif-4.txt) |
| Geist Mono | `@fontsource/geist-mono` 6.0.1 | [OFL-geist-mono.txt](OFL-geist-mono.txt) |

Los textos se copiaron tal cual del archivo `LICENSE` de cada paquete.

La palabra «losetario» de la imagen social (`og.png`) es Fraunces pasada a
trazos (`src/assets/wordmark.svg`): sharp no tiene la fuente instalada.
El archivo es fijo y el build solo lo lee. Lo sacamos del woff2 del paquete
con `python3 scripts/wordmark.py` (fontTools 4.62.1 y brotli, desde `docs/`);
`python3 scripts/wordmark.py --check` dice si sigue al día con la Fraunces
instalada. Si cambia la versión de Fraunces o el espaciado de los títulos, hay
que volver a correrlo.
