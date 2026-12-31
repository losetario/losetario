// El área de pruebas en el navegador: axe en claro y en oscuro, el estado que
// trae la URL, el teclado y el nombre que cambia con cada giro.
import { expect, test } from "@playwright/test";
import { axeViolations } from "./axe";

const tile = (page: import("@playwright/test").Page) => page.locator('.play-escenario svg[role="img"]');

// La página llega dibujada desde el servidor y recién después React la toma.
// Hasta ese momento una tecla o un clic no cambian nada. Astro saca el
// atributo `ssr` de la isla cuando ya está viva: se espera eso antes de tocar.
const alive = (page: import("@playwright/test").Page) => expect(page.locator("astro-island[ssr]:has(.play-marco)")).toHaveCount(0);

for (const theme of ["light", "dark"] as const) {
  for (const path of ["play/", "play/?t=R&turn=90&detail=micro&palette=night", "project/provenance/", "project/glossary/"]) {
    test(`axe: /${path} (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("starlight-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

test("play: lee el estado de la URL al cargar", async ({ page }) => {
  await page.goto("play/?t=R&turn=90&palette=night");
  await expect(tile(page)).toHaveAttribute("aria-label", "Ciudad en tres lados, campo al oeste");
  await expect(page.locator(".play-escenario")).toHaveAttribute("data-paleta", "night");
  await expect(page.locator(".play-codigo code")).toContainText("turn={90}");
});

test("play: con el teclado se gira y la URL y el nombre siguen", async ({ page }) => {
  await page.goto("play/");
  await expect(tile(page)).toHaveAttribute("aria-label", "Ciudad al norte, camino de este a oeste");
  await alive(page);
  const zero = page.getByRole("radio", { name: "0°", exact: true });
  await zero.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "90°", exact: true })).toBeChecked();
  await expect(tile(page)).toHaveAttribute("aria-label", "Ciudad al este, camino de norte a sur");
  await expect(page).toHaveURL(/\?turn=90$/);
  await page.getByRole("button", { name: "Girar 90° a la derecha" }).press("Enter");
  await expect(page).toHaveURL(/\?turn=180$/);
  await page.getByLabel("Loseta", { exact: true }).selectOption("X");
  await expect(page).toHaveURL(/\?t=X&turn=180$/);
  await expect(tile(page)).toHaveAttribute("aria-label", "Cruce de cuatro caminos");
});

test("play: copiar el JSX deja el código en el portapapeles", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("play/?t=W");
  await expect(tile(page)).toHaveAttribute("aria-label", /.+/);
  await alive(page);
  await page.getByRole("button", { name: "Copiar JSX" }).click();
  await expect(page.locator(".play-aviso")).toHaveText("Copiado.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('t={tileById("W")}');
});

test("play: el giro se anima 180 ms, y nada si se pidió calma", async ({ page }) => {
  // Se anota cada llamada a element.animate(): no depende de alcanzar a ver
  // la animación antes de que termine.
  await page.addInitScript(() => {
    const calls: number[] = [];
    (window as unknown as { __giros: number[] }).__giros = calls;
    const original = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      calls.push(typeof options === "number" ? options : Number(options?.duration));
      return original.call(this, keyframes, options);
    };
  });
  const giros = () => page.evaluate(() => (window as unknown as { __giros: number[] }).__giros.slice());
  const turn = () => page.getByRole("button", { name: "Girar 90° a la derecha" }).click();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("play/");
  await expect(tile(page)).toHaveAttribute("aria-label", /.+/);
  await alive(page);
  await turn();
  await expect(page).toHaveURL(/\?turn=90$/);
  expect(await giros()).toEqual([180]);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await turn();
  await expect(page).toHaveURL(/\?turn=180$/);
  expect(await giros()).toEqual([180]);
});
