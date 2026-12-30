import { fieldLabels, fieldPath, tileById } from "losetario";

// Pregunta antes qué campos tiene la loseta.
const fields = fieldLabels(tileById("D"));
const label = "F5";

const path = fields.has(label) ? fieldPath("D", label) : null;

export default { fields, path };
