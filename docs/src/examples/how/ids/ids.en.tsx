// Two tiles with similar uids and the ids each one leaves.
//
// Each tile names its clip with its uid: bt-<uid>, and bt-<uid>-F3 for a
// painted field. tileUid cleans the uid once, and both the id and the
// url(#…) come from there. That is why two different uids never end up with
// the same id.
//
//   "mesa 7"  ──► tileUid ──► "mesa_20_7"   ──► id="bt-mesa_20_7"
//   "mesa_7"  ──► tileUid ──► "mesa_5f_7"   ──► id="bt-mesa_5f_7"
import { TileSvg, tileById, tileUid, cssVariables, DAY } from "losetario";

const UIDS = ["mesa 7", "mesa_7"];

export default function Ids() {
  return (
    <>
      <style>{`.ids .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <ul className="ids" style={{ display: "flex", flexWrap: "wrap", gap: 16, listStyle: "none", padding: 0, margin: 0 }}>
        {UIDS.map((uid) => (
          <li key={uid}>
            <TileSvg t={tileById("E")} uid={uid} size={96} />
            <p>
              <code>uid="{uid}"</code> → <code>id="bt-{tileUid(uid)}"</code>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
