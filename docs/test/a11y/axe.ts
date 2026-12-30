// axe con las reglas de WCAG 2.2 AA, igual para todas las pruebas.
//
// Una sola excepción, y acotada a un nodo: el botón de búsqueda de Starlight
// dice «Buscar» y muestra además el atajo (⌘K) en un <kbd>, y axe lo marca
// como nombre distinto del texto (label-content-name-mismatch). Es un
// componente de Starlight que no se reemplaza; su nombre sí contiene la
// palabra visible. Esa regla sigue corriendo en todo el resto de la página:
// si falla en otro nodo, la prueba falla.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";


export async function axeViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.flatMap((v) => {
    const nodes = v.nodes
      .map((n) => n.target.join(" "))
      .filter((target) => !(v.id === "label-content-name-mismatch" && /button\[data-open-modal(?:="")?\]$/.test(target)));
    return nodes.length > 0 ? [`${v.id}: ${nodes.join(", ")}`] : [];
  });
}
