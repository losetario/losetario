import { fieldLabels, tileById, tileUid, tintPathOf, usableTints, type FieldTint } from "losetario";

const d = tileById("D");

// A repeated field and one that tile D does not have: usableTints drops them.
const tints: FieldTint[] = [
  { label: "F3", fill: "#c0392b" },
  { label: "F3", fill: "#2471a3" },
  { label: "F9", fill: "#27ae60" },
];

export default {
  "fieldLabels(d)": fieldLabels(d),
  "usableTints(d, tints)": usableTints(d, tints),
  "tintPathOf(d, 90, 'F3')": tintPathOf(d, 90, "F3"),
  "tintPathOf(d, 0, 'F9')": tintPathOf(d, 0, "F9"),
  "tileUid('12')": tileUid("12"),
  "tileUid('mesa 7')": tileUid("mesa 7"),
  "tileUid('a_b')": tileUid("a_b"),
  "tileUid('x-F3')": tileUid("x-F3"),
};
