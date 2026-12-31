// Todos los campos de una loseta, cada uno de un color, y el contorno de uno.
//
//   fieldLabels(t)            los campos de la loseta: F5, F6, F7, F8 en la X
//   usableTints(t, tints)     lo que de verdad se pinta (sin campos ajenos ni repetidos)
//   tintPathOf(t, turn, "F5") el contorno del campo, ya girado, para trazarlo encima
//
// El giro lo comparten el dibujo, los campos y el contorno: los tres hablan
// de la loseta ya girada.
import { TileArt, tileById, fieldLabels, usableTints, tintPathOf, cssVariables, DAY, type FieldTint, type Turn } from "losetario";

const COLORS = ["#c0392bb3", "#2471a3b3", "#d4ac0db3", "#7d3c98b3"];
const TURN: Turn = 90;
const tile = tileById("X");

// Un color por campo, en orden, y uno de más: "F9" no existe en la X.
const asked: FieldTint[] = [...[...fieldLabels(tile)].sort().map((label, i) => ({ label, fill: COLORS[i % COLORS.length] })), { label: "F9", fill: "#000" }];
// usableTints deja lo que de verdad se pinta. Lo demás quedó afuera.
const tints = usableTints(tile, asked);
const dropped = asked.filter((tint) => !tints.some((used) => used.label === tint.label));
const outline = tintPathOf(tile, TURN, "F5");

export default function EveryField() {
  return (
    <>
      <style>{`.campos { ${cssVariables(DAY)} }`}</style>
      <svg className="campos" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Cruce de cuatro caminos con sus cuatro campos pintados de colores distintos">
        <TileArt t={tile} turn={TURN} uid="pintar-x" tints={tints} />
        {outline && <path d={outline} fill="none" stroke="#201b12" strokeWidth={1.5} strokeDasharray="3 2" />}
      </svg>
      <p>
        Se pintan {tints.length} campos. Quedó afuera: {dropped.map((tint) => tint.label).join(", ")}.
      </p>
    </>
  );
}
