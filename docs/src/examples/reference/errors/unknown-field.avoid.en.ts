import { fieldLabels, fieldPath, tileById } from "losetario";

// Ask first which fields the tile has.
const fields = fieldLabels(tileById("D"));
const label = "F5";

const path = fields.has(label) ? fieldPath("D", label) : null;

export default { fields, path };
