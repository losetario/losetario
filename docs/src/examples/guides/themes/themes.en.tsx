// The same tile with three sets of colours: DAY, NIGHT and one of your own.
//
// The drawing has no colour written in: it paints with the --tg-* variables.
// Each container defines its own, and the tile takes those of the nearest one.
//
//   .dia   .tile-glyph { DAY }     ┐
//   .noche .tile-glyph { NIGHT }   ├─ the same SVG, three palettes
//   .papel .tile-glyph { PAPER }   ┘
import { TileSvg, tileById, cssVariables, DAY, NIGHT, type TileColor } from "losetario";

// A palette of your own: start from DAY and change a few tones. Starting from
// a complete one, no variable is missing. If one is missing, the fill that
// uses it comes out black and the stroke is not drawn.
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
  { className: "dia", label: "City on three sides with a shield, field to the south, in day colours" },
  { className: "noche", label: "City on three sides with a shield, field to the south, in night colours" },
  { className: "papel", label: "City on three sides with a shield, field to the south, with a palette of its own" },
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
