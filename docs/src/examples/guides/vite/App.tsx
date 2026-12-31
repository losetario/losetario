// src/App.tsx de un proyecto de Vite con React.
//
// Vite no necesita nada especial: losetario ya viene compilado, en ESM y con
// sus tipos. Importa solo lo que usas y Vite deja afuera lo demás.
import { TileSvg, tileById, cssVariables, DAY, type TileId, type Turn } from "losetario";

// La misma loseta en sus cuatro giros, cada una con su nombre.
const LABELED_TURNS: { turn: Turn; label: string }[] = [
  { turn: 0, label: "Ciudad al norte, camino de este a oeste" },
  { turn: 90, label: "Ciudad al este, camino de norte a sur" },
  { turn: 180, label: "Ciudad al sur, camino de este a oeste" },
  { turn: 270, label: "Ciudad al oeste, camino de norte a sur" },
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
