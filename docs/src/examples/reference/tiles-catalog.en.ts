import { BASE_TILES, isTileId, tileById, type BaseTile, type Edge, type TileId } from "losetario/tiles";

// The catalogue: 24 tiles, from A to X, each with how many the game has.
const d: BaseTile = tileById("D");
const north: Edge = d.edges[0];

// A letter that comes from outside is checked before asking for the tile.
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
