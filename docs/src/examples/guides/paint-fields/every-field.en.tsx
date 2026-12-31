// Every field of a tile, each in its own colour, and the outline of one.
//
//   fieldLabels(t)            the tile's fields: F5, F6, F7, F8 on tile X
//   usableTints(t, tints)     what really gets painted (no foreign or repeated fields)
//   tintPathOf(t, turn, "F5") the field's outline, already turned, to trace on top
//
// The drawing, the fields and the outline share the turn: all three talk
// about the tile already turned.
import { TileArt, tileById, fieldLabels, usableTints, tintPathOf, cssVariables, DAY, type FieldTint, type Turn } from "losetario";

const COLORS = ["#c0392bb3", "#2471a3b3", "#d4ac0db3", "#7d3c98b3"];
const TURN: Turn = 90;
const tile = tileById("X");

// One colour per field, in order, and one too many: "F9" does not exist on tile X.
const asked: FieldTint[] = [...[...fieldLabels(tile)].sort().map((label, i) => ({ label, fill: COLORS[i % COLORS.length] })), { label: "F9", fill: "#000" }];
// usableTints keeps what really gets painted. The rest was left out.
const tints = usableTints(tile, asked);
const dropped = asked.filter((tint) => !tints.some((used) => used.label === tint.label));
const outline = tintPathOf(tile, TURN, "F5");

export default function EveryField() {
  return (
    <>
      <style>{`.campos { ${cssVariables(DAY)} }`}</style>
      <svg className="campos" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Crossing of four roads with its four fields painted in different colours">
        <TileArt t={tile} turn={TURN} uid="pintar-x" tints={tints} />
        {outline && <path d={outline} fill="none" stroke="#201b12" strokeWidth={1.5} strokeDasharray="3 2" />}
      </svg>
      <p>
        {tints.length} fields are painted. Left out: {dropped.map((tint) => tint.label).join(", ")}.
      </p>
    </>
  );
}
