// Barre el código del paquete con la misma lista que el tarball.
//
//   packages/tiles/src/      ─┐
//   packages/tiles/tools/    ─┼─► sweepFolder (tarball.mjs) ──► ¿una ruta de una máquina?
//   packages/tiles/test/     ─┤                                ├─► ¿un correo?
//   packages/tiles/scripts/  ─┘                                ├─► ¿un scope que package.json no declara?
//                                                              └─► ¿algo de LOSETARIO_NOMBRES_PROHIBIDOS?
//
// El tarball ya se barre al empaquetar, pero tools/ y las pruebas no viajan
// en él, y en un repo público se leen igual. Esto los cubre.
//
//   node scripts/sweep.mjs
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { forbiddenPatterns, sweepFolder } from "./tarball.mjs";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const FOLDERS = ["src", "tools", "test", "scripts"];

// Lo que parece un scope y no lo es. Cada caso, con dónde está:
//   @import/i.test   una regla de CSS seguida de la bandera de una expresión
//                    regular, en src/markup-consumer.fixture.ts
const NOT_A_SCOPE = new Set(["@import/i.test"]);
const SCOPE_LABEL = "nombre de paquete con scope que package.json no declara";
const patterns = forbiddenPatterns().map(([label, pattern, counts = () => true]) =>
  label === SCOPE_LABEL ? [label, pattern, (found) => !NOT_A_SCOPE.has(found.toLowerCase()) && counts(found)] : [label, pattern, counts],
);

const problems = FOLDERS.flatMap((folder) => sweepFolder(join(PACKAGE_DIR, folder), PACKAGE_DIR, patterns));
if (problems.length) {
  console.error(`El código del paquete no pasa el barrido:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
const extra = forbiddenPatterns().length - 3;
console.log(`Barrido OK: ${FOLDERS.join("/, ")}/ sin rutas, correos ni nombres con scope${extra ? ` ni los ${extra} nombres de LOSETARIO_NOMBRES_PROHIBIDOS` : " (LOSETARIO_NOMBRES_PROHIBIDOS no vino: solo se buscó lo genérico)"}.`);
