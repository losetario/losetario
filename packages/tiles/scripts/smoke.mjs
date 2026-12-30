// Prueba de humo: instala el .tgz como lo haría cualquiera y mira que sirva.
//
//   losetario-<versión>.tgz
//        │
//        ├─► (e) ¿trae justo los archivos de test/tarball-allowlist.txt?
//        ├─► (c) ¿su README.md es, byte a byte, el de la raíz, y sin enlaces relativos?
//        ├─► (d) ¿trae LICENSE y NOTICE.md?
//        ├─► (f) ¿los tipos que exporta cada dist/entries/*.d.ts (y dist/index.d.ts)
//        │       son justo los que nombran las pruebas de tipos (test/types)?
//        ├─► (g) ¿el bloque tsx de README.md es examples/first-tile.en.tsx, y el
//        │       de README.es.md es examples/first-tile.tsx?
//        │
//        ├─► carpeta temporal A: npm install <tgz> react react-dom
//        │      (a) 24 losetas × 4 giros × 3 detalles = 288 marcados con
//        │          react-dom/server ──► SHA-256 ──► ¿iguales a test/markup-hashes.json?
//        │          y, con el mismo método, los bloques que dibujan por las otras
//        │          puertas: «pintadas» (96) y «sueltas» (24) desde la raíz
//        │          `losetario`, «por-defecto» (192) desde la raíz y desde
//        │          losetario/TileArt, y «reverso» (4) desde losetario/TileBack.
//        │          Además, la raíz entrega los mismos valores que cada subruta.
//        │      (h) los dos primeros ejemplos (examples/first-tile*.tsx), compilados
//        │          con TypeScript (jsx automático), dibujan lo mismo que TileSvg
//        │          con sus mismos props.
//        │          (Los bloques «datos» y «paleta» no se repiten aquí: no
//        │          dibujan con React y los cubre src/markup-hashes.test.ts.)
//        │
//        └─► carpeta temporal B: npm install <tgz>   (sin React)
//               (b) ¿cargan losetario/tiles, /spots, /fields y /palette?
//
// Las carpetas temporales salen de os.tmpdir(), fuera del workspace, para que
// nada se resuelva por accidente contra el node_modules de este repo. Se
// borran al terminar, salga bien o mal.
//
// Se corre después de `pnpm pack:tgz`. Necesita red: npm baja react y react-dom.
//
//   node scripts/smoke.mjs [ruta/al.tgz]   (sin ruta, el que deja npm pack aquí)
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { checkTarball, tarballFiles, tarballPath } from "./tarball.mjs";

const ROOT_README = fileURLToPath(new URL("../../../README.md", import.meta.url));
const ROOT_README_ES = fileURLToPath(new URL("../../../README.es.md", import.meta.url));
const EXAMPLES = fileURLToPath(new URL("../../../examples/", import.meta.url));
const TYPE_TESTS = fileURLToPath(new URL("../test/types/entries.test-d.ts", import.meta.url));
const DOORS = ["TileArt", "TileBack", "tiles", "spots", "fields", "palette"];
// Los dos primeros ejemplos y el README que muestra cada uno
const FIRST_TILES = [
  { file: "first-tile.tsx", readme: ROOT_README_ES },
  { file: "first-tile.en.tsx", readme: ROOT_README },
];
const HASHES = fileURLToPath(new URL("../test/markup-hashes.json", import.meta.url));
const devDependencies = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).devDependencies;

const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FALLA"} ${message}`);
  if (!ok) failures.push(message);
};

const temporaries = [];
const freshDir = (label) => {
  const dir = mkdtempSync(join(tmpdir(), `losetario-smoke-${label}-`));
  temporaries.push(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: `smoke-${label}`, private: true, type: "module" }));
  return dir;
};
// Si esto corre desde `pnpm smoke`, pnpm deja variables npm_config_* que npm
// no entiende (y avisa por cada una). La instalación limpia no las necesita.
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key)));
const npmInstall = (dir, specs) =>
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--no-package-lock", "--ignore-scripts", ...specs], { cwd: dir, env: cleanEnv, stdio: ["ignore", "ignore", "inherit"] });
/**
 * Corre un módulo en la carpeta instalada: así resuelve contra su node_modules
 * y no contra este repo.
 *
 * React en modo desarrollo avisa «<clipPath /> is using incorrect casing» cada
 * vez que una loseta se dibuja suelta, sin un <svg> que la envuelva (así se
 * guardaron las huellas). Ese aviso se cuenta y no se repite 288 veces; todo
 * otro aviso se muestra tal cual.
 */
const runIn = (dir, source) => {
  writeFileSync(join(dir, "check.mjs"), source);
  const run = spawnSync(process.execPath, ["check.mjs"], { cwd: dir, encoding: "utf8" });
  const lines = run.stderr.split("\n").filter(Boolean);
  const casing = lines.filter((line) => line.includes("<clipPath /> is using incorrect casing"));
  for (const line of lines) if (!casing.includes(line)) console.error(line);
  if (casing.length) console.log(`     (React, en modo desarrollo, avisó ${casing.length} veces lo de <clipPath /> suelto; el marcado no cambia)`);
  if (run.status !== 0) throw new Error(`check.mjs salió con ${run.status}`);
  return JSON.parse(run.stdout);
};

try {
  const tgz = resolve(process.argv[2] ?? tarballPath());

  // (e) la lista exacta de archivos
  const problems = checkTarball(tgz);
  check(problems.length === 0, `el tarball trae justo los ${tarballFiles(tgz).length} archivos de la lista${problems.length ? `:\n      ${problems.join("\n      ")}` : ""}`);

  // (c) y (d): se desempaqueta en su propia carpeta y se mira lo que trae
  const unpacked = mkdtempSync(join(tmpdir(), "losetario-smoke-tgz-"));
  temporaries.push(unpacked);
  execFileSync("tar", ["-xzf", tgz, "-C", unpacked]);
  const inside = (file) => join(unpacked, "package", file);
  check(existsSync(inside("LICENSE")), "el tarball trae LICENSE");
  check(existsSync(inside("NOTICE.md")), "el tarball trae NOTICE.md");
  const readme = existsSync(inside("README.md")) ? readFileSync(inside("README.md")) : null;
  check(readme !== null && readme.equals(readFileSync(ROOT_README)), "el README.md del tarball es, byte a byte, el de la raíz del repo");
  // Un enlace relativo se rompe en npmjs.com: ahí no existe el resto del repo
  const text = readme ? readme.toString("utf8") : "";
  const targets = [
    ...[...text.matchAll(/\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]), // [texto](destino) y ![imagen](destino)
    ...[...text.matchAll(/^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)/gm)].map((m) => m[1]), // [ref]: destino
    ...[...text.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]), // HTML
  ];
  const relative = targets.filter((target) => !/^(https?:|mailto:|#)/i.test(target));
  check(relative.length === 0, `el README no trae enlaces relativos${relative.length ? `: ${relative.join(", ")}` : ""}`);

  // (f) los tipos de cada puerta. Los .d.ts de tsdown los listan así:
  //   export { BASE_TILES, type BaseTile, … };
  const typesIn = (dts) => new Set([...dts.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/\btype\s+(\w+)/g)].map((t) => t[1])));
  const tested = readFileSync(TYPE_TESTS, "utf8");
  const testedTypes = (door) =>
    door === "."
      ? new Set([...tested.matchAll(/\bRoot\.(\w+)/g)].map((m) => m[1]))
      : new Set([...tested.matchAll(new RegExp(`import type \\{([^}]*)\\} from "losetario/${door}"`, "g"))].flatMap((m) => m[1].split(",").map((n) => n.trim()).filter(Boolean)));
  for (const door of [".", ...DOORS]) {
    const dts = inside(door === "." ? "dist/index.d.ts" : `dist/entries/${door}.d.ts`);
    const shipped = existsSync(dts) ? typesIn(readFileSync(dts, "utf8")) : new Set();
    const wanted = testedTypes(door);
    const extra = [...shipped].filter((name) => !wanted.has(name)).sort();
    const missing = [...wanted].filter((name) => !shipped.has(name)).sort();
    const label = door === "." ? "losetario" : `losetario/${door}`;
    check(extra.length === 0 && missing.length === 0, `${label}: sus ${shipped.size} tipos son los de las pruebas de tipos${extra.length ? `; sin prueba: ${extra.join(", ")}` : ""}${missing.length ? `; no vienen: ${missing.join(", ")}` : ""}`);
  }

  // (g) el bloque tsx de cada README es su ejemplo, byte a byte
  for (const { file, readme } of FIRST_TILES) {
    const block = /```tsx\n([\s\S]*?)```/.exec(readFileSync(readme, "utf8"))?.[1];
    const name = readme === ROOT_README ? "README.md" : "README.es.md";
    check(block === readFileSync(join(EXAMPLES, file), "utf8"), `el bloque tsx de ${name} es, byte a byte, examples/${file}`);
  }

  // (a) las 288 huellas, desde el paquete instalado
  const withReact = freshDir("react");
  // (h) los primeros ejemplos, compilados como los compilaría quien los copia
  const firstTiles = FIRST_TILES.map(({ file }) => {
    const source = readFileSync(join(EXAMPLES, file), "utf8");
    const { outputText, diagnostics } = ts.transpileModule(source, {
      fileName: file,
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    check(!diagnostics?.length, `examples/${file} compila${diagnostics?.length ? `: ${diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, " ")).join("; ")}` : ""}`);
    const compiled = file.replace(/\.tsx$/, ".mjs");
    writeFileSync(join(withReact, compiled), outputText);
    return { file, compiled, label: /label="([^"]+)"/.exec(source)?.[1] ?? null };
  });
  npmInstall(withReact, [tgz, `react@${devDependencies.react}`, `react-dom@${devDependencies["react-dom"]}`]);
  const markup = runIn(
    withReact,
    `
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup, version } from "react-dom/server";
import * as root from "losetario";
import * as artDoor from "losetario/TileArt";
import * as backDoor from "losetario/TileBack";
import * as tilesDoor from "losetario/tiles";
import * as spotsDoor from "losetario/spots";
import * as fieldsDoor from "losetario/fields";
import * as paletteDoor from "losetario/palette";

// El mismo método que src/markup-hashes.test.ts: SHA-256 del texto en UTF-8, en hexadecimal,
// con los mismos props (uid "1", el color de pintar, los tamaños donde cambia el detalle)
const saved = JSON.parse(readFileSync(${JSON.stringify(HASHES)}, "utf8"));
const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const DETAILS = ["full", "mini", "micro"];
const UID = "1";
const PAINT = "#c0392b";
const AUTO_SIZES = [36, 55, 56, 71, 72, 96];
const draw = (component, props) => renderToStaticMarkup(createElement(component, props));
const { TileArt } = artDoor;
const { TileSvg, fieldLabels } = root;
const { TileBack, TOWER } = backDoor;
const { BASE_TILES, TURNS } = tilesDoor;
const allPainted = (t) => [...fieldLabels(t)].sort().map((label, index) => (index === 0 ? { label, fill: PAINT, play: true } : { label, fill: PAINT }));

const blocks = {
  losetas: () => BASE_TILES.flatMap((t) => TURNS.flatMap((turn) => DETAILS.map((detail) => [t.id + "/" + turn + "/" + detail, draw(TileArt, { t, uid: UID, turn, detail })]))),
  pintadas: () => BASE_TILES.flatMap((t) => TURNS.map((turn) => [t.id + "/" + turn, draw(root.TileArt, { t, uid: UID, turn, detail: "full", tints: allPainted(t) })])),
  sueltas: () => BASE_TILES.map((t) => [t.id, draw(TileSvg, { t, uid: UID, size: 96, label: "Loseta " + t.id })]),
  "por-defecto": () =>
    BASE_TILES.flatMap((t) => [
      [t.id + "/TileArt", draw(TileArt, { t, uid: UID })],
      [t.id + "/TileSvg", draw(TileSvg, { t, uid: UID })],
      ...AUTO_SIZES.map((size) => [t.id + "/TileSvg/" + size, draw(TileSvg, { t, uid: UID, size })]),
    ]),
  reverso: () => [
    ["TOWER", TOWER],
    ["TileBack", draw(TileBack)],
    ...[34, 96].map((size) => ["TileBack/" + size, draw(TileBack, { size })]),
  ],
};
const result = { version, savedVersion: saved["react-dom"], blocks: {} };
for (const [name, build] of Object.entries(blocks)) {
  const different = [];
  let count = 0;
  for (const [key, text] of build()) {
    count++;
    if (saved[name]?.[key] !== sha256(text)) different.push(key);
  }
  result.blocks[name] = { count, saved: Object.keys(saved[name] ?? {}).length, different };
}

// La raíz es la unión de las subrutas (sin TOWER): cada nombre que comparte con
// una subruta tiene que ser el mismo valor, no una copia
const doors = { "losetario/TileArt": artDoor, "losetario/TileBack": backDoor, "losetario/tiles": tilesDoor, "losetario/spots": spotsDoor, "losetario/fields": fieldsDoor, "losetario/palette": paletteDoor };
result.root = { names: Object.keys(root).length, missing: [], different: [] };
for (const [door, module] of Object.entries(doors))
  for (const name of Object.keys(module)) {
    if (name === "TOWER") continue;
    if (!(name in root)) result.root.missing.push(door + ":" + name);
    else if (root[name] !== module[name]) result.root.different.push(door + ":" + name);
  }

// (h) cada primer ejemplo, contra TileSvg dibujado a mano con los mismos props
const { cssVariables, DAY, tileById } = root;
result.firstTiles = [];
for (const { file, compiled, label } of ${JSON.stringify(firstTiles)}) {
  const { default: FirstTile } = await import("./" + compiled);
  const out = draw(FirstTile);
  const svg = draw(TileSvg, { t: tileById("D"), uid: "d", size: 160, label });
  result.firstTiles.push({ file, ok: label !== null && out.startsWith("<style>") && out.includes(cssVariables(DAY)) && out.endsWith(svg) });
}
console.log(JSON.stringify(result));
`,
  );
  for (const { file, ok } of markup.firstTiles) check(ok, `examples/${file}, compilado e instalado, dibuja su estilo y lo mismo que TileSvg con sus props`);
  check(markup.version === markup.savedVersion, `react-dom instalado (${markup.version}) es el de las huellas (${markup.savedVersion})`);
  const EXPECTED = { losetas: 288, pintadas: 96, sueltas: 24, "por-defecto": 192, reverso: 4 };
  for (const [name, expected] of Object.entries(EXPECTED)) {
    const block = markup.blocks[name];
    check(block.count === expected && block.saved === expected, `«${name}»: se dibujaron ${block.count} marcados y hay ${block.saved} huellas guardadas (deben ser ${expected})`);
    check(block.different.length === 0, `«${name}»: las huellas son las guardadas${block.different.length ? `; distintas: ${block.different.join(", ")}` : ""}`);
  }
  check(markup.root.names > 0 && markup.root.missing.length === 0 && markup.root.different.length === 0, `la raíz losetario carga (${markup.root.names} nombres) y entrega los mismos valores que cada subruta${markup.root.missing.length ? `; le faltan: ${markup.root.missing.join(", ")}` : ""}${markup.root.different.length ? `; distintos: ${markup.root.different.join(", ")}` : ""}`);

  // (b) sin React: lo que no dibuja tiene que cargar igual
  const withoutReact = freshDir("sin-react");
  npmInstall(withoutReact, [tgz]);
  const bare = runIn(
    withoutReact,
    `
const result = {};
try { import.meta.resolve("react"); result.react = "instalado"; } catch { result.react = "ausente"; }
for (const door of ["losetario/tiles", "losetario/spots", "losetario/fields", "losetario/palette"]) {
  try { result[door] = Object.keys(await import(door)).length; } catch (error) { result[door] = "error: " + error.message; }
}
console.log(JSON.stringify(result));
`,
  );
  check(bare.react === "ausente", "en la carpeta sin React, react de verdad no está instalado");
  for (const door of ["losetario/tiles", "losetario/spots", "losetario/fields", "losetario/palette"])
    check(typeof bare[door] === "number" && bare[door] > 0, `sin React carga ${door} (${bare[door]} nombres)`);
} catch (error) {
  failures.push(String(error?.message ?? error));
  console.error(error);
} finally {
  for (const dir of temporaries) rmSync(dir, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\nLa prueba de humo falló en ${failures.length} punto(s).`);
  process.exit(1);
}
console.log("\nPrueba de humo OK.");
