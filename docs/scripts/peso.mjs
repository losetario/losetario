// Cuánto pesa importar algo de losetario, medido como lo mide una app.
//
//   node scripts/peso.mjs                     → TileSvg desde "losetario"
//   node scripts/peso.mjs TileSvg,tileById    → varios nombres
//
// Arma con Vite (minificado, React afuera porque la app ya lo trae) un módulo
// que importa esos nombres y los usa, y cuenta los bytes con gzip nivel 9.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const names = (process.argv[2] ?? "TileSvg").split(",");
// La entrada va dentro de docs/: desde ahí se resuelve "losetario".
const dir = mkdtempSync(join(process.cwd(), ".peso-"));
const entry = join(dir, "entry.js");
writeFileSync(entry, `import { ${names.join(", ")} } from "losetario";\nexport default [${names.join(", ")}];\n`);

await build({
  logLevel: "silent",
  configFile: false,
  root: process.cwd(),
  build: {
    outDir: join(dir, "out"),
    minify: true,
    lib: { entry, formats: ["es"], fileName: "bundle" },
    rollupOptions: { external: ["react", "react/jsx-runtime", "react-dom"] },
  },
});

const out = join(dir, "out");
const file = readdirSync(out).find((f) => f.endsWith(".js"));
const code = readFileSync(join(out, file));
const gz = gzipSync(code, { level: 9 });
console.log(JSON.stringify({ names, minBytes: code.length, gzipBytes: gz.length, gzipKB: +(gz.length / 1000).toFixed(1) }));
rmSync(dir, { recursive: true, force: true });
