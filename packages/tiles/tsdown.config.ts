import { defineConfig } from "tsdown";

// Cómo se arma dist/: un archivo de salida por cada archivo de src/ que se
// alcanza desde alguna puerta, con sus tipos y su mapa.
//
//   src/index.ts ─────────────┐
//   src/entries/TileArt.ts ───┤                      dist/index.js (+ .d.ts, .map)
//   src/entries/TileBack.ts ──┤   unbundle: true     dist/entries/*.js
//   src/entries/tiles.ts ─────┼──────────────────▶   dist/TileArt.js, dist/tiles.js…
//   src/entries/spots.ts ─────┤   (sin juntar nada)  (los módulos internos que usan)
//   src/entries/fields.ts ────┤
//   src/entries/palette.ts ───┘
//
// Las pruebas (*.test.ts, *.fixture.ts) y tools/ no salen: ninguna puerta las
// importa. scripts/tarball.mjs lo vigila igual, archivo por archivo.
// react queda afuera del paquete: es peerDependency.
//
// Cada .js lleva su mapa con el texto de su fuente adentro, para depurar.
// scripts/tarball.mjs barre esos mapas igual que el código: si un nombre que
// no debe salir se cuela en un comentario, el tarball no pasa.

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/entries/TileArt.ts",
    "src/entries/TileBack.ts",
    "src/entries/tiles.ts",
    "src/entries/spots.ts",
    "src/entries/fields.ts",
    "src/entries/palette.ts",
  ],
  format: "esm",
  platform: "neutral",
  unbundle: true,
  dts: true,
  target: "es2022",
  sourcemap: true,
  outDir: "dist",
  clean: true,
});
