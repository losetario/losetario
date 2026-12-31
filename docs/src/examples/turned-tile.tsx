// La misma D girada 90° en sentido horario: la ciudad pasa al este, y el label lo dice.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function TurnedTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} turn={90} uid="d-90" size={160} label="Ciudad al este, camino de norte a sur" />
    </>
  );
}
