// axe sobre el sitio construido, en claro y en oscuro: Inicio, Empezar,
// Galería, una ficha, una página de Referencia, una de Errores y una Guía.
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
  "en/gallery/d/",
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

test("la prosa va en Lora a 17 px y la línea no pasa de 70 caracteres", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("how/anchors/");
  const p = page.locator(".sl-markdown-content > p").filter({ hasNotText: "Qué vas a lograr" }).first();
  await expect(p).toHaveCSS("font-size", "17px");
  // Cuenta los caracteres de cada línea completa de los párrafos largos.
  const perLine = await page.evaluate(() => {
    const counts: number[] = [];
    for (const el of document.querySelectorAll(".sl-markdown-content > p")) {
      const text = el.firstChild;
      if (!(text instanceof Text) || el.childNodes.length !== 1) continue;
      const range = document.createRange();
      let line: number | null = null;
      let n = 0;
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const top = Math.round(range.getBoundingClientRect().top);
        if (line !== null && top !== line) {
          counts.push(n);
          n = 0;
        }
        line = top;
        n++;
      }
    }
    return counts;
  });
  expect(perLine.length).toBeGreaterThan(3);
  const sorted = [...perLine].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  // 65 a 70 en la línea típica; alguna con palabras cortas puede pasar un poco.
  expect(median).toBeGreaterThanOrEqual(60);
  expect(median).toBeLessThanOrEqual(70);
  expect(Math.max(...perLine)).toBeLessThanOrEqual(75);
});
