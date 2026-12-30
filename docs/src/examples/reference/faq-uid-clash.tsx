import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// Dos losetas con el campo F3 pintado y el MISMO uid.
// La segunda usa el recorte bt-choque-F3 de la primera: pinta el campo de la U.
const red: FieldTint[] = [{ label: "F3", fill: "#c0392b" }];

export default function Clash() {
  return (
    <div className="faq-choque lamina-figura-items">
      <style>{`.faq-choque { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="La U con su campo oeste pintado de rojo">
        <TileArt t={tileById("U")} uid="choque" tints={red} />
      </svg>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="La D con el rojo puesto donde iría el campo de la U">
        <TileArt t={tileById("D")} uid="choque" tints={red} />
      </svg>
    </div>
  );
}
