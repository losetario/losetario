// Pone en la página un SVG que ya viene escrito como texto.
//
// Sirve para mostrar lo que arma un ejemplo sin React (faq-no-react.ts): el
// ejemplo devuelve el texto y esta pieza lo deja tal cual en el HTML del
// build. Solo para texto que genera el propio sitio, nunca para algo de afuera.
export default function RawSvg({ svg }: { svg: string }) {
  return <span className="ref-svg-texto" dangerouslySetInnerHTML={{ __html: svg }} />;
}
