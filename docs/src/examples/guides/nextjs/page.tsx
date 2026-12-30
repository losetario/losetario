// app/page.tsx: una página de Next que es Server Component.
//
// No lleva "use client". Next la dibuja en el servidor y al navegador llega
// el SVG ya armado, sin JavaScript de losetario.
//
//   servidor: TileSvg ──► SVG en el HTML ──► navegador: solo pinta
import { TileSvg, tileById, cssVariables, DAY, type TileId } from "losetario";

// Cada loseta con su nombre, escrito para su giro.
const ROW: { id: TileId; label: string }[] = [
  { id: "A", label: "Monasterio, camino al sur" },
  { id: "D", label: "Ciudad al norte, camino de este a oeste" },
  { id: "U", label: "Camino de norte a sur" },
];

export default function Page() {
  return (
    <div>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <ul style={{ display: "flex", gap: 12, listStyle: "none", padding: 0, margin: 0 }}>
        {ROW.map(({ id, label }) => (
          <li key={id}>
            {/* El uid sale de la letra: es el mismo en el servidor y en el cliente. */}
            <TileSvg t={tileById(id)} uid={`next-${id}`} size={96} label={label} />
          </li>
        ))}
      </ul>
    </div>
  );
}
