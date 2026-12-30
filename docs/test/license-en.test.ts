// La página de Licencia en inglés trae un resumen de NOTICE.md escrito a mano.
// Esta prueba lo ata al aviso: cada dato que pesa (fechas, copyright,
// secciones de LICENSE, la proporción de la caja, «solo esa versión») tiene
// que estar en los dos. Si NOTICE.md cambia uno y el resumen no, queda rojo.
//
//   NOTICE.md (es) ──┐
//                    ├─► mismo dato en los dos, o falla
//   license.mdx (en) ┘
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const NOTICE = readFileSync(new URL("../../NOTICE.md", import.meta.url), "utf8");
const PAGE = readFileSync(new URL("../src/content/docs/en/project/license.mdx", import.meta.url), "utf8");

// El resumen es lo que va entre «## Credits and notices» y el <RootDoc>.
const summary = PAGE.slice(PAGE.indexOf("## Credits and notices"), PAGE.indexOf("<RootDoc"));

// [dato en NOTICE.md, el mismo dato en el resumen en inglés]
const FACTS: [string, string][] = [
  ["`GPL-3.0-only`", "`GPL-3.0-only`"],
  ["**y solo esa versión**", "only that version"],
  ["secciones 15 a 17", "sections 15 to 17"],
  ["secciones 4 a 6", "sections 4 to 6"],
  ["La decidimos el 2026-12-29", "We decided on it on 2026-12-29"],
  ["el 2026-12-30: son iguales", "on 2026-12-30: they are identical"],
  ["Comprobado el 2026-12-29", "Checked on 2026-12-29"],
  ["(comprobado el 2026-12-30)", "(checked on 2026-12-30)"],
  ["proporción 76:96", "76:96 ratio"],
  ["`LAB_LAYOUT`", "`LAB_LAYOUT`"],
  ["`LAB_LETTER`", "`LAB_LETTER`"],
  ["24 tipos", "24 tile types"],
  ["25 celdas", "25 cells"],
  ["David Escribano García", "David Escribano García"],
  ["https://github.com/DavidEGx/carcassonne-lab", "https://github.com/DavidEGx/carcassonne-lab"],
  ["`mulberry32`", "`mulberry32`"],
  ["FNV-1a de 32 bits", "32-bit FNV-1a"],
  ["Hans im Glück", "Hans im Glück"],
  ["su fecha y su medio no constan", "its date and its medium are not on record"],
  ["una comunicación informal", "an informal communication"],
  ["No hay registro escrito de ella", "There is no written record of it"],
  ["No es una autorización documentada", "It is not a documented authorization"],
  ["Ningún abogado revisó", "No lawyer has reviewed"],
];

describe("Licencia en inglés: el resumen calza con NOTICE.md", () => {
  it("el resumen existe y va antes del aviso completo", () => {
    expect(summary.length).toBeGreaterThan(500);
    expect(PAGE).toContain('<RootDoc file="NOTICE.md"');
  });

  it("la línea de copyright es la misma en los dos", () => {
    const line = NOTICE.match(/^Copyright © [^,\n]+/m)?.[0];
    expect(line).toBeTruthy();
    expect(summary).toContain(line!);
  });

  it.each(FACTS)("NOTICE.md dice «%s» y el resumen «%s»", (es, en) => {
    expect(NOTICE.replace(/\s+/g, " ")).toContain(es);
    expect(summary.replace(/\s+/g, " ")).toContain(en);
  });

  it("ninguno de los dos habla de «or later» / «o posterior»", () => {
    expect(summary).not.toMatch(/or-later|or later version applies/i);
    expect(NOTICE).not.toMatch(/or-later|o posterior/i);
  });

  it("el resumen no trae fechas que NOTICE.md no tenga", () => {
    const dates = (text: string) => new Set(text.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? []);
    const inNotice = dates(NOTICE);
    expect([...dates(summary)].filter((d) => !inNotice.has(d))).toEqual([]);
  });
});
