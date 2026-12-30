import { isTileId, tileById } from "losetario/tiles";

// Anything that comes from outside is checked first with isTileId.
const letter = (new URLSearchParams("?tile=d").get("tile") ?? "").toUpperCase();

const tile = isTileId(letter) ? tileById(letter) : null;

export default { letter, id: tile?.id ?? null };
