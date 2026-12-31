// src/App.tsx of a Vite project with React.
//
// Vite needs nothing special: losetario comes already compiled, in ESM and
// with its types. Import only what you use and Vite leaves the rest out.
import { TileSvg, tileById, cssVariables, DAY, type TileId, type Turn } from "losetario";

// The same tile on its four turns, each one with its name.
const LABELED_TURNS: { turn: Turn; label: string }[] = [
  { turn: 0, label: "City to the north, road from east to west" },
  { turn: 90, label: "City to the east, road from north to south" },
  { turn: 180, label: "City to the south, road from east to west" },
  { turn: 270, label: "City to the west, road from north to south" },
];
const ID: TileId = "D";

export default function App() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {LABELED_TURNS.map(({ turn, label }) => (
          <TileSvg key={turn} t={tileById(ID)} turn={turn} uid={`vite-${turn}`} size={80} label={label} />
        ))}
      </div>
    </>
  );
}
