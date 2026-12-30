import { defineConfig } from "vitest/config";

// Los dibujos se prueban como texto SVG: sin DOM ni red.
//
// El plazo de las pruebas lentas (las que vuelven a medir el dibujo) no va
// aquí: lo declara cada una con allowSlowTests (src/slow.fixture.ts). Para
// las demás, 20 s, el mismo plazo con que se escribieron.
//
// tools/ guarda las herramientas que miden el dibujo (no salen por ninguna
// puerta del paquete) y sus pruebas. El patrón es tools/**/*.test.ts: con
// tools/** a secas, vitest tomaría las herramientas mismas por pruebas
// ("No test suite found").
//
// Las pruebas de tipos (test/types/*.test-d.ts) corren aparte, con
// `pnpm test:types`: leen los .d.ts de dist/ como los vería quien instala el
// paquete, así que primero hay que armarlo.

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tools/**/*.test.ts"],
    testTimeout: 20_000,
    // Cobertura (pnpm test:coverage, lo corre el CI). El umbral es lo medido el
    // día en que se agregó (2026-12-30: 98,7 / 95,2 / 99,5 / 99,8), redondeado
    // hacia abajo: sirve para que no baje, no para perseguir el 100.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "src/**/*.tsx", "tools/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.fixture.ts", "src/baked.ts"],
      reporter: ["text-summary"],
      thresholds: { statements: 98, branches: 94, functions: 99, lines: 99 },
    },
    typecheck: {
      include: ["test/types/**/*.test-d.ts"],
      tsconfig: "./test/types/tsconfig.json",
    },
  },
});
