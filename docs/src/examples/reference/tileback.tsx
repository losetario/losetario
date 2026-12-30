import { TileBack, TOWER } from "losetario/TileBack";

// El reverso trae sus colores escritos: no usa variables ni la clase tile-glyph.
// TOWER es solo el trazo de la torre, en 100 × 100 unidades.
export default function Back() {
  return (
    <figure className="lamina-figura">
      <div className="lamina-figura-items">
        <TileBack size={96} />
        <svg viewBox="0 0 100 100" width={96} height={96} aria-hidden="true" focusable="false">
          <path d={TOWER} fill="currentColor" />
        </svg>
      </div>
      <figcaption>El reverso de una loseta y, al lado, la torre sola, pintada con el color del texto.</figcaption>
    </figure>
  );
}
