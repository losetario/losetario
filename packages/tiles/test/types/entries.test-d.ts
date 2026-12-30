// Cada tipo y cada valor que sale por cada puerta del paquete, leído desde
// dist/ por el nombre «losetario». La lista de valores es la misma de
// src/exports.test.ts; aquí se agregan los tipos, que esa prueba no puede ver
// porque no existen al correr.
//
//   losetario            todo lo de abajo menos TOWER, más fieldLabels, tileUid, tintPathOf, usableTints
//   losetario/TileArt    TileArt, TileSvg, detailFor, MINI_BELOW_PX, MICRO_BELOW_PX · FieldTint, TileDetail, TileHouses
//   losetario/TileBack   TileBack, TOWER
//   losetario/tiles      BASE_TILES, tileById, TURNS, … · BaseTile, Edge, TileId, Turn
//   losetario/spots      anchorOf, labelAt, figureBox, … · Anchor, Cls, FigurePose, MeeplePose
//   losetario/fields     fieldPath
//   losetario/palette    DAY, NIGHT, cssVariables, inlineColors · TileColor
import { describe, expectTypeOf, it } from "vitest";
import * as root from "losetario";
import * as tileArt from "losetario/TileArt";
import * as tileBack from "losetario/TileBack";
import * as tiles from "losetario/tiles";
import * as spots from "losetario/spots";
import * as fields from "losetario/fields";
import * as palette from "losetario/palette";
import type { FieldTint, TileDetail, TileHouses } from "losetario/TileArt";
import type { BaseTile, Edge, TileId, Turn } from "losetario/tiles";
import type { Anchor, Cls, FigurePose, MeeplePose } from "losetario/spots";
import type { TileColor } from "losetario/palette";
import type * as Root from "losetario";

describe("losetario/TileArt", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof tileArt>().toEqualTypeOf<"detailFor" | "MICRO_BELOW_PX" | "MINI_BELOW_PX" | "TileArt" | "TileSvg">();
    expectTypeOf<typeof tileArt.MINI_BELOW_PX>().toEqualTypeOf<72>();
    expectTypeOf<typeof tileArt.MICRO_BELOW_PX>().toEqualTypeOf<56>();
    expectTypeOf(tileArt.detailFor).toEqualTypeOf<(px: number) => TileDetail>();
  });

  it("tipos", () => {
    expectTypeOf<FieldTint>().toEqualTypeOf<{ label: string; fill: string; play?: boolean }>();
    expectTypeOf<TileDetail>().toEqualTypeOf<"full" | "mini" | "micro">();
    expectTypeOf<TileHouses>().toEqualTypeOf<"town" | "village">();
  });
});

describe("losetario/TileBack", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof tileBack>().toEqualTypeOf<"TileBack" | "TOWER">();
    expectTypeOf(tileBack.TOWER).toBeString();
  });
});

describe("losetario/tiles", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof tiles>().toEqualTypeOf<
      "BASE_TILES" | "fromLab" | "isTileId" | "LAB_LAYOUT" | "LAB_LETTER" | "layoutOf" | "rotateEdges" | "tileById" | "TilesError" | "toTurn" | "TURNS"
    >();
    expectTypeOf(tiles.BASE_TILES).toEqualTypeOf<BaseTile[]>();
    expectTypeOf(tiles.tileById).toEqualTypeOf<(id: TileId) => BaseTile>();
    expectTypeOf(tiles.isTileId).toEqualTypeOf<(v: unknown) => v is TileId>();
    expectTypeOf(tiles.fromLab).returns.toEqualTypeOf<{ id: TileId; turn: Turn } | null>();
    expectTypeOf(tiles.layoutOf).toEqualTypeOf<(id: TileId, turn: Turn) => string[][]>();
    expectTypeOf(tiles.rotateEdges).returns.toEqualTypeOf<[Edge, Edge, Edge, Edge]>();
    expectTypeOf(tiles.toTurn).toEqualTypeOf<(degrees: unknown) => Turn>();
    expectTypeOf(tiles.TURNS).toEqualTypeOf<readonly Turn[]>();
    expectTypeOf(tiles.LAB_LAYOUT).toEqualTypeOf<string[]>();
    expectTypeOf(tiles.LAB_LETTER).toBeString();
    expectTypeOf<InstanceType<typeof tiles.TilesError>>().toExtend<Error>();
    expectTypeOf<InstanceType<typeof tiles.TilesError>["code"]>().toEqualTypeOf<"unknown-tile" | "unknown-field" | "missing-color">();
  });

  it("tipos", () => {
    expectTypeOf<Turn>().toEqualTypeOf<0 | 90 | 180 | 270>();
    expectTypeOf<Edge>().toEqualTypeOf<"ciudad" | "camino" | "campo">();
    expectTypeOf<TileId>().toEqualTypeOf<
      "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M" | "N" | "O" | "P" | "Q" | "R" | "S" | "T" | "U" | "V" | "W" | "X"
    >();
    expectTypeOf<BaseTile["id"]>().toEqualTypeOf<TileId>();
    expectTypeOf<BaseTile["count"]>().toEqualTypeOf<number>();
    expectTypeOf<BaseTile["edges"]>().toEqualTypeOf<[Edge, Edge, Edge, Edge]>();
  });

  it("lo interno no sale", () => {
    // @ts-expect-error: Side es interno
    type _Side = import("losetario/tiles").Side;
    // @ts-expect-error: City es interno
    type _City = import("losetario/tiles").City;
    // @ts-expect-error: TilesErrorCode no sale por ninguna puerta (se lee de error.code)
    type _Code = import("losetario/tiles").TilesErrorCode;
  });
});

describe("losetario/spots", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof spots>().toEqualTypeOf<
      | "anchorOf" | "drawnAt" | "elementAt" | "FIGURE_SIZE" | "figureBox" | "figureSize" | "figureSpan" | "holdFor"
      | "labelAt" | "MEEPLE_SIZE" | "meepleBox" | "meepleSize" | "meepleSpan" | "poseOf" | "shapeOf"
    >();
    expectTypeOf(spots.anchorOf).toEqualTypeOf<(id: TileId, turn: Turn, label: string) => Anchor | null>();
    expectTypeOf(spots.labelAt).returns.toEqualTypeOf<string>();
    expectTypeOf(spots.drawnAt).returns.toEqualTypeOf<Cls | null>();
    expectTypeOf(spots.elementAt).returns.toEqualTypeOf<string | null>();
    expectTypeOf(spots.shapeOf).returns.toEqualTypeOf<string | null>();
    expectTypeOf(spots.poseOf).toEqualTypeOf<(label: string) => FigurePose>();
    expectTypeOf(spots.FIGURE_SIZE).toEqualTypeOf<{ readonly min: 26; readonly max: 34 }>();
    expectTypeOf(spots.figureBox).returns.toEqualTypeOf<{ x: number; y: number; width: number; height: number }>();
    expectTypeOf(spots.figureSpan).returns.toEqualTypeOf<readonly [width: number, height: number]>();
    expectTypeOf(spots.figureSize).toEqualTypeOf<(r: number, pose: FigurePose) => number>();
    expectTypeOf(spots.holdFor).toEqualTypeOf<(size: number, pose: FigurePose) => number>();
    // Los alias meeple* son el mismo valor que figure*
    expectTypeOf(spots.MEEPLE_SIZE).toEqualTypeOf(spots.FIGURE_SIZE);
    expectTypeOf(spots.meepleBox).toEqualTypeOf(spots.figureBox);
    expectTypeOf(spots.meepleSize).toEqualTypeOf(spots.figureSize);
    expectTypeOf(spots.meepleSpan).toEqualTypeOf(spots.figureSpan);
  });

  it("tipos", () => {
    expectTypeOf<Anchor>().toEqualTypeOf<{ cx: number; cy: number; r: number }>();
    expectTypeOf<Cls>().toEqualTypeOf<"city" | "road" | "field" | "block">();
    expectTypeOf<FigurePose>().toEqualTypeOf<"standing" | "lying">();
    expectTypeOf<MeeplePose>().toEqualTypeOf<FigurePose>();
  });
});

describe("losetario/fields", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof fields>().toEqualTypeOf<"fieldPath">();
    expectTypeOf(fields.fieldPath).toEqualTypeOf<(tile: TileId, label: string) => string>();
  });
});

describe("losetario/palette", () => {
  it("valores", () => {
    expectTypeOf<keyof typeof palette>().toEqualTypeOf<"cssVariables" | "DAY" | "inlineColors" | "NIGHT">();
    expectTypeOf(palette.NIGHT).toEqualTypeOf<Readonly<Record<TileColor, string>>>();
    expectTypeOf(palette.DAY).toExtend<Readonly<Record<TileColor, string>>>();
    expectTypeOf(palette.cssVariables).toEqualTypeOf<(colors: Readonly<Record<TileColor, string>>) => string>();
    expectTypeOf(palette.inlineColors).toEqualTypeOf<(svg: string, colors?: Readonly<Record<TileColor, string>>) => string>();
  });

  it("tipos", () => {
    expectTypeOf<TileColor>().toEqualTypeOf<keyof typeof palette.DAY>();
    expectTypeOf<"--tg-grass">().toExtend<TileColor>();
  });
});

describe("losetario (la raíz)", () => {
  type SubEntries = keyof typeof tileArt | keyof typeof tiles | keyof typeof spots | keyof typeof fields | keyof typeof palette | "TileBack";

  it("valores: las seis subrutas sin TOWER, más fieldLabels, tileUid, tintPathOf y usableTints", () => {
    expectTypeOf<keyof typeof root>().toEqualTypeOf<SubEntries | "fieldLabels" | "tileUid" | "tintPathOf" | "usableTints">();
    expectTypeOf(root.tileUid).toEqualTypeOf<(uid: string) => string>();
    expectTypeOf(root.fieldLabels).toEqualTypeOf<(t: BaseTile) => ReadonlySet<string>>();
    expectTypeOf(root.usableTints).toEqualTypeOf<(t: BaseTile, tints: readonly FieldTint[]) => readonly FieldTint[]>();
    expectTypeOf(root.tintPathOf).toEqualTypeOf<(t: BaseTile, anyTurn: Turn, label: string) => string | null>();
    // El mismo valor que en su subruta, no otra copia con otro tipo
    expectTypeOf(root.TileArt).toEqualTypeOf(tileArt.TileArt);
    expectTypeOf(root.tileById).toEqualTypeOf(tiles.tileById);
    expectTypeOf(root.anchorOf).toEqualTypeOf(spots.anchorOf);
    expectTypeOf(root.DAY).toEqualTypeOf(palette.DAY);
  });

  it("tipos: todos los de las subrutas", () => {
    expectTypeOf<Root.FieldTint>().toEqualTypeOf<FieldTint>();
    expectTypeOf<Root.TileDetail>().toEqualTypeOf<TileDetail>();
    expectTypeOf<Root.TileHouses>().toEqualTypeOf<TileHouses>();
    expectTypeOf<Root.BaseTile>().toEqualTypeOf<BaseTile>();
    expectTypeOf<Root.Edge>().toEqualTypeOf<Edge>();
    expectTypeOf<Root.TileId>().toEqualTypeOf<TileId>();
    expectTypeOf<Root.Turn>().toEqualTypeOf<Turn>();
    expectTypeOf<Root.Anchor>().toEqualTypeOf<Anchor>();
    expectTypeOf<Root.Cls>().toEqualTypeOf<Cls>();
    expectTypeOf<Root.FigurePose>().toEqualTypeOf<FigurePose>();
    expectTypeOf<Root.MeeplePose>().toEqualTypeOf<MeeplePose>();
    expectTypeOf<Root.TileColor>().toEqualTypeOf<TileColor>();
  });
});
