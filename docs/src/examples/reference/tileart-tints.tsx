import { TileArt, type FieldTint } from "losetario/TileArt";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// El campo F2 de la V, pintado con el color de un jugador.
// "play" lo marca como el de la jugada: sale como data-play="1".
const tints: FieldTint[] = [{ label: "F2", fill: "#c0392b", play: true }];

export default function Tints() {
  return (
    <div className="ref-tintes">
      <style>{`.ref-tintes { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Curva de camino del sur al oeste, con el campo de afuera pintado de rojo">
        <TileArt t={tileById("V")} uid="ref-v-tinte" tints={tints} />
      </svg>
    </div>
  );
}
