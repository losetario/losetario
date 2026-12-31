import { tileById, TilesError, type TileId } from "losetario/tiles";

// What stays stable in a TilesError is its code, not the message text.
function tileOrNull(letter: string) {
  try {
    return tileById(letter as TileId);
  } catch (error) {
    if (error instanceof TilesError && error.code === "unknown-tile") return null;
    throw error;
  }
}

export default {
  "tileOrNull('E')?.id": tileOrNull("E")?.id,
  "tileOrNull('Z')": tileOrNull("Z"),
};
