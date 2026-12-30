import { BASE_TILES, tileById } from "losetario/tiles";

console.log(BASE_TILES.length); // 24
console.log(tileById("D").edges); // [ 'ciudad', 'camino', 'campo', 'camino' ]
