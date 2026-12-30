import { TileSvg, tileById, cssVariables, DAY } from "losetario";

// Los colores se definen solo dentro de .con-color.
// La loseta de la derecha queda fuera: nadie le define las variables --tg-*.
export default function NoColor() {
  return (
    <div className="lamina-figura-items">
      <style>{`.con-color { ${cssVariables(DAY)} }`}</style>
      <div className="con-color">
        <TileSvg t={tileById("D")} uid="faq-con-color" size={128} label="Con color: ciudad al norte, camino de este a oeste" />
      </div>
      <TileSvg t={tileById("D")} uid="faq-sin-color" size={128} label="Sin color: la misma loseta, sin variables definidas" />
    </div>
  );
}
