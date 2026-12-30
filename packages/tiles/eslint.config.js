// ESLint para una librería: las reglas recomendadas de JavaScript y de
// typescript-eslint. Sin Prettier: el formato no se discute aquí.
//
// src/ y tools/ son espejo del código donde nació el paquete: aquí no se
// reescriben para darle el gusto al linter. Por eso hay dos ajustes, y nada más:
//
//   1. Un nombre que empieza con _ se deja sin usar a propósito (por ejemplo,
//      para sacar una clave al desarmar un objeto: `({ name: _name, ...resto })`).
//   2. no-useless-assignment queda apagada solo en tools/: tools/raster.ts
//      inicializa una variable que el ciclo pisa enseguida. Es inofensivo, y
//      tools/ no sale en el paquete. Cuando se toque ese archivo en el origen,
//      se arregla allá y esta excepción se borra.
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/", "node_modules/", "*.tgz"] },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["tools/**/*.ts"],
    rules: { "no-useless-assignment": "off" },
  },
  {
    // Los scripts del paquete corren en Node
    files: ["scripts/**/*.mjs", "*.js"],
    languageOptions: { globals: globals.node },
  },
);
