import { TileSvg, tileById, cssVariables, DAY } from "losetario";

// The colours are defined only inside .con-color.
// The tile on the right stays outside: nobody defines the --tg-* variables for it.
export default function NoColor() {
  return (
    <div className="lamina-figura-items">
      <style>{`.con-color { ${cssVariables(DAY)} }`}</style>
      <div className="con-color">
        <TileSvg t={tileById("D")} uid="faq-con-color" size={128} label="With colour: city to the north, road from east to west" />
      </div>
      <TileSvg t={tileById("D")} uid="faq-sin-color" size={128} label="Without colour: the same tile, with no variables defined" />
    </div>
  );
}
