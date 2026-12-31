// La misma loseta con tres juegos de colores: DAY, NIGHT y uno propio.
//
// El dibujo no trae ningún color escrito: pinta con las variables --tg-*.
// Cada contenedor define las suyas, y la loseta toma las del más cercano.
//
//   .dia   .tile-glyph { DAY }     ┐
//   .noche .tile-glyph { NIGHT }   ├─ el mismo SVG, tres paletas
//   .papel .tile-glyph { PAPER }   ┘
import { TileSvg, tileById, cssVariables, DAY, NIGHT, type TileColor } from "losetario";

// Una paleta propia: parte de DAY y cambia algunos tonos. Al partir de una
// completa no falta ninguna variable. Si falta una, el relleno que la usa
// sale negro y el trazo no se dibuja.
const PAPER: Record<TileColor, string> = {
  ...DAY,
  "--tg-grass": "#c8c4a8",
  "--tg-grass-deep": "#bdb99c",
  "--tg-grass-lit": "#d2cfb5",
  "--tg-city": "#e8dcc0",
  "--tg-city-deep": "#e1d3b3",
  "--tg-roof": "#9a6a52",
};

const css = `
  .dia .tile-glyph { ${cssVariables(DAY)} }
  .noche .tile-glyph { ${cssVariables(NIGHT)} }
  .papel .tile-glyph { ${cssVariables(PAPER)} }
`;

const THEMES = [
  { className: "dia", label: "Ciudad en tres lados con escudo, campo al sur, con colores de día" },
  { className: "noche", label: "Ciudad en tres lados con escudo, campo al sur, con colores de noche" },
  { className: "papel", label: "Ciudad en tres lados con escudo, campo al sur, con una paleta propia" },
];

export default function Themes() {
  return (
    <>
      <style>{css}</style>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {THEMES.map(({ className, label }) => (
          <div key={className} className={className}>
            <TileSvg t={tileById("Q")} uid={`tema-${className}`} size={120} label={label} />
          </div>
        ))}
      </div>
    </>
  );
}
