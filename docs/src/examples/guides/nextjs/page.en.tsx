// app/page.tsx: a Next page that is a Server Component.
//
// It has no "use client". Next draws it on the server and the browser gets
// the SVG already built, with no losetario JavaScript.
//
//   server: TileSvg ──► SVG in the HTML ──► browser: only paints
import { TileSvg, tileById, cssVariables, DAY, type TileId } from "losetario";

// Each tile with its name, written for its turn.
const ROW: { id: TileId; label: string }[] = [
  { id: "A", label: "Monastery, road to the south" },
  { id: "D", label: "City to the north, road from east to west" },
  { id: "U", label: "Road from north to south" },
];

export default function Page() {
  return (
    <div>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <ul style={{ display: "flex", gap: 12, listStyle: "none", padding: 0, margin: 0 }}>
        {ROW.map(({ id, label }) => (
          <li key={id}>
            {/* The uid comes from the letter: it is the same on the server and on the client. */}
            <TileSvg t={tileById(id)} uid={`next-${id}`} size={96} label={label} />
          </li>
        ))}
      </ul>
    </div>
  );
}
