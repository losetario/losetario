// Las pruebas de docs/test. Las de axe (test/a11y, *.a11y.ts) las corre
// Playwright, no vitest.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
