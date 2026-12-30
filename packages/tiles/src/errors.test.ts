import { describe, expect, it } from "vitest";
import * as root from "./index";
import * as tilesDoor from "./entries/tiles";
import { ERRORS_URL, errorUrl, TilesError, type TilesErrorCode } from "./errors";
import { fieldPath } from "./fields";
import { inlineColors } from "./palette";
import { layoutOf, tileById, type TileId } from "./tiles";

// Los errores que ve quien usa el paquete. Lo que se promete es el código y la
// dirección de su página; el texto del mensaje puede cambiar.
//
//   tileById("Z")                 ─┐
//   layoutOf("Z", 0)               ├─►  TilesError  code "unknown-tile"
//   fieldPath("Z", "F1")          ─┘
//   fieldPath("D", "F9")          ───►  TilesError  code "unknown-field"
//   inlineColors("var(--tg-x)")   ───►  TilesError  code "missing-color"

const CODES: readonly TilesErrorCode[] = ["unknown-tile", "unknown-field", "missing-color"];

/** Lo que lanzó `run`, o falla la prueba si no lanzó nada. */
function caught(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("no lanzó nada");
}

/** Revisa que sea un TilesError de ese código, con su nombre y su dirección al final. */
function expectTilesError(error: unknown, code: TilesErrorCode) {
  expect(error).toBeInstanceOf(TilesError);
  expect(error).toBeInstanceOf(Error);
  const tilesError = error as TilesError;
  expect(tilesError.code).toBe(code);
  expect(tilesError.name).toBe("TilesError");
  expect(tilesError.message.endsWith(` https://losetario.github.io/losetario/en/reference/errors/${code}/`), tilesError.message).toBe(true);
}

describe("TilesError", () => {
  it.each(CODES)("%s trae su código, su nombre y la dirección de su página", (code) => {
    const error = new TilesError(code, "Something went wrong.");
    expectTilesError(error, code);
    expect(error.message).toBe(`Something went wrong. ${ERRORS_URL}${code}/`);
    expect(errorUrl(code)).toBe(`https://losetario.github.io/losetario/en/reference/errors/${code}/`);
    // Se lee como cualquier error: "TilesError: Something went wrong. https://…"
    expect(String(error)).toBe(`TilesError: ${error.message}`);
    expect(error.stack).toContain("TilesError");
  });

  it("las direcciones van bajo /en/, una carpeta por código, sin repetirse", () => {
    const urls = CODES.map(errorUrl);
    expect(new Set(urls).size).toBe(CODES.length);
    for (const url of urls) expect(url).toMatch(/^https:\/\/losetario\.github\.io\/losetario\/en\/reference\/errors\/[a-z-]+\/$/);
  });

  it("es la misma clase por la raíz, por ./tiles y por su archivo (instanceof funciona venga de donde venga)", () => {
    expect(root.TilesError).toBe(TilesError);
    expect(tilesDoor.TilesError).toBe(TilesError);
  });
});

describe("cada código se dispara de verdad desde la función pública que le toca", () => {
  it("unknown-tile: tileById con una letra que no existe (antes devolvía undefined)", () => {
    for (const odd of ["Z", "", "TS", "d", "AA", "Y", "toString"]) {
      const error = caught(() => tileById(odd as TileId));
      expectTilesError(error, "unknown-tile");
      // el mensaje nombra la letra
      expect((error as Error).message, odd).toContain(`"${odd}"`);
    }
    // Lo que no es texto se nombra por su tipo
    expect((caught(() => tileById(undefined as unknown as TileId)) as Error).message).toContain('"undefined"');
    expect((caught(() => tileById(7 as unknown as TileId)) as Error).message).toContain('"number"');
    // Y con una letra buena sigue dando la loseta de siempre
    expect(tileById("D").id).toBe("D");
  });

  it("unknown-tile: layoutOf y fieldPath con una letra que no existe", () => {
    expectTilesError(caught(() => layoutOf("Z" as TileId, 0)), "unknown-tile");
    expectTilesError(caught(() => fieldPath("Z" as TileId, "F1")), "unknown-tile");
  });

  it("unknown-field: fieldPath con un campo que la loseta no tiene", () => {
    const error = caught(() => fieldPath("D", "F9"));
    expectTilesError(error, "unknown-field");
    expect((error as Error).message).toContain("F9");
  });

  it("missing-color: inlineColors con una variable que la tabla no trae", () => {
    const error = caught(() => inlineColors('<rect fill="var(--tg-nuevo)"/>'));
    expectTilesError(error, "missing-color");
    expect((error as Error).message).toContain("--tg-nuevo");
  });
});
