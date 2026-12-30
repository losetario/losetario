import { tileById, TilesError, type TileId } from "losetario/tiles";

// La letra llega de una URL: ?loseta=d. En minúscula, «d» no es una loseta.
const letter = new URLSearchParams("?loseta=d").get("loseta") ?? "";

let caught: { code: string; message: string } | null = null;
try {
  tileById(letter as TileId);
} catch (error) {
  if (error instanceof TilesError) caught = { code: error.code, message: error.message };
}

export default caught;
