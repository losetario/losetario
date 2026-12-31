// La guía «Una partida completa» en el navegador: los botones mueven la
// partida y el texto dice cada jugada.
import { expect, test } from "@playwright/test";

const status = (page: import("@playwright/test").Page) => page.locator(".partida [role=status]");
const board = (page: import("@playwright/test").Page) => page.locator(".partida svg.partida-mesa");

test("partida: avanzar, reiniciar y otra partida", async ({ page }) => {
  await page.goto("guides/full-game/");
  await expect(status(page)).toContainText("Jugada 19 de 71");
  // Hasta que React toma la página, un clic no cambia nada.
  await expect(page.locator("astro-island[ssr]:has(.partida)")).toHaveCount(0);

  await page.getByRole("button", { name: "Jugada siguiente" }).click();
  await expect(status(page)).toContainText("Jugada 20 de 71");
  await expect(board(page)).toHaveAttribute("aria-label", "Tablero con 21 losetas");

  await page.getByRole("button", { name: "Reiniciar" }).click();
  await expect(status(page)).toHaveText("La loseta inicial está en la mesa.");
  await expect(page.getByRole("button", { name: "Reiniciar" })).toBeDisabled();

  await page.getByRole("button", { name: "Otra partida" }).click();
  await page.getByRole("button", { name: "Jugada siguiente" }).click();
  await expect(status(page)).toContainText("Jugada 1 de");
});

test("partida: reproducir avanza sola y se puede pausar", async ({ page }) => {
  await page.goto("guides/full-game/");
  await expect(page.locator("astro-island[ssr]:has(.partida)")).toHaveCount(0);
  await page.getByRole("button", { name: "Reproducir" }).click();
  await expect(status(page)).toContainText("Jugada 21 de 71");
  await page.getByRole("button", { name: "Pausar" }).click();
  const paused = await status(page).textContent();
  await page.waitForTimeout(1500);
  expect(await status(page).textContent()).toBe(paused);
});

test("partida: en un teléfono el tablero cabe y se dibuja a su tamaño real", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("guides/full-game/");
  // Antes de que React mida el ancho, el CSS ya lo achica: nunca se sale.
  expect((await board(page).boundingBox())!.width).toBeLessThanOrEqual(390);
  await expect(page.locator("astro-island[ssr]:has(.partida)")).toHaveCount(0);
  // Después, el tablero se dibuja con el ancho medido: casillas de menos de
  // 56 px, que es donde detailFor pasa a "micro".
  await expect.poll(async () => Number(await board(page).getAttribute("width"))).toBeLessThanOrEqual(390);
  const cells = 9;
  expect(Number(await board(page).getAttribute("width")) / cells).toBeLessThan(56);
  // El tablero fijo de más abajo no tiene JavaScript: lo achica el CSS.
  for (const svg of await page.locator("svg.partida-mesa").all()) expect((await svg.boundingBox())!.width).toBeLessThanOrEqual(390);
});
