// Los .md de la raíz del repositorio, leídos en el build.
//
// import.meta.glob con nombres fijos: si un archivo no existe, no falla el
// import, solo no aparece en la lista. Así cada página decide qué hacer
// cuando falta su fuente (avisar, o detener el build si es PROVENANCE.md).
//
//   docs/src/components/project/files.ts  →  ../../../../  es la raíz
import type { MarkdownInstance } from "astro";

type MarkdownModule = MarkdownInstance<Record<string, unknown>>;

const modules = import.meta.glob<MarkdownModule>([
  "../../../../PROVENANCE.md",
  "../../../../TRADEMARKS.md",
  "../../../../NOTICE.md",
  "../../../../SECURITY.md",
  "../../../../CONTRIBUTING.md",
  "../../../../CHANGELOG.md",
]);

export type RootFile = "PROVENANCE.md" | "TRADEMARKS.md" | "NOTICE.md" | "SECURITY.md" | "CONTRIBUTING.md" | "CHANGELOG.md";

/** El módulo del archivo, o null si no existe todavía. */
export async function loadRootFile(file: RootFile): Promise<MarkdownModule | null> {
  const load = modules[`../../../../${file}`];
  return load ? await load() : null;
}
