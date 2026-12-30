// La raíz del paquete: lo mismo que las seis subrutas juntas, por lista.
//
//   losetario/TileArt      TileArt, TileSvg, detailFor, MINI_BELOW_PX, MICRO_BELOW_PX
//   losetario/TileBack     TileBack                      (TOWER sale solo por /TileBack)
//   losetario/tiles        BASE_TILES, tileById, TURNS, layoutOf, rotateEdges, TilesError…
//   losetario/spots        anchorOf, labelAt, elementAt, figureBox, poseOf…
//   losetario/fields       fieldPath
//   losetario/palette      DAY, NIGHT, cssVariables, inlineColors
//   solo aquí              fieldLabels, tintPathOf, usableTints, tileUid
//
// Nada de `export *`: un nombre nuevo en un módulo no sale solo por la raíz.
// Para que salga hay que escribirlo aquí, y exports.test.ts lo hace notar.
// Lo que no está en esta lista (la geometría del catálogo, noTile,
// tileDrawing, draw, shortNumber y los módulos internos) es interno: puede
// cambiar sin aviso.
export { detailFor, MICRO_BELOW_PX, MINI_BELOW_PX, TileArt, TileSvg, type FieldTint, type TileDetail, type TileHouses } from "./entries/TileArt";
export { TileBack } from "./entries/TileBack";
export { BASE_TILES, fromLab, isTileId, LAB_LAYOUT, LAB_LETTER, layoutOf, rotateEdges, tileById, TilesError, toTurn, TURNS, type BaseTile, type Edge, type TileId, type Turn } from "./entries/tiles";
export { anchorOf, drawnAt, elementAt, FIGURE_SIZE, figureBox, figureSize, figureSpan, holdFor, labelAt, MEEPLE_SIZE, meepleBox, meepleSize, meepleSpan, poseOf, shapeOf, type Anchor, type Cls, type FigurePose, type MeeplePose } from "./entries/spots";
export { fieldPath } from "./entries/fields";
export { cssVariables, DAY, inlineColors, NIGHT, type TileColor } from "./entries/palette";
export { fieldLabels, tileUid, tintPathOf, usableTints } from "./tints";
