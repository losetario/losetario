// Las pruebas en el navegador: axe sobre el sitio ya construido.
//
//   pnpm --filter losetario-docs build
//   pnpm --filter losetario-docs test:a11y
//
// Sirve dist/ con `astro preview` en un puerto propio, para no chocar con un
// `astro dev` que esté corriendo.
import { defineConfig, devices } from "@playwright/test";

const PORT = 4329;

export default defineConfig({
  testDir: "./test/a11y",
  testMatch: "**/*.a11y.ts",
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}/losetario/` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/losetario/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
