import { isTileId, tileById } from "losetario/tiles";

// Lo que viene de afuera se revisa antes con isTileId.
const letter = (new URLSearchParams("?loseta=d").get("loseta") ?? "").toUpperCase();

const tile = isTileId(letter) ? tileById(letter) : null;

export default { letter, id: tile?.id ?? null };
