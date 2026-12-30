import { fieldPath } from "losetario/fields";
import { TilesError } from "losetario/tiles";

// Tile D has two fields, F3 and F4. F5 belongs to tile L.
let caught: { code: string; message: string } | null = null;
try {
  fieldPath("D", "F5");
} catch (error) {
  if (error instanceof TilesError) caught = { code: error.code, message: error.message };
}

export default caught;
