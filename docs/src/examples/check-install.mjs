import { BASE_TILES, tileById } from "losetario/tiles";

console.log(BASE_TILES.length); // 24
// Los lados van en orden norte, este, sur, oeste.
console.log(tileById("D").edges); // [ 'ciudad', 'camino', 'campo', 'camino' ]
