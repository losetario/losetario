import { TileBack, TOWER } from "losetario/TileBack";

// The back brings its own colours written in: it uses no variables and no tile-glyph class.
// TOWER is only the path of the tower, in 100 × 100 units.
export default function Back() {
  return (
    <figure className="lamina-figura">
      <div className="lamina-figura-items">
        <TileBack size={96} />
        <svg viewBox="0 0 100 100" width={96} height={96} aria-hidden="true" focusable="false">
          <path d={TOWER} fill="currentColor" />
        </svg>
      </div>
      <figcaption>The back of a tile and, next to it, the tower alone, painted in the text colour.</figcaption>
    </figure>
  );
}
