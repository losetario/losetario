// La puerta `losetario/TileArt`: el dibujo de una loseta y cuánto detalle
// le corresponde según su tamaño en pantalla. Reexporta por lista, nunca con
// `export *`: lo que no está aquí (tileDrawing, por ejemplo) no sale.
export { detailFor, MICRO_BELOW_PX, MINI_BELOW_PX, TileArt, TileSvg, type FieldTint, type TileDetail, type TileHouses } from "../TileArt";
