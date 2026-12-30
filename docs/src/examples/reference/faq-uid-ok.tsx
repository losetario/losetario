import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// Lo mismo, con un uid distinto para cada loseta.
const red: FieldTint[] = [{ label: "F3", fill: "#c0392b" }];

export default function NoClash() {
  return (
    <div className="faq-sin-choque lamina-figura-items">
      <style>{`.faq-sin-choque { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="La U con su campo oeste pintado de rojo, bien recortado">
        <TileArt t={tileById("U")} uid="mesa-0" tints={red} />
      </svg>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="La D con su campo entre la ciudad y el camino pintado de rojo">
        <TileArt t={tileById("D")} uid="mesa-1" tints={red} />
      </svg>
    </div>
  );
}
