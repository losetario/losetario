// Corre los dos ejemplos y revisa lo que dibujan.
//
//   packages/tiles/losetario-<versión>.tgz   (si no está, lo arma pnpm pack:tgz)
//        │   se copia a cada ejemplo como losetario.tgz: su package.json
//        │   declara "file:./losetario.tgz", un nombre que no cambia con la versión
//        │
//        ├─► examples/node:  npm install ─► node tile.mjs, node board.mjs ─► out/*.svg
//        └─► examples/next:  npm install ─► next build ─► .next/server/app/index.html
//
//   Cada salida tiene que:
//     - no traer «undefined», «null» ni «NaN» como texto (una prop que llegó
//       vacía suele terminar escrita así en el marcado);
//     - tener al menos un <svg> con width y height de número positivo;
//     - no repetir un id (dos losetas con el mismo uid se recortan mal).
//   Los .svg sueltos, además, llevan xmlns y ningún var(--…): se abren solos,
//   sin hoja de estilos.
//   Y la copia del primer ejemplo que usa Next tiene que ser, byte a byte,
//   examples/first-tile.tsx.
//
// Del HTML de Next se quitan antes los <script>: ahí viaja la carga de React
// para el navegador, con sus null de JSON, y eso no es lo que se ve.
//
//   node examples/check.mjs                  instala, construye y revisa
//   node examples/check.mjs --sin-construir  solo revisa lo que ya está en disco
//
// Necesita red la primera vez (npm baja react, react-dom y next).
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const REPO = join(HERE, "..");
const PACKAGE = join(REPO, "packages", "tiles");
const { version } = JSON.parse(readFileSync(join(PACKAGE, "package.json"), "utf8"));
const TGZ = join(PACKAGE, `losetario-${version}.tgz`);
const NODE_DIR = join(HERE, "node");
const NEXT_DIR = join(HERE, "next");
const build = !process.argv.includes("--sin-construir");

// pnpm deja variables npm_config_* que npm no entiende; aquí no hacen falta
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key)));
env.NEXT_TELEMETRY_DISABLED = "1";
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, env, stdio: "inherit" });

const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FALLA"} ${message}`);
  if (!ok) failures.push(message);
};

/** Revisa un SVG o un HTML ya dibujado. `name` es solo para el mensaje. */
function inspect(name, markup, { standalone = false } = {}) {
  const bad = [...markup.matchAll(/\b(undefined|null|NaN)\b/g)];
  check(bad.length === 0, `${name}: sin «undefined», «null» ni «NaN»${bad.length ? ` (aparece ${bad.map((m) => `«${m[1]}» en ${m.index}`).slice(0, 5).join(", ")})` : ""}`);

  const sized = [...markup.matchAll(/<svg\b[^>]*>/g)].filter(([tag]) => {
    const size = (attr) => Number(tag.match(new RegExp(`\\s${attr}="([^"]*)"`))?.[1]);
    return size("width") > 0 && size("height") > 0;
  });
  check(sized.length > 0, `${name}: ${sized.length} <svg> con width y height`);

  const ids = [...markup.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
  const repeated = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  check(repeated.length === 0, `${name}: ${ids.length} id, ninguno repetido${repeated.length ? ` (se repiten ${repeated.join(", ")})` : ""}`);

  if (standalone) {
    check(/^<svg\b[^>]*\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(markup), `${name}: el <svg> de afuera trae xmlns`);
    check(!markup.includes("var(--"), `${name}: los colores van escritos, sin var(--…)`);
  }
  return sized.length;
}

/**
 * Copia el .tgz al ejemplo y lo reinstala: npm no lo cambia si la versión es
 * la misma, aunque el archivo sí haya cambiado.
 */
function install(dir) {
  copyFileSync(TGZ, join(dir, "losetario.tgz"));
  rmSync(join(dir, "node_modules", "losetario"), { recursive: true, force: true });
  run("npm", ["install", "--no-audit", "--no-fund"], dir);
}

try {
  if (build) {
    if (!existsSync(TGZ)) {
      console.log(`No está ${TGZ.slice(REPO.length + 1)}: lo armo.`);
      run("pnpm", ["--filter", "losetario", "pack:tgz"], REPO);
    }
    install(NODE_DIR);
    run(process.execPath, ["tile.mjs"], NODE_DIR);
    run(process.execPath, ["board.mjs"], NODE_DIR);
    install(NEXT_DIR);
    rmSync(join(NEXT_DIR, ".next"), { recursive: true, force: true });
    run("npm", ["run", "build"], NEXT_DIR);
  }

  // El primer ejemplo: Next usa una copia, y la copia no puede desviarse
  const original = readFileSync(join(HERE, "first-tile.tsx"));
  const copy = readFileSync(join(NEXT_DIR, "app", "first-tile.tsx"));
  check(copy.equals(original), "examples/next/app/first-tile.tsx es, byte a byte, examples/first-tile.tsx");

  // examples/node: cada .svg que dejó en out/
  const out = join(NODE_DIR, "out");
  const svgs = existsSync(out) ? readdirSync(out).filter((file) => file.endsWith(".svg")).sort() : [];
  check(svgs.length === 3, `examples/node dejó 3 .svg en out/ (${svgs.join(", ") || "ninguno"})`);
  for (const file of svgs) inspect(`node/out/${file}`, readFileSync(join(out, file), "utf8"), { standalone: true });

  // examples/next: la página ya prerenderizada
  const page = join(NEXT_DIR, ".next", "server", "app", "index.html");
  check(existsSync(page), "next build dejó .next/server/app/index.html");
  if (existsSync(page)) {
    const html = readFileSync(page, "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    // 1 del primer ejemplo + 6 de día + 6 de noche
    const count = inspect("next/index.html", html);
    check(count === 13, `next/index.html: 13 losetas (1 + 6 de día + 6 de noche), hay ${count}`);
  }
} catch (error) {
  failures.push(error.message);
  console.error(error.message);
}

if (failures.length) {
  console.error(`\n${failures.length} problema(s).`);
  process.exit(1);
}
console.log("\nEjemplos OK.");
