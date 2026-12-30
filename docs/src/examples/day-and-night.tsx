import { TileSvg, tileById, cssVariables, DAY, NIGHT } from "losetario";

// De día por defecto; de noche cuando la página dice data-theme="dark".
const colors = `
  .tile-glyph { ${cssVariables(DAY)} }
  [data-theme="dark"] .tile-glyph { ${cssVariables(NIGHT)} }
`;

export default function DayAndNight() {
  return (
    <>
      <style>{colors}</style>
      <TileSvg t={tileById("R")} uid="r-dia-noche" size={160} label="Ciudad en tres lados, campo al sur" />
    </>
  );
}
