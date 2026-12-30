// La puerta `losetario/tiles`: las 24 losetas como datos, el giro y la
// grilla de elementos. Reexporta por lista: la geometría del catálogo
// (CITY_PATH, ROADS, capPath…) y noTile se quedan dentro del paquete.
//
// TilesError (el error con código de errors.ts) sale por aquí: tiles.ts lo
// reexporta, así esta puerta sigue leyendo de un solo módulo.
export { BASE_TILES, fromLab, isTileId, LAB_LAYOUT, LAB_LETTER, layoutOf, rotateEdges, tileById, TilesError, toTurn, TURNS, type BaseTile, type Edge, type TileId, type Turn } from "../tiles";
