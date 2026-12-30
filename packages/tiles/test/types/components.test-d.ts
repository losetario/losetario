// Las props públicas de TileArt, TileSvg y TileBack, tal como las ve quien
// instala el paquete (los .d.ts de dist/, por el nombre «losetario»).
//
// Si una prop cambia de nombre, se vuelve obligatoria o acepta otra cosa, una
// de estas líneas deja de compilar y `pnpm test:types` falla.
import type { ComponentProps, JSX } from "react";
import { describe, expectTypeOf, it } from "vitest";
import { TileArt, TileSvg, type FieldTint, type TileDetail, type TileHouses } from "losetario/TileArt";
import { TileBack } from "losetario/TileBack";
import { tileById, type BaseTile, type Turn } from "losetario/tiles";

const t = tileById("A");

describe("TileArt", () => {
  type Props = ComponentProps<typeof TileArt>;

  it("pide la loseta y el uid; lo demás es opcional", () => {
    expectTypeOf<Props>().toEqualTypeOf<{
      t: BaseTile;
      turn?: Turn;
      uid: string;
      tints?: readonly FieldTint[];
      detail?: TileDetail;
      houses?: TileHouses;
    }>();
    expectTypeOf(TileArt).returns.toEqualTypeOf<JSX.Element>();
  });

  it("rechaza lo que no calza", () => {
    // @ts-expect-error: falta uid
    TileArt({ t });
    // @ts-expect-error: un giro que no es 0, 90, 180 ni 270
    TileArt({ t, uid: "1", turn: 45 });
    // @ts-expect-error: un detalle que no existe
    TileArt({ t, uid: "1", detail: "huge" });
    // @ts-expect-error: houses es "town" o "village"
    TileArt({ t, uid: "1", houses: "city" });
    // @ts-expect-error: un campo pintado necesita label y fill
    TileArt({ t, uid: "1", tints: [{ label: "F1" }] });
  });
});

describe("TileSvg", () => {
  type Props = ComponentProps<typeof TileSvg>;

  it("es TileArt con tamaño y nombre accesible", () => {
    expectTypeOf<Props>().toEqualTypeOf<{
      t: BaseTile;
      turn?: Turn;
      size?: number;
      uid: string;
      label?: string;
      detail?: TileDetail;
      houses?: TileHouses;
    }>();
    expectTypeOf(TileSvg).returns.toEqualTypeOf<JSX.Element>();
  });

  it("rechaza lo que no calza", () => {
    // @ts-expect-error: el tamaño es un número
    TileSvg({ t, uid: "1", size: "96px" });
    // @ts-expect-error: TileSvg no recibe tints
    TileSvg({ t, uid: "1", tints: [] });
  });
});

describe("TileBack", () => {
  it("solo recibe size, opcional", () => {
    expectTypeOf<ComponentProps<typeof TileBack>>().toEqualTypeOf<{ size?: number }>();
    expectTypeOf(TileBack).returns.toEqualTypeOf<JSX.Element>();
    // @ts-expect-error: el tamaño es un número
    TileBack({ size: "34" });
  });
});
