import { BASE_TILES, isTileId, tileById, type BaseTile, type Edge, type TileId } from "losetario/tiles";

// El catálogo: 24 losetas, de la A a la X, cada una con cuántas trae el juego.
const d: BaseTile = tileById("D");
const north: Edge = d.edges[0];

// Una letra que llega de afuera se revisa antes de pedir la loseta.
const fromUrl: string = "d";
const safe: TileId | null = isTileId(fromUrl) ? fromUrl : null;

export default {
  tiles: BASE_TILES.length,
  copies: BASE_TILES.reduce((sum, t) => sum + t.count, 0),
  d: { id: d.id, count: d.count, edges: d.edges, monastery: d.monastery ?? false, hasShield: d.hasShield, hasCity: d.hasCity },
  north,
  "isTileId('D')": isTileId("D"),
  "isTileId('d')": isTileId("d"),
  safe,
};
