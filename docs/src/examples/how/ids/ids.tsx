// Dos losetas con uid parecidos y los id que deja cada una.
//
// Cada loseta nombra su recorte con su uid: bt-<uid>, y bt-<uid>-F3 para un
// campo pintado. tileUid limpia el uid una sola vez, y de ahí salen el id y
// el url(#…). Por eso dos uid distintos nunca terminan en el mismo id.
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
