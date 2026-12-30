// Escribe un valor de la librería como texto, para mostrar lo que devuelve
// un ejemplo de la Referencia. El valor se calcula en el build: lo que se ve
// en la página es lo que el paquete compilado respondió, no un comentario
// escrito a mano.
//
//   show({ cx: 50, cy: 16, r: 11.3 })   →  { cx: 50, cy: 16, r: 11.3 }
//   show(["ciudad", "camino"])          →  ["ciudad", "camino"]
//   show(null)                          →  null
//
// Las listas cortas de valores sueltos van en una línea; lo demás, sangrado.
// Un texto largo (un trazo SVG) se corta al final con «…» y su largo real.

const LIMIT = 72;
const TEXT_LIMIT = 120;

function cut(text: string): string {
  if (text.length <= TEXT_LIMIT) return JSON.stringify(text);
  return `${JSON.stringify(text.slice(0, TEXT_LIMIT) + "…")} /* ${text.length} caracteres */`;
}

function flat(value: unknown): boolean {
  return value === null || typeof value !== "object";
}

function key(name: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function write(value: unknown, depth: number): string {
  const pad = "  ".repeat(depth + 1);
  const end = "  ".repeat(depth);
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  if (typeof value === "string") return cut(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value instanceof Set) return `Set ${write([...value], depth)}`;
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const parts = value.map((item) => write(item, depth + 1));
    const line = `[${parts.join(", ")}]`;
    if (value.every(flat) && line.length <= LIMIT) return line;
    return `[\n${parts.map((p) => pad + p).join(",\n")}\n${end}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    const parts = entries.map(([k, v]) => `${key(k)}: ${write(v, depth + 1)}`);
    const line = `{ ${parts.join(", ")} }`;
    if (entries.every(([, v]) => flat(v)) && line.length <= LIMIT) return line;
    return `{\n${parts.map((p) => pad + p).join(",\n")}\n${end}}`;
  }
  return String(value);
}

/** El valor como texto, listo para un bloque de código. */
export function show(value: unknown): string {
  return write(value, 0);
}
