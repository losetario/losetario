// axe sobre el sitio construido, en claro y en oscuro: Inicio, Empezar,
// Galería, una ficha, una página de Referencia, una de Errores, una Guía y
// Licencia en inglés (el NOTICE.md en español dentro de una página en inglés).
// Después, las mismas y las tablas anchas en un teléfono (390 px).
// Probar va en play.a11y.ts.
import { expect, test } from "@playwright/test";
import { axeViolations } from "./axe";

const PAGES = [
  "",
  "en/",
  "start/",
  "start/first-tile/",
  "gallery/",
  "gallery/d/",
  "reference/tileart/",
  "reference/errors/unknown-tile/",
  "guides/whole-board/",
  "guides/full-game/",
  "guides/interaction/",
  "en/gallery/d/",
  "en/project/license/",
  "en/guides/full-game/",
  "en/guides/interaction/",
  "en/guides/draw-your-figure/",
  "en/reference/tileart/",
  "en/how/anchors/",
  "en/play/",
];

// En un teléfono una tabla ancha se desplaza de lado: tiene que alcanzarse
// con el teclado (scrollable-region-focusable).
const MOBILE_PAGES = [...PAGES, "reference/css-variables/", "reference/root/", "how/measure-once/", "project/provenance/"];

for (const theme of ["light", "dark"] as const) {
  for (const path of PAGES) {
    test(`axe: /${path} (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("starlight-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
  for (const path of MOBILE_PAGES) {
    test(`axe a 390 px: /${path} (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript((t) => localStorage.setItem("starlight-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

// Las dos páginas con más prosa corrida: Las anclas, y De dónde sale el
// dibujo, que es la que más aprieta (muchas palabras cortas: «la J, la K»).
for (const path of ["how/anchors/", "project/provenance/"]) {
  test(`la prosa va en Source Serif 4 a 17 px y la línea ronda los 65 caracteres: /${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const p = page.locator(".sl-markdown-content > p").filter({ hasNotText: "Qué vas a lograr" }).first();
    await expect(p).toHaveCSS("font-size", "17px");
    await expect(p).toHaveCSS("font-family", /^"Source Serif 4"/);
    // Los caracteres de cada línea completa de cada párrafo, con el código y
    // los enlaces incluidos. La última línea de un párrafo no cuenta: es corta
    // porque se acaba el párrafo, no por la medida.
    const perLine = await page.evaluate(() => {
      const counts: number[] = [];
      const range = document.createRange();
      for (const el of document.querySelectorAll(".sl-markdown-content p")) {
        const lines: string[] = [];
        let bottom: number | null = null;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode() as Text | null; t; t = walker.nextNode() as Text | null) {
          for (let i = 0; i < t.length; i++) {
            range.setStart(t, i);
            range.setEnd(t, i + 1);
            const box = range.getBoundingClientRect();
            if (!box.height) continue;
            if (bottom === null || Math.abs(box.bottom - bottom) > 4) {
              lines.push("");
              bottom = box.bottom;
            }
            lines[lines.length - 1] += t.data[i];
          }
        }
        lines.pop();
        for (const line of lines) counts.push(line.replace(/\s+/g, " ").trim().length);
      }
      return counts;
    });
    expect(perLine.length).toBeGreaterThan(10);
    const sorted = [...perLine].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)]!;
    // La línea típica entre 58 y 68 (la medida, en lamina.css). La más larga
    // apunta a 70, con dos de holgura: un renglón de letras angostas («la J,
    // la K») se pasa por una, y el mismo texto no corta igual en macOS que en
    // el Linux del CI (ahí da 71 donde aquí da 70).
    expect(median).toBeGreaterThanOrEqual(58);
    expect(median).toBeLessThanOrEqual(68);
    expect(Math.max(...perLine)).toBeLessThanOrEqual(72);
  });
}
