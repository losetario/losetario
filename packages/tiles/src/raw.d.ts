// Vite (y vitest con él) entrega cualquier archivo como texto si se importa
// con "?raw" al final. Aquí solo se le cuenta a TypeScript qué llega.
// Lo usan las pruebas para leer como texto package.json, las puertas y los
// archivos congelados de test/, sin depender de los tipos de Node.
declare module "*?raw" {
  const text: string;
  export default text;
}
