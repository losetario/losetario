import { TileSvg, tileById, cssVariables, DAY, NIGHT } from "losetario";

// Day by default; night when the page says data-theme="dark".
const colors = `
  .tile-glyph { ${cssVariables(DAY)} }
  [data-theme="dark"] .tile-glyph { ${cssVariables(NIGHT)} }
`;

export default function DayAndNight() {
  return (
    <>
      <style>{colors}</style>
      <TileSvg t={tileById("R")} uid="r-day-night" size={160} label="City on three sides, field to the south" />
    </>
  );
}
