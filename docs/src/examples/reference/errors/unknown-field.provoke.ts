import { fieldPath } from "losetario/fields";
import { TilesError } from "losetario/tiles";

// La D tiene dos campos, F3 y F4. F5 es de la L.
let caught: { code: string; message: string } | null = null;
try {
  fieldPath("D", "F5");
} catch (error) {
  if (error instanceof TilesError) caught = { code: error.code, message: error.message };
}

export default caught;
