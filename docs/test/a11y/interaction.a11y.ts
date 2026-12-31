// La guía «Girar y hacer clic» en el navegador: el botón gira, el clic elige
// y el teclado también.
import { expect, test } from "@playwright/test";

// Los ejemplos se despiertan al entrar en pantalla (client:visible): primero
// se llega hasta ellos y después se espera a que React los tome.
async function alive(page: import("@playwright/test").Page, inside: string) {
  await page.locator(inside).scrollIntoViewIfNeeded();
  await expect(page.locator(`astro-island[ssr]:has(${inside})`)).toHaveCount(0);
}

test("girar: el botón gira la loseta y el nombre cambia con ella", async ({ page }) => {
  await page.goto("guides/interaction/");
  const tile = page.locator(".girar svg[role=img]");
  await expect(tile).toHaveAttribute("aria-label", "Norte: ciudad. Este: camino. Sur: campo. Oeste: camino.");
  await alive(page, ".girar");
  const button = page.getByRole("button", { name: "Girar 90° a la derecha" });
  await button.click();
  await expect(tile).toHaveAttribute("aria-label", "Norte: camino. Este: ciudad. Sur: camino. Oeste: campo.");
  // Cuatro giros vuelven al principio.
  for (let i = 0; i < 3; i++) await button.click();
  await expect(tile).toHaveAttribute("aria-label", "Norte: ciudad. Este: camino. Sur: campo. Oeste: camino.");
});

test("elegir: un clic dice la casilla y lo que hay ahí, y lo resalta", async ({ page }) => {
  await page.goto("guides/interaction/");
  const board = page.locator("svg.elegir");
  await alive(page, "svg.elegir");
  const status = page.locator("svg.elegir + p[role=status]");
  await expect(status).toContainText("Haz clic en una loseta");
  // El centro de la casilla (2, 2): la loseta L, donde se cruzan sus caminos.
  const box = (await board.boundingBox())!;
  await page.mouse.click(box.x + (box.width * 150) / 304, box.y + (box.height * 150) / 204);
  await expect(status).toContainText("Casilla (2, 2): loseta L girada 0°");
  // Ahí está la plaza del cruce: el texto avisa que es algo construido.
  await expect(status).toContainText("Sobre algo construido. Debajo hay");
  await expect(board.locator("path[fill-opacity]")).toHaveCount(1);
  // Un punto de puro camino, más abajo en la misma loseta: sin aviso.
  await page.mouse.click(box.x + (box.width * 150) / 304, box.y + (box.height * 185) / 204);
  await expect(status).toContainText("Ahí hay un camino (R3)");
});

test("elegir: con el teclado se llega a una casilla y Enter la elige", async ({ page }) => {
  await page.goto("guides/interaction/");
  await alive(page, "svg.elegir");
  const cell = page.getByRole("button", { name: "Casilla (3, 1): loseta V girada 180°" });
  await cell.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("svg.elegir + p[role=status]")).toContainText("Casilla (3, 1): loseta V girada 180°");
});

test("en inglés: el botón gira y el texto sale en inglés", async ({ page }) => {
  await page.goto("en/guides/interaction/");
  const tile = page.locator(".girar svg[role=img]");
  await expect(tile).toHaveAttribute("aria-label", "North: city. East: road. South: field. West: road.");
  await alive(page, ".girar");
  await page.getByRole("button", { name: /^Turn 90°/ }).click();
  await expect(tile).toHaveAttribute("aria-label", "North: road. East: city. South: road. West: field.");
});
