// Una ciudad entera resaltada, con la loseta girada.
//
//   shapeOf(letra, etiqueta) ──► silueta del elemento, con la loseta SIN girar
//   transform="rotate(giro 50 50)" ──► la misma silueta, girada con la loseta
//
// La silueta va en celdas de 2 × 2 unidades: sirve para marcar, no para trazar
// un borde fino. No necesita estado: se dibuja igual en el servidor.
import { TileArt, tileById, shapeOf, cssVariables, DAY, type Turn } from "losetario";

const TURN: Turn = 90;
const city = shapeOf("N", "C1");

export default function Highlight() {
  return (
    <>
      <style>{`.resaltar { ${cssVariables(DAY)} }`}</style>
      <svg className="resaltar" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Loseta N girada 90°, con su ciudad resaltada en azul">
        <TileArt t={tileById("N")} turn={TURN} uid="resaltar-n" />
        {city && <path d={city} transform={`rotate(${TURN} 50 50)`} fill="#1e3a5f" fillOpacity={0.5} />}
      </svg>
    </>
  );
}
