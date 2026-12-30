// Revisa que el .tgz traiga exactamente lo que dice test/tarball-allowlist.txt:
// ni un archivo de más (una prueba, tools/, un .env olvidado) ni uno de menos.
//
//   npm pack ──► losetario-<versión>.tgz ──► tar -tzf ──► lista ordenada
//                                                            │
//                         test/tarball-allowlist.txt ──► ¿igual? ──► sí: listo
//                                                                    no: falla y dice qué sobra y qué falta
//
// Además mira que cada destino de "exports" esté dentro del tarball, y barre
// el contenido de cada archivo (mapas incluidos, con el código fuente que
// llevan adentro) buscando lo que no debe salir nunca:
//
//   archivo del tarball ──► ¿una ruta de una máquina?     (la carpeta de un usuario en macOS, Linux o Windows)
//                       ├─► ¿un correo?
//                       ├─► ¿un nombre de paquete con scope (como @types/react)?
//                       │     solo valen los que package.json declara como
//                       │     dependencia (las de desarrollo, como @types/react);
//                       │     cualquier otro es un nombre interno que se coló
//                       └─► ¿algo de LOSETARIO_NOMBRES_PROHIBIDOS?
//
// LOSETARIO_NOMBRES_PROHIBIDOS es opcional: palabras separadas por coma, sin
// distinguir mayúsculas (por ejemplo, nombres de otros proyectos tuyos que no
// quieres ver en npm). Va por variable de entorno para no escribirlas aquí.
//
// Se corre después de `pnpm pack:tgz`. Si agregaste un archivo a propósito,
// actualiza la lista a mano y revisa el diff: es la última puerta antes de npm.
//
//   node scripts/tarball.mjs [ruta/al.tgz]   (sin ruta, el que deja npm pack aquí)
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

/** El nombre del .tgz que deja npm pack junto al package.json. */
export const tarballPath = () => `${PACKAGE_DIR}${pkg.name}-${pkg.version}.tgz`;

/** Los archivos del tarball, sin el prefijo package/, en orden de código (como LC_ALL=C sort). */
export function tarballFiles(tgz = tarballPath()) {
  if (!existsSync(tgz)) throw new Error(`No está el tarball ${tgz}. Corre primero: pnpm pack:tgz`);
  const listed = execFileSync("tar", ["-tzf", tgz], { encoding: "utf8" });
  return listed
    .split("\n")
    // Una carpeta suelta (package/dist/) no es un archivo: algunos tar las listan, npm no
    .filter((line) => line && !line.endsWith("/"))
    .map((line) => line.replace(/^package\//, ""))
    .sort();
}

/** Los paquetes que package.json nombra como dependencia, de cualquier tipo. */
const DECLARED = new Set(
  ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "peerDependenciesMeta"].flatMap((field) => Object.keys(pkg[field] ?? {})).map((name) => name.toLowerCase()),
);

/**
 * Lo que no puede aparecer en ningún archivo del tarball: [qué es, patrón, y
 * opcionalmente un filtro que dice si lo encontrado cuenta como problema].
 */
export function forbiddenPatterns(extra = process.env.LOSETARIO_NOMBRES_PROHIBIDOS ?? "") {
  const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [
    ["ruta de una máquina", /(?:\/(?:Users|home)\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\)/],
    ["correo", /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
    ["nombre de paquete con scope que package.json no declara", /@[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*/gi, (found) => !DECLARED.has(found.toLowerCase())],
    ...extra
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean)
      .map((word) => ["nombre prohibido (LOSETARIO_NOMBRES_PROHIBIDOS)", new RegExp(escape(word), "i")]),
  ];
}

/**
 * Barre cada archivo de una carpeta (y sus subcarpetas) con los patrones
 * prohibidos. `base` es desde dónde se escribe el nombre en el mensaje.
 * Lo usan el barrido del tarball y el del árbol (scripts/sweep.mjs).
 */
export function sweepFolder(folder, base = folder, patterns = forbiddenPatterns()) {
  const problems = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        const text = readFileSync(path, "utf8");
        const name = relative(base, path);
        for (const [label, pattern, counts = () => true] of patterns) {
          const global = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
          const found = [...text.matchAll(global)].find((match) => counts(match[0]));
          // No se muestra lo encontrado entero: puede ser justo lo que no debe salir
          if (found) problems.push(`trae ${label} en ${name} (posición ${found.index})`);
        }
      }
    }
  };
  walk(folder);
  return problems;
}

/** Desempaqueta el tarball aparte y devuelve, por archivo, cada patrón prohibido que aparece. */
export function forbiddenContent(tgz = tarballPath(), patterns = forbiddenPatterns()) {
  const dir = mkdtempSync(join(tmpdir(), "losetario-barrido-"));
  try {
    execFileSync("tar", ["-xzf", tgz, "-C", dir]);
    return sweepFolder(dir, join(dir, "package"), patterns);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Compara el tarball con la lista permitida. Devuelve los problemas; vacío si está bien. */
export function checkTarball(tgz = tarballPath()) {
  const files = tarballFiles(tgz);
  const allowed = readFileSync(new URL("../test/tarball-allowlist.txt", import.meta.url), "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .sort();
  const inTarball = new Set(files);
  const inList = new Set(allowed);
  const problems = [
    ...files.filter((file) => !inList.has(file)).map((file) => `sobra (no está en la lista): ${file}`),
    ...allowed.filter((file) => !inTarball.has(file)).map((file) => `falta (está en la lista): ${file}`),
    ...files.filter((file) => /\.test\.|\.test-d\.|\.fixture\.|^tools\/|^src\//.test(file)).map((file) => `no debería salir nunca: ${file}`),
  ];
  // Cada destino de exports, tipos incluidos, tiene que venir en el tarball
  for (const [door, target] of Object.entries(pkg.exports)) {
    const targets = typeof target === "string" ? [target] : Object.values(target);
    for (const path of targets) if (!inTarball.has(path.replace(/^\.\//, ""))) problems.push(`exports["${door}"] apunta a algo que no viene: ${path}`);
  }
  problems.push(...forbiddenContent(tgz));
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tgz = process.argv[2] ?? tarballPath();
  const problems = checkTarball(tgz);
  if (problems.length) {
    console.error(`El tarball ${tgz} no pasa:\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  const extra = forbiddenPatterns().length - 3;
  console.log(`Tarball OK: ${tarballFiles(tgz).length} archivos, los mismos de la lista, sin rutas, correos ni nombres con scope${extra ? ` ni los ${extra} nombres de LOSETARIO_NOMBRES_PROHIBIDOS` : " (LOSETARIO_NOMBRES_PROHIBIDOS no vino: solo se buscó lo genérico)"}.`);
}
