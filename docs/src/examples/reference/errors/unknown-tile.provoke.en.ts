import { tileById, TilesError, type TileId } from "losetario/tiles";

// The letter comes from a URL: ?tile=d. In lower case, "d" is not a tile.
const letter = new URLSearchParams("?tile=d").get("tile") ?? "";

let caught: { code: string; message: string } | null = null;
try {
  tileById(letter as TileId);
} catch (error) {
  if (error instanceof TilesError) caught = { code: error.code, message: error.message };
}

export default caught;
