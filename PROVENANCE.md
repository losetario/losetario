# De dónde sale el dibujo de `losetario`

> **In English, in short.** losetario draws the 24 base tiles of a tile-laying
> board game as SVG, with code. It ships no images or art from the game, but
> the drawing is not independent of that art. Version 0.2 was tuned by
> **measuring** images of the game's official art. Version 0.4, the one
> published here, was redone from written rules of its own, yet keeps things
> from 0.2: the road centrelines of six tiles (L, W, X, V, J and K) copied
> number for number, the tile back, the `micro` hamlet, the ground patches,
> the detail levels, the road, ink and frame widths, and every motif. Some
> rules were written knowing the result, some choices were made by eye after
> looking at the original tiles, and the crossroads houses were picked to
> resemble the earlier drawing. It was drawn by an AI model (Claude, by
> Anthropic); we commissioned it and made the calls. This
> is not a clean-room design, not a legal opinion, and no lawyer has reviewed
> it. losetario is not an official product and is not affiliated with Hans im
> Glück. The full account below is in Spanish.

El paquete se llamó antes de otra forma, con un nombre de uso interno; desde
la versión 1.0.0-rc.0 se llama `losetario`. Lo que sigue habla de las
versiones 0.1 a 0.4, que fueron privadas, con su numeración de entonces.

Fecha: 2026-12-30. Rama local del repositorio privado. El dibujo es el de
`dd583163`; después solo entraron textos: la corrección del cierre
(`a8ce9f3f`; la nota al final de «casas del cruce» en la bitácora cuenta qué
se corrigió) y, el 2026-12-30, la licencia (`GPL-3.0-only`), el crédito a
Carcassonne Lab y el número de versión (bitácora, «licencia, créditos y versión 0.4.0»). Desde la versión anterior de
este documento (`9f993f77`) entraron la «etapa extra» (casas montadas y ramales
con vaivén) y la regla del punto donde se separan las murallas de la I. La
versión del paquete pasó a 0.4.0 el 2026-12-30. A esa fecha el paquete seguía
siendo privado (`"private": true`): no estaba en ningún registro público.
Después entraron dos etapas más (2026-12-29). «ultima»: la I en dos tapas de la
E y la plaza del cruce cuadrada y de camino, que pidió el panel de revisión de
la lámina. Y «caminos del 0.3»: los caminos de seis losetas vuelven a ser los
de 0.2, tal cual (§1, §3 y §7). Al juntarlas, quien dirige extendió la regla
del caserío (la casa se aleja hasta no pisar el camino) y su escala quedó en
7/8. Por último, sobre esa lámina pedimos ajustar las casas del cruce:
quedaron a 3/4 y junto a la plaza («casas del cruce»). Las cuatro cosas están
en `docs/bitacora-0.4.md`: «ultima: la I y la plaza», «caminos del 0.3»,
«junta de las dos últimas etapas» y «casas del cruce».

Este documento cuenta de dónde sale cada parte del dibujo. No es una opinión
legal. Cada dato remite a una sección de `docs/bitacora-0.4.md` (la bitácora),
de `docs/brief-dibujo-0.4.md` (el brief) o a un commit. Donde un dato no está
en ninguna parte, dice «no consta».

**Lo que puedes abrir y lo que no.** La bitácora y el brief son el registro
interno de trabajo del proyecto; no están publicados. Los commits citados son
de un repositorio privado. Las citas se quedan porque son la trazabilidad: dicen
de qué registro sale cada dato. Pero tú no puedes abrirlas, y este documento es
lo que se publica de ellas. Lo que sí puedes revisar es el código de este
repositorio y su dibujo.

**Dónde estaba el arte oficial.** Antes de publicarse, el paquete lo usaban
tres sitios nuestros; uno es una plataforma comunitaria que muestra el
arte oficial del juego, y las medidas de la versión 0.2 se hicieron sobre esos
archivos. En este documento, «la plataforma» es ese sitio, y «la app», su
código. Los sprites de fichas que se nombran abajo son de la plataforma, no
del juego.

Quién es quién en este documento:

- **Nosotros**: el proyecto; encargamos el dibujo. Cuando este documento
  dice «encargamos», «pedimos» o «decidimos», habla de un encargo o de una
  decisión del proyecto. El aviso de copyright y la licencia están en
  `NOTICE.md` y `LICENSE` desde el 2026-12-30. Claude, el modelo de IA que
  dibujó, no es «nosotros»: lo que hizo se dice con su nombre.
- **Quien dirige**: así llama la bitácora a quien coordinó las etapas por
  encargo nuestro, escribió o aprobó las reglas y miró las láminas. No es lo
  mismo que «nosotros». Este
  documento lo da por una sesión del asistente de IA, pero eso **no consta**
  en la bitácora ni en el brief. Tampoco consta qué conocía quien dirige de la
  sesión que midió el arte oficial para 0.2, ni si había visto arte oficial
  antes de la comparación del §8.
- **Los agentes**: las sesiones del mismo asistente que escribieron el código
  de cada etapa y las que lo revisaron, cada una con contexto limpio.

## 1. En corto

Lo encargamos nosotros. Lo dibuja Claude (un modelo de IA de
Anthropic) con agentes que parten sin contexto, siguiendo el brief y nuestros
pedidos (brief §8). El aviso de copyright, a nombre del autor (Jc Ayala), y la
licencia (`GPL-3.0-only`) están en `NOTICE.md` y `LICENSE`. Este documento
cuenta de dónde sale cada cosa; no resuelve qué parte del dibujo es protegible
ni en qué país: eso es materia de un abogado. Representa las 24 losetas base de un juego de losetas
publicado por terceros. El paquete no trae imágenes ni arte de ese juego:
dibuja todo en SVG con código. Lo honesto sobre el parecido es esto: las
losetas se reconocen como las del juego a propósito (los mismos lados y los
mismos motivos), el dibujo 0.4 se rehízo con reglas propias escritas, salvo
los caminos de seis losetas (abajo) y lo que sigue igual a 0.2 sin regla
propia: el reverso, la aldea de `micro`, las manchas de suelo, los niveles de
detalle, `ROAD`, `INK` y `FRAME_GAP` (§4). Las casas del cruce, además, se
eligieron a ojo por parecerse a nuestro 0.3 (§11). Viene de una versión anterior que sí
se ajustó midiendo el arte oficial, varios de sus valores coinciden con esa
versión y algunas decisiones se tomaron después de mirar las losetas
originales. Las dos últimas vueltas de dibujo, la de ajustes y la «etapa
extra», se decidieron después de esa comparación.

**Los caminos, dicho sin rodeos.** En la L, la W, la X, la V, la J y la K el
eje del camino es el de 0.2, que 0.2 ajustó midiendo el arte del juego
original y 0.3 conservó. El 2026-12-29 decidimos reponerlo tal cual, número
por número. Lo decidimos sobre una maqueta con la loseta original, el 0.3 y
candidatos de regla propia lado a lado, sabiendo que ese eje se había medido
sobre el juego original y que este documento lo diría. En la D, la U, la O,
la P, la A, la S y la T el camino sigue siendo de regla propia (brief R4 y §11). El ancho del camino es el
de 0.2 en todas (`ROAD`, §4).

## 2. Historia

| Versión | Commit | Qué es |
|---|---|---|
| 0.1 | `b272306d` (2026-12-26) | Dibujo propio, hecho para unos libros (brief §1 y §2). Es la base de estilo: tinta café, colores planos, edificios derechos, casas de tres cuartos. Un comentario de su `tiles.ts` dice que el hondo de la ciudad de un lado es «un tercio de la loseta de hondo, como en las reales». También se hizo con un asistente de IA: el commit trae «Co-Authored-By: Claude Code». Fuera de eso, no consta cómo se hizo 0.1 |
| 0.2 | `25bd5f5b` (2026-12-27, etiqueta `tiles-v0.2.1`, «losetas v3») | La geometría se ajustó **midiendo** las losetas del juego original: hondos de ciudad, curvas de camino, posiciones de adornos y tonos. Lo dicen los comentarios del propio código de entonces («como en la caja»). La lista pieza por pieza está en el brief, §2. También se hizo con un asistente de IA: el commit trae «Claude Fable 5.2» como coautor |
| 0.3 | `70eb3499` (0.3.0), `467fb177` (0.3.1) | Cierran la API y agregan la opción `houses`. El dibujo es el de 0.2 (brief §2; bitácora, «Lo que dijo el dueño al ver la lámina de "a pedido del dueño"») |
| Brief | `e61faf3f` | El encargo de 0.4, escrito antes del primer commit de dibujo |
| 0.4 | `e7d4c9db` … `dd583163` | Se rehízo con reglas propias escritas, en una copia de trabajo sin el arte oficial, para que cada forma salga de una regla y no de una medida tomada. Los commits de la etapa extra (`41466845`, `1bdaa090`, `b3b8c9fa`) son la «etapa extra» y la regla de `TWIN_AT`; los tres traen «Claude Fable 5.2» como coautor. Después: los textos al día en `ed82019e`; «ultima» en `d33da809`; «caminos del 0.3» y la junta de las dos últimas etapas en `cab40444`, y «casas del cruce» en `dd583163`. Los cuatro traen «Claude Fable 5.2» como coautor. «Caminos del 0.3» repuso los caminos de 0.2 en la L, la W, la X, la V, la J y la K, por decisión nuestra (§7): esos seis caminos no son de regla propia; y las casas del cruce (`dd583163`) se eligieron a ojo por parecerse a nuestro 0.3 (§11): parecido buscado |

`e7d4c9db` es el primer commit de 0.4: solo cambió la envolvente de la ficha
(bitácora, «envolvente»), así que su geometría de losetas es todavía la de 0.2.
Por eso las comparaciones con 0.2 de la bitácora la leen ahí, como texto, con
`git show`. Las de color usan `8395b686`, que todavía traía la paleta de 0.2.

## 3. Cómo se hizo 0.4

**El encargo.** Pedimos un dibujo lo más parecido, pero con nuestro estilo,
y decidimos que lo que se dibujara en 0.4 fuera lo que prevalece (brief §1).
El brief lo lee así: parecido es que cada loseta se reconozca y que el estilo sea
el de 0.1; ningún número se afina para acercarse al arte oficial.

**Reglas antes que resultados.** Cada etapa escribió sus reglas y sus listas
de candidatos antes de tocar el código y antes de correr las pruebas del
paquete, y después anotó lo que salió. Límites de esa promesa, dichos por la
propia bitácora:

- Varias listas traen cuentas de geometría hechas antes de escribirlas
  («caminos-y-esquina», «Al cerrar la etapa»). Lo que no se había corrido eran
  las pruebas del paquete.
- Sin commits intermedios, el orden en que se escribió cada parte no se puede
  comprobar desde el historial («caminos-y-esquina»; «color», punto 4).
- En «pueblo» se corrió una sonda antes de escribir la regla, y el piso de 2
  casas se fijó sabiendo lo que daba cada escala («pueblo», «Arreglos tras la
  revisión», B-P2). En «ajustes-color» se corrió la cuenta con el umbral nuevo
  antes de escribir la sección.
- En la segunda lista de ramales (la primera de la etapa extra), la regla y
  la lista son de antes, pero el texto de la bitácora se escribió después de correr los
  cinco candidatos («etapa extra: ramales», «Regla y lista»).
- **La tercera lista de ramales se escribió sabiendo qué iba a ganar.** Antes
  de escribirla, quien dirige probó s = 0,4 y s = 0,3 (y el espejo de 0,3) con
  horneado y suite, y miró un dibujo propio del resultado (la L, la W y la X
  dibujadas con este paquete). Quien implementó rehízo la comprobación en
  orden, y sus números coincidieron con los que quien dirige ya había visto
  («etapa extra: ramales», «Tercera lista»).
- **La regla de `TWIN_AT` se escribió después de saber el valor**, cuando la
  alarma de parecido avisó que (20; 20) se había quedado sin razón. No se
  probaron otros puntos y el dibujo no cambió («cierre: la regla del muro
  común de la I y lo heredado de 0.2»). Duró un cierre: en la etapa
  «ultima» se retiró, porque el panel de la lámina leyó la I como una sola
  ciudad, y la I pasó a ser dos tapas de la E (brief §11, punto 14; «ultima: la I y la plaza»).

**El paso 4.** Las reglas ordenan una lista de candidatos escrita antes. El
paso 4 elige: se queda el primer candidato de la lista con el que pasan las
pruebas duras (topología de los campos, ninguna ficha tapa ni roza lo
construido, casas dentro de su ciudad). Un trinquete no decide solo. Tiene una
excepción, que la propia bitácora llama así: la cláusula «si un ancla quedó de
verdad mal, se arregla eligiendo otro punto de retícula». Se usó en la banda
(F, G): el primero de la lista, 50, pasa todas las pruebas duras y se
descartó por un juicio (el granjero con el 23 % de su figura sobre la
muralla); el siguiente, 60, es el valor que el brief §2 da como medido de la
caja («murallas-y-caminos», «Paso 4» y «Lo que quedó»). No estaba
en el brief original: se agregó al cerrar «murallas-y-caminos» y entró al
brief como agregado fechado (§11). Después se extendió a medidas (la punta de
la torre, de 16,8 a 14, en «piezas»; la nave de la iglesia, 11H, en la etapa 5,
«a-pedido-del-dueno», §7). En el sitio de la granja se propuso una tabla por letra
(`FARM_PASS`), que no se aprobó y se borró («junta-paisaje», §2).

**La etapa extra.** Después de la comparación con las losetas originales (§8)
hubo una vuelta de ajustes y, después, una etapa extra. El 2026-12-29
decidimos correr esa etapa extra, de ramales con vaivén y ciudades más llenas
antes de cerrar, a propuesta de quien dirige. El diálogo que llevó a esa
decisión no está en el repo; la bitácora la registra a partir de lo que cuenta
quien dirige, que es la única fuente. Las secciones de la bitácora de las dos
etapas dicen «la pidió el dueño del dibujo». No es exacto: la propuso quien
dirige y decidimos correrla (bitácora, «junta de la etapa extra»). Fueron dos
etapas, cada una en su copia y con su revisión: «pueblo montado» (`41466845`) y «ramales» (`b3b8c9fa`). La de
ramales dice que la leyeron dos revisores; la de pueblo montado nombra sus
hallazgos (B-R1, B-R2) pero no cuántos revisores fueron. Las
juntó quien dirige a mano, y la junta no pasó por revisores (bitácora, «junta
de la etapa extra»).

- **Pueblo montado.** La regla, de quien dirige y escrita antes de ver
  resultados: las casas pueden montarse (la de adelante tapa solo muro de la
  de atrás, nunca techo, a lo más medio muro) y se pintan por capas de
  profundidad. Con eso c baja de 3,5 a 3, el primero de la lista con que toda
  ciudad llega a su mínimo y el peso cabe en un presupuesto fijado antes
  (280 000 bytes el full, 160 000 el mini). De 186 a 216 casas por giro.
- **Ramales.** Tres listas. La primera, en la vuelta de ajustes (el ramal
  «medio recto»), y la segunda, ya en la etapa extra (el recto entero a media
  escala a lo largo), fallaron la prueba del caserío.
  La tercera, el recto a escala entera s pegado al borde y derecho hasta el
  centro, se escribió sabiendo qué ganaba (arriba); quedó s = 0,3 sin espejo.
  Ese ramal ya no se usa: en «caminos del 0.3» volvieron los brazos de 0.2
  (§7).

**La retícula de 10.** Los extremos y los controles de murallas y caminos caen
en las líneas 0, 10, 20 … 100, que son los bordes y centros de la grilla 5×5
(brief R1). Se permite la de 5 solo donde una prueba de topología falla con la
de 10, y se anota. Hay un solo punto así: el control de la ciudad de un lado,
(50; 45). La punta del camino de la puerta, y = 55, también cae fuera de la
retícula de 10, pero no por topología: es un punto derivado, donde el ramal
derecho corta la muralla de tres lados, cuyo control (50; 10) sí va en la de
10 (bitácora, «murallas-y-caminos», «Lo que quedó»; «piezas», «El ramal»).
Desde la etapa extra hubo una excepción escrita más, que tampoco era por
topología: el ramal de los cruces, con sus controles fuera de la de 10
(«etapa extra: ramales», «Excepción a R1»). Se fue con ese ramal. Desde
«caminos del 0.3» la excepción es otra y más grande: los diez trazos de 0.2 de
la L, la W, la X, la V, la J y la K no están en la retícula (103 números fuera
de la de 10). No se llevaron a ella a propósito, porque decidimos reponerlos
tal cual. La prueba los nombra uno por uno, exige que sean letra por letra los de
0.3 y cuenta sus números fuera de la retícula, para que la excepción no crezca
sin que nadie la escriba (`docs/bitacora-0.4.md`, «caminos del 0.3»).

**El módulo de la casa.** La casa de 0.1 (`HOUSE_HALF` = 7,5 × 5,6) es la
unidad. Un paso a lo ancho es H = 1,875 y uno a lo alto, V = 1,4. Torres,
homenaje, puerta, pino, iglesia, muralla, escudo y arbusto se miden en pasos
H y V, cada medida con su razón escrita (bitácora, «piezas», «Tabla de
reglas»; «ubicacion», «Reglas»; «paisaje», «Reglas»).

**Quién vio qué.**

- La copia de trabajo deja fuera, con `git sparse-checkout`, la carpeta de
  archivos públicos de la plataforma, salvo su subcarpeta de sprites de fichas
  (brief §8). En esa carpeta de archivos públicos está el arte oficial.
- Los agentes que escribieron el código no abrieron imágenes del juego. Que
  no generaron ni miraron imágenes lo declaran las etapas que tienen «Lo que
  no se hizo» (entre otras «murallas-y-caminos», «caminos-y-esquina»,
  «piezas», «a-pedido-del-dueno», «paisaje», «pueblo», los tres «ajustes de
  la comparación», el cierre y las dos de la etapa extra). La envolvente y la ubicación no traen esa
  sección ni lo dicen. La envolvente trabajó sobre imágenes que no son del
  juego: una prueba de la app pinta con canvas cada sprite de fichas de la
  plataforma (los de la segunda versión de esos sprites), y sus vértices se buscaron sobre esos
  sprites; el polígono acostado, `poly7a`, se fijó a mano en `mk_extra.py`
  («envolvente», «Origen, dicho entero»).
- Quien dirige miró láminas de antes y de después de las etapas (para la
  etapa extra, ver abajo). La de antes,
  en las primeras etapas, era 0.3, que es el dibujo 0.2 ajustado al arte
  oficial: no es dibujo propio. Una vez, al final, miró además las imágenes de
  las losetas originales (§8 de este documento). Antes de escribir la tercera
  lista de ramales miró un dibujo propio de la L, la W y la X con lo que había
  probado (s = 0,4 y 0,3), hecho con este paquete. Para la etapa extra no
  consta ninguna lámina del pueblo montado; de los ramales, solo consta ese
  dibujo propio de la L, la W y la X.
- Quien dirige, que vio las imágenes originales en la comparación del §8,
  también tocó el código de la etapa extra: probó s = 0,4 y 0,3 rehorneando y
  corriendo la suite, resolvió a mano los choques de la junta, pegó los topes
  de peso y escribió la regla y la prueba de `TWIN_AT` (`1bdaa090`). No midió
  nada sobre las imágenes. Lo que se dice arriba de «los agentes que
  escribieron el código» vale para los agentes que implementaron cada etapa,
  no para quien dirige.
- Los agentes tenían a la vista los valores de 0.2 en el código que editaban,
  y algunas reglas se escribieron sabiéndolos. La tabla de reglas de
  «murallas-y-caminos», rotulada «escrita antes de tocar el código», cierra con
  «Ningún número de la tabla es 22, 24, 32 o 60», y su tabla «Lo que quedó»
  trae los trazos de 0.2 en la columna «0.3 (antes)». Además de eso, después
  de elegir, leyeron valores de 0.2 como texto (`git show`) para llenar las
  tablas de coincidencias. Otras razones se escribieron sabiendo a grandes
  rasgos cómo eran las piezas de 0.2 (bitácora, «piezas», «Un patrón que hay
  que decir»; «color», «Tonos derivados»).
- No es un diseño en sala limpia. El modelo conoce el juego de forma general, y
  el código que se editó traía el dibujo 0.2, que sí se ajustó al arte oficial
  (brief §8).

## 4. Lo que se conserva y de dónde entró

**Del juego, sin cambio.** Qué lado de cada loseta es ciudad, camino o campo,
cuántas hay de cada una, cuáles llevan escudo y cuáles monasterio
(`test/base-edges.json`). Es la regla del juego y no se tocó (brief §3).

**Los motivos.** Todos vienen del juego. La tabla dice cuáles ya estaban en
0.1 y cuáles entraron en 0.2 mirando el arte oficial. Lo de 0.1 se leyó como
texto en `b272306d` (`scenery.ts`, `TileArt.tsx`, `shapes.ts`); lo de 0.2,
en el brief §2 y §9 y en la bitácora.

| Motivo | En 0.1 | Lo que trajo 0.2 | En 0.4 |
|---|---|---|---|
| Torres en la muralla | Sí: almenadas, de frente, sin cono | El cono azul y su ubicación, mirando el arte oficial | Se conserva el cono. Medidas por el módulo; dos torres por tramo, a 1/4 y 3/4 de su largo («ubicacion») |
| Torre del homenaje | No | Entró mirando el arte oficial | Se conserva. Va donde pasa un umbral de área y cabe: C, N y P («ubicacion») |
| Iglesia | Sí, de frente: nave, torre y cruz | La iglesia de tres cuartos con campanario, «baja y ancha, como la de la caja» | Tres cuartos con campanario, medidas por el módulo. Recuperó las proporciones de la de 0.2/0.3 a pedido nuestro (§7) |
| Caserío en el cruce | Una casa grande en el cruce | Varias casas alrededor de una plaza | Una casa por camino (la L, dos para tres caminos). Plaza redonda de 6H sin pozo («ajustes de la comparación: ramales y cruce») hasta la etapa «ultima»; desde ahí, plaza cuadrada de camino (medio lado 4H, esquinas de radio H) y casas que no la tocan («ultima: la I y la plaza»). Desde «caminos del 0.3» el cruce de la L vuelve a (50; 55), el de 0.2, porque ahí se juntan sus caminos de 0.2. Al juntar las dos etapas las casas quedaron a 7/8 y se alejaban hasta no pisar el camino («junta de las dos últimas etapas»); desde «casas del cruce», a pedido nuestro, miden 3/4 y van en el punto libre más cercano al cruce |
| Caminos (el eje) | Recto, curva y ramales propios (`b272306d`) | Curvas sinuosas medidas en la caja (brief §2: WE, WSc, ESt; y los demás) | De regla propia en la D, la U, la O, la P, la A, la S y la T. **En la L, la W, la X, la V, la J y la K, los de 0.2 tal cual**, repuestos por decisión nuestra («caminos del 0.3») |
| Casas en la ciudad | Sí: 3 en la ciudad de un lado, de 4 a 7 en las grandes, en tabla | Ciudades llenas, calles arrimadas a la muralla «como en la caja» («pueblo», «Qué había»). Las casas se montaban: las cajas podían cruzarse hasta el 17 % («etapa extra: pueblo montado», «Coincidencias») | Reparto por cuota con tres tamaños. Desde la etapa extra las casas también se montan, con otra regla (solo muro, nunca techo, a lo más medio muro) y pintadas de atrás hacia adelante: 216 casas por giro, contra 250 del poblador de 0.2 corrido sobre las murallas de 0.4 (`8395b686`; el 0.2 original no se midió) |
| Escudo | Sí: la forma | Cambió la tinta (4,8) y el trazo de adentro | La forma de 0.1, llevada al módulo |
| Puerta (S, T) | Sí | Las torres de la puerta (el brief §2 las da por razón propia de 0.2) | Medidas por el módulo; torres por regla |
| Granja y pinos | No | Entraron mirando el arte oficial | Por regla: la granja solo en losetas de puro camino (U y V) |
| Arbustos | Sí: tres copas | Cambió sus medidas y dónde van, mirando el arte oficial | Silueta de 0.1 llevada al módulo; sitio por cuota y azar estable |
| Muralla | Adarve 6,6, cara 7 | Corrió la cara, agregó almenas (razón propia de 0.2, según el brief) y los hondos medidos | Tres franjas iguales de 4V; curvas de la retícula |
| Paleta | La base, con un oro (`--tg-gold`) | Siete tonos cambiados midiendo la caja y seis agregados: pizarra, tierra, paja, pasto hondo, pasto claro y sombra (brief §5; el §2 del brief cuenta «7 tonos cambiados, más pizarra y tierra»). Sacó el oro de 0.1 | Desde los tonos de 0.1, por regla; la paja sale del oro de 0.1 («color», «color-2», «ajustes de la comparación: color») |
| Ancho del camino (`ROAD`) | Borde 13, relleno 9,4 | Borde 10,2, relleno 7,4 (`25bd5f5b`) | Igual a 0.2: el brief (R4) lo congela sin decir que es de 0.2. No consta cómo lo eligió 0.2. Quien dirige lo deja como está y lo declara heredado de 0.2, sin regla propia (brief §11, punto 13) |
| Grosor de la tinta (`INK`) | 0,9 en general; 1,2 torres y puerta; 1,4 posada; 1,5 iglesia; 1,8 cruz | 1; 0,8 pinos; 1,3 cruz | Igual a 0.2, sin regla propia escrita. Declarado heredado de 0.2 (brief §11, punto 13) |
| Margen al marco (`FRAME_GAP`) | No había | 2,5 | Igual a 0.2, sin regla propia escrita. Declarado heredado de 0.2 (brief §11, punto 13) |

**Lo que 0.2 cambió y 0.4 no tocó.** El brief (§2) dice que lo que 0.2
cambió «por razones propias» se queda como está: las manchas de suelo, las
almenas, la torre en el reverso, las torres de la puerta, el centro bajo de la
L, los niveles de detalle y la aldea de `micro`. 0.4 no tocó el reverso
(`TileBack.tsx` no cambió entre `25bd5f5b` y HEAD: la torre del reverso es la
de 0.2), ni las manchas de suelo como motivo, ni la aldea de `micro`, ni los
niveles de detalle. Que sean razones propias de 0.2 lo afirma el brief; cómo
se decidió **no consta**.

Correcciones que el brief dejó escritas y que valen aquí: el arbusto, el escudo
y la muralla no llegaron intactos desde 0.1, porque 0.2 les cambió medidas
(brief §11; bitácora, «piezas», «Lo que viene de 0.1»).

**Otras dos cosas que no salen del juego.** La proporción 76:96 de la caja de
la ficha salió de un sprite de la plataforma (brief §9). La envolvente de la
ficha es un polígono propio, cuyos vértices se buscaron para que contengan los
sprites de fichas de la plataforma. Entre dos polígonos se eligió el que menos
movía las anclas de la tabla anterior, la de 0.3.1 (bitácora, «envolvente»,
«Origen, dicho entero»).

## 5. Coincidencias con 0.2

El brief (§7) pide nombrar toda curva a menos de 2 unidades de su par de 0.2
con la regla que la lleva ahí. Cada etapa anotó las suyas en una tabla
«Coincidencias con 0.2». Esta sección las junta (5.1) y agrega lo que encontró
la alarma de parecido, una medición independiente hecha al cierre (5.2).

### 5.1 Las que nombra la bitácora

Solo las que siguen vigentes en el dibujo de hoy. Al final van las que una
etapa posterior dejó sin efecto. Las filas marcadas **(después de la
comparación)** salen de etapas posteriores a la comparación con las losetas
originales (§8). Las marcadas **(cierre)** las encontró la alarma de parecido
y las nombró la bitácora en «cierre: alarma de parecido». Las marcadas
**(etapa extra)** salen de «etapa extra: ramales» o «etapa extra: pueblo
montado»; sus distancias las midió quien implementó cada etapa, no un agente
distinto, y la alarma no se volvió a correr después (§5.2).

| Qué | 0.2 | 0.4 | Diferencia | Regla que lo deja ahí | Sección |
|---|---|---|---|---|---|
| Muralla de la ciudad de un lado, la D | hondo 22 | hondo 22,5, control (50; 45) | media 0,29, máx. 0,5 | R2 + paso 4: 40 falla tres pruebas duras, 50 tapa el centro (50; 30), 45 es lo único de la retícula de 5 entre medio | «murallas-y-caminos», «Lo que quedó» y «Decisiones de quien dirige» |
| **(cierre)** Muralla de la L y del sur de la H | hondo 24 | hondo 22,5, la misma curva | media 0,87, máx. 1,5; los 50 puntos bajo 2 | La misma regla de la fila de arriba. El brief §2 da los dos hondos de 0.2, 22 y 24, como medidos de la caja | «murallas-y-caminos», «Lo que quedó»; «cierre: alarma de parecido», A1 |
| Muralla norte de la banda (F, G) | `Q50 60` | `Q50 60` | idéntica (0) | R2 + paso 4, por su excepción: el primero, 50, pasa todas las pruebas duras; se descartó por la cláusula del ancla de verdad mal (el granjero con el 23 % de su figura sobre la muralla), que es un juicio. El siguiente, 60, es el valor que el brief §2 da como medido de la caja («33 de pasto, como la caja») | ídem |
| **(cierre)** Camino de la puerta (S, T) | `M50 100 C50 92 54 86 52 78 C50 72 50 66 50 60` | `M50 100V55` | media 1,12, máx. 5,0 en la punta; 36 de 50 puntos bajo 2 | El ramal derecho, cortado en la muralla de tres lados en y = 55. No es el de 0.1 (llegaba a y = 74) | «murallas-y-caminos», «Lo que quedó», fila `GATE`; «cierre: alarma de parecido», A2 |
| **(cierre; ya no existe desde «ultima»)** Muro común de la I | `M0 0 L18 18` | `M0 0 L20 20` | media 0,08, máx. 2,83 solo en la punta; 48 de 50 bajo 2 | Desde `1bdaa090`: las murallas se separan en la esquina de la grilla donde se juntan las dos ciudades y el campo; la prueba la calcula desde `layoutOf("I", 0)`. **La regla se escribió después de saber el valor** y de que la alarma lo marcara; no se probaron otros puntos y el dibujo no cambió. La razón anterior era la torre que iba en (20; 20), que desde «ubicacion» va en (16,5; 16,5). Que vaya por la diagonal lo fuerza la forma de la loseta | «cierre: alarma de parecido», A3; «cierre: la regla del muro común de la I y lo heredado de 0.2» |
| **(caminos del 0.3)** Caminos de la L, la W, la X, la V, la J y la K | `WS`, `ES`, `WSc`, `toN`, `toE`, `toS`, `toW`, `lowE`, `lowS`, `lowW` | los mismos, letra por letra | 0 | **Ninguna regla: copiados de 0.2.** Decidimos reponerlos tal cual el 2026-12-29 (§7). La alarma no aplica: no hay curva nueva que medir | `docs/bitacora-0.4.md`, «caminos del 0.3» |
| **(caminos del 0.3 y casas del cruce)** Anclas de las fichas en la J, la K, la L, la W y la X | `SPOTS` de `e7d4c9db` | `SPOTS` horneado hoy (`dd583163`) | a 0,00, misma ficha y mismo giro: la W, R2 y R3 a 0°, y R1, R2 y R3 a 90°, 180° y 270°; la X, R1 a R4 en los cuatro giros; la J y la K, F4 en los cuatro giros; la K, R1 a 90° y 270°; la L, R1 a 0°, 90° y 180°, R3 a 90°, 180° y 270°, y el caballero C4 a 0°, 180° y 270°. En la V, ninguna. Las demás anclas de esas seis losetas, de 0,41 a 54 | Ninguna nueva: el levantamiento de siempre (la envolvente) corrido sobre los trazos copiados de 0.2, sin cambio. Como el camino es el mismo, las anclas de camino caen donde caían en 0.2. No se buscó | sonda de la corrección de textos tras «casas del cruce» (`baked.ts` de hoy contra el de `e7d4c9db`) |
| ~~**(etapa extra)** Ramales de la L, la W y la X~~ (sin efecto desde «caminos del 0.3») | ondulados: `toS` `M50 100 C50 90 55 84 53 74 C52 66 50 60 50 50` y sus pares; `lowE` en la L | `M50 100C50 94 56 91 50 85C44 79 50 76 50 70V50` y sus giros (la S del recto a escala 0,3 y derecho los 20 de adentro) | `toS` y `toN` 1,86 de media, 6,11 máx.; `toE` y `toW` 1,52 y 4,71. Ningún control coincide; solo las puntas, que son de la grilla. Contra el `lowE` de la L **no consta**: no se volvió a medir | La tercera lista: puntas de la grilla, tramo de adentro derecho por las casas del cruce, vaivén chico en los dos (2,67 el de 0.4; 3,47 y 2,20 el de 0.2). La lista se escribió sabiendo qué ganaba (§3). Se aparta más de 0.2 que el derecho de antes (1,56 y 0,98) | «etapa extra: ramales», «Coincidencias con 0.2» de la tercera lista |
| **(cierre)** `ROAD` | borde 10,2, relleno 7,4 | iguales | 0 | **Sin regla propia: heredado de 0.2.** El brief (R4) lo congela sin decir que es de 0.2 (0.1: 13 y 9,4). Quien dirige decidió dejarlo y declararlo heredado, sin inventarle una regla (brief §11, punto 13). No consta si 0.2 lo ajustó mirando la caja. De él salen `GATEHOUSE.block`, `GATEHOUSE.arch`, la caja de la granja y el aire de las casas del caserío; desde «ultima», también el medio lado de la plaza (`PLAZA_STEPS` usa `ROAD.edge / 2`: con el borde de 0.1, 13, saldría 5H en vez de 4H) y, por arrastre, el sitio de cada casa del caserío (desde «casas del cruce», `hamletSpot` mide el aire hasta la plaza y contra el borde del camino, `ROAD.edge / 2`; antes lo hacía `hamletReach`, que ya no existe) | «cierre: alarma de parecido», M1; «cierre: la regla del muro común de la I y lo heredado de 0.2» |
| **(cierre)** `INK` | 1; 0,8; 1,3 | iguales | 0 | **Sin regla propia: heredado de 0.2**, por la misma decisión. No es el de 0.1. De `INK.building` salen `SHIELD.edge` y las tintas de las franjas de la muralla | ídem, M2 |
| **(cierre)** `FRAME_GAP` | 2,5 | 2,5 | 0 | **Sin regla propia: heredado de 0.2**, por la misma decisión. 0.1 no lo tenía. Lo usaban `TWIN_AT` (la cuenta vieja, hasta «ultima»); lo usan la torre del encuentro de la I (`TWIN_MEET`, desde «ultima»), las torres corridas al borde del aire, el homenaje, la granja y el margen de las casas al marco | ídem, M3 |
| **(cierre)** Borde de la plaza | 1,4 | V = 1,4 | 0 | Un paso V. La bitácora lo tenía en la tabla de «coincide con HEAD, no con 0.2»; ya se corrigió | «ubicacion», «Coincidencias»; «cierre: alarma de parecido», M4 |
| Sentido de la S del recto | mitad oeste hacia el sur | igual | — | Orden fijo de la lista. Los dos sentidos empataban en todo y el orden se escribió **sin razón** | «caminos-y-esquina», «Al cerrar la etapa» |
| Primer control del codo abierto (O, P) | (90; 50) | (90; 50) | 0 | a = 90, el primero de su lista | ídem |
| Recto, mitad oeste | se aparta 9 al sur | se aparta 8,89 al sur | 0,11; curva D 2,11 y U 2,04 de media | El vaivén más cercano a un paso de retícula (10), regla que dio quien dirige tras nuestro pedido (§7) | «a-pedido-del-dueno», «Coincidencias» |
| `CHURCH.at`, la x | 50 | 50 | 0 | La puerta sobre el eje del ramal de la A | ídem |
| Campanario | cuerpo 11, alero 14,2 | cuerpo 11,2, alero 15 | 0,2; 0,8 | Medio cuerpo 3H y alero 4H, «como el homenaje» | ídem |
| Caja de la iglesia | 38,2 × 53,7 | 36,6 × 55,1 | 1,6; 1,4 | La tabla de piezas en pasos del módulo, más las salidas del paso 4 | ídem |
| `TOWER.body` | 3,6 | 3,75 | 4,2 % | Tapa el adarve: primer múltiplo de H | «piezas», «Coincidencias» |
| `TOWER.eave` | 5,3 | 5,625 | 0,325 | Un paso H sobre el cuerpo | ídem |
| `KEEP.top` | 7 | 7 | 0 | 5V, el primero que pasa las almenas | ídem |
| `KEEP.sag`, `bandFoot`, `body`, `eave` | 1,3; 6,4; 4,8; 6,6 | 1,4; 7; 5,625; 7,5 | 0,1 a 0,9 | Pasos V y H con razón escrita | ídem |
| `GATEHOUSE.block` | 5,4 | 5,625 | 4,2 % | Tapa el borde del camino (10,2): primer múltiplo de H | ídem |
| `GATEHOUSE.arch` | 2,9 | 3,75 | 0,85 | Deja pasar el relleno del camino (7,4) | ídem |
| `PINE.half`, `PINE.tip` | 5,8; 9 | 5,625; 8,4 | 3,0 %; 0,6 | Tan ancho como el cono de una torre; el centro de su caja | ídem |
| Patrón de las medidas a lo ancho | — | — | 7 de 8 | Siete de ocho cayeron en el múltiplo de H más cercano al valor de 0.2. Las razones miden lo mismo que la pieza de 0.2 tenía que tapar o dejar pasar. La bitácora dice que esto no prueba independencia | ídem, «Un patrón que hay que decir» |
| Homenaje de la P | (30; 29) | (30; 30) | 1,00 | El punto de la retícula de 5 más lejos de muralla y torres | «ubicacion», «Coincidencias» |
| Borde del escudo | 2,4 | 2,4 | 0 | Ribete V + tinta 1 | ídem |
| `SHIELD.foot` | 10 | 9,8 | 2,0 % | El 10 de 0.2 es el de 0.1; regla: la proporción de 0.1 llevada al paso V | ídem (y alarma, «comprobado») |
| Torres de la L y del sur de la H | L: (24; 17,5) y (76; 17,5); la H, su giro | L: (24,2; 16,5) y (75,8; 16,5); la H, su giro | 1,02 | 1/4 y 3/4 del largo, corridas al borde del aire | ídem |
| Torre izquierda de la E y la K | (25,5; 17,5) | (24,2; 16,5) | 1,64 | ídem | ídem |
| Casas del caserío de la W y la X (hasta «ultima») | — | — | 1,46 y 1,90; la W a 180°, 0,70; la L a 180°, 0,72 y 1,71 | Bisectriz de cada hueco, a 9H del cruce | ídem |
| **(«ultima»; sin efecto desde la junta)** Casas del caserío | las cuatro de esquina (x de ±11,5 a ±12,5, y de ±7,5 a ±10,5) y la quinta de la W en (0; −13,5), desde el cruce | diagonales en (±14,6; ±14,6); la del hueco de 180° de la W a 15 al norte o al sur, a 16,9 al este o al oeste | la de la W al norte a 1,5 de la quinta de 0.2; las diagonales a entre 5,14 y 7,75 | Bisectriz de cada hueco, a la menor distancia en pasos H con `HAMLET_GAP` de aire a la plaza. **Desde la junta de las dos últimas etapas esas posiciones ya no rigen:** las casas iban a 7/8 y se alejaban hasta no pisar el camino (diagonales a 11H o 12H; en la L hasta 14H; la del hueco de 180° de la W a 8H o 9H). Sus distancias a las casas de 0.2 no se midieron en esa junta; las midió después la revisión adversaria de los textos, con una sonda: la casa norte de la W a 0°, en (50; 35), quedaba a 1,50 de la quinta de 0.2; la siguiente, a 2,6; la media, 6,44. Tampoco rige eso: fila de abajo | «ultima: la I y la plaza»; «junta de las dos últimas etapas» |
| **(«casas del cruce», lo que rige)** Casas del caserío | ídem | 3/4, en el punto libre más cercano al cruce; respecto del cruce quedan en (±13,1; ±13,1), (±15; ±9,4) y (±15; ±11,2 o 11,3) en los huecos de 90°, y en la L a 90° y a 270° también (−11,2; −15) y (11,3; 15); (0; ±15) y (±15; 0) en los de 180° de la W. La más lejana, a 18,78 del cruce | Medido después, contra la casa de 0.2 más cercana en la misma loseta y el mismo giro: 1 de 36 bajo 2, la W a 0°, casa norte en (50; 35), a 1,50 de la quinta casa de 0.2 en (50; 36,5) (la misma casa y la misma distancia que en la junta). 6 bajo 3, ninguna bajo 1; mínima 1,50, media 3,82, máxima 6,63 (la L a 90°, (33,8; 35) contra (32,5; 41,5)). La escala, a 0,01 de la quinta casa (0,74) y a 0,05 y 0,09 de las de esquina. Medido contra la tabla de 0.2, que es la misma de 0.3 (`VILLAGE` y `FIFTH_HOUSE` iguales en `tiles-v0.2.1`, `tiles-v0.3.0`, `467fb177` y `e7d4c9db`) | «Lo más cerca del cruce que quepa» (`hamletSpot`). **No llegó ahí sola:** quien dirige la eligió a ojo entre cuatro candidatos, con nuestro 0.3 al lado, por parecérsele; el 0.3 trae las casas que 0.2 puso mirando la caja. Es parecido buscado contra el dibujo anterior (brief §11, punto 18) | «casas del cruce» |
| **(después de la comparación hasta «ultima», y otra vez desde «casas del cruce»)** `HAMLET_SCALE` | 0,74 (quinta casa de la W; las cuatro de esquina, 0,66 y 0,70) | 0,75 (en «ultima», 1; en la junta de las dos últimas etapas, 7/8; **desde «casas del cruce», 0,75 otra vez, fijo, por decisión de quien dirige a pedido nuestro**) | hoy: 0,01 contra la quinta casa (0,74), 0,05 y 0,09 contra las de esquina (0,70 y 0,66); media casa por casa 0,066 (en la junta, a 7/8: de 0,135 a 0,215) | Hasta la junta, la mayor de 1, 7/8, 3/4 que pasaba las pruebas duras (con la plaza de 6H dio 3/4). La lista sale de «casas más grandes si caben», que quien dirige mandó después de mirar las losetas originales. Desde «casas del cruce», fija en 3/4: ya no sale de la lista | «ajustes de la comparación: ramales y cruce», «Coincidencias»; «casas del cruce» |
| **(después de la comparación; hasta «ultima»)** `HAMLET_REACH` | de 13,5 a 19,55 | 16,875 | 0,725 de 17,6 | Radio + medio alto, al paso H de arriba | ídem |
| **(«ultima»)** La I | muro común `M0 0 L18 18` y cuadráticas `Q59 33` y `Q42 59` | la tapa de la E (`M0 0Q50 45 100 0`) y su espejo | norte: media 1,24, máx. 4,12 contra el muro común más la muralla norte de 0.2; oeste: media 2,72, máx. 4,49. Contra la sola cuadrática de 0.2 (sin el muro): 2,47 y 4,16 | La tapa de la E, que es la de todas las ciudades de un lado (brief §11, punto 14) | «ultima: la I y la plaza» |
| **(«ultima»)** Casas del pueblo de la I | 11 casas (`TOWNS` de `e7d4c9db`) | 6 casas (`TOWNS` de hoy) | dos bajo 2: la de (7,5; 35), a 0,5, queda a 0,73 de la de 0.2 en (6,8; 35,2); la de (31,9; 8,4), a 0,5, a 1,94 de la de (30,8; 6,8). Las otras cuatro, de 3,16 a 4,60 | La regla del pueblo (calles, cuota y casas que se montan; brief R5 y §11, punto 4), en la franja angosta de cada tapa. No se buscó | sonda de la corrección de textos tras «casas del cruce»; «ultima: la I y la plaza» solo dice que `TOWNS` de la I cambió |
| **(«ultima»)** Plaza del cruce | óvalo de 17 × 12, con pozo | cuadrado de medio lado 7,5, esquinas de radio 1,875 | media 5,74, máx. 9,5 entre los dos contornos | Menor múltiplo de H que sobresale 1,5 px a 56 px del borde del camino | ídem |
| Arbusto de la A | (84; 88) | (85; 90) | 2,24 | El barajado de «AF3» | «junta-paisaje», §3 |
| Arbusto de la H | (40; 53) | (40; 50) | 3 | El barajado de «HF3» | ídem |
| **(etapa extra)** Casas de la G, la N y la P | 20, 16, 16 (poblador de 0.2 sobre las murallas de 0.4, `8395b686`; el 0.2 original no se midió) | 15 | dentro del rango de 0.2 (15 a 27) | Cuota 15 con c = 3; la G llega entera, la N y la P con casas chicas | «etapa extra: pueblo montado», «Coincidencias con 0.2» |
| **(etapa extra)** Casas de la Q, la R, la S y la T | 18, 22, 18, 21 (ídem) | 19, 21, 19, 20 | 1 cada una | Cuota con c = 3; llegan enteras | ídem |
| **(etapa extra)** Suelo cubierto por casas, ciudades grandes | 33 a 42 % en C, F, G, M, O, Q, R, S, T; 28 % en la N (ídem) | 31,1 a 34,2 %; la N 28,1 % | la N, 0,1 | Las cajas suman cerca de suelo / 3 cuando la ciudad llega a su cuota; la N llena con chicas y queda bajo el 33 %. «Casi igual a 0.2, por la regla, no buscado» | ídem |
| **(etapa extra)** Suelo cubierto, ciudades de un lado | D 22 %, L 20 %, J 22 % (ídem) | D y L 22,8 %; J 22,3 % | 0,3 a 2,8 | Dos casas de 3/4 en la D y la L (de «ajustes-pueblo»); la J entra por la etapa extra: cuota 3, una de 3/4 y dos de 1/2 | ídem |
| **(etapa extra)** Que las casas se monten, con una tabla para los cuatro giros | sí, las cajas se cruzan hasta el 17 % | sí, con otra regla (solo muro, nunca techo, a lo más medio muro; pies a menos de V, lado a lado) y otro orden de pintado (casa por casa, por el pie) | — | La regla de quien dirige, escrita antes de ver resultados. El 17 % de 0.2 no se usó | ídem |
| **(después de la comparación)** Tonos de color | — | 10 tonos a 3 puntos de L o menos, de día o de noche | de −2,4 a +2,2 | Seis son tonos de 0.1 sin mover (muro de casa, piedra, camino de noche, muralla de noche) y cuatro son pasto hondo y claro, base ± D. D = 4 se eligió habiendo leído la paleta de 0.2 | «ajustes de la comparación: color», «Coincidencias»; «color», «Tonos derivados» |
| Pasto, matas, hojas, tinta, escudo, marco, canto | iguales | iguales | 0 | Base de 0.1, que 0.2 no tocó | ídem |
| Envolvente acostada | — | `poly7a` | — | Se eligió, entre dos, el que menos mueve las anclas de la tabla de 0.3.1 | «envolvente», «Origen, dicho entero» |

Coincidencias que una etapa posterior dejó sin efecto: las torres de la puerta
(dejaron de ser tabla en «ubicacion» y hoy quedan a entre 3,10 y 5,41 de las
de 0.2); la plaza de 8H («a-pedido-del-dueno»), que pasó a 6H y desde «ultima» es cuadrada; el paso entre calles
del pueblo en hileras, 12,6 contra 12,5 («pueblo»), que se borró con las
hileras. Desde la etapa extra: los ramales derechos de la L, la W y la X, que
eran exactamente los de 0.1 y quedaban a 0,98, 1,56 y 1,70 de 0.2 (B1); las
casas de la C (26 contra 27 de 0.2; hoy 30, fuera del rango) y las de la Q, la
R, la S y la T con c = 3,5 (16, 18, 16, 17). Desde «caminos del 0.3»: el
ramal con vaivén de la L, la W y la X (la fila tachada de arriba) y el codo en
cuarto de círculo de la J, la K y la V, que se borraron porque volvieron los
trazos de 0.2. La fila de las casas del caserío de la W y la X se midió con el
ramal derecho; con los caminos de 0.2 y el cruce de la L en (50; 55) no se
volvió a medir contra 0.2.

Lo que la etapa extra deja fuera del rango de 0.2: la C en casas (30 contra
27), la F, la M y la O en casas (13 y 14, bajo 15), la P en suelo cubierto
(26,4 %), la E, la H, la I y la K en suelo cubierto (15,2 a 16,5 %) y todas
las ciudades de un lado en casas (2 a 3 por ciudad). El total, 216 por giro
contra 250.

### 5.2 Lo que encontró la alarma de parecido

Al cierre, un agente distinto midió la distancia entre el dibujo de hoy y 0.2,
como pide el brief §7. Es una medición independiente de las tablas de arriba.
Su método, dicho por él: scripts propios fuera del repo; los valores de 0.4
sacados del código actual; los de 0.2 y 0.1 copiados a mano como texto con
`git show`; en cada curva, 50 puntos por largo y la distancia al trazo del otro
en los dos sentidos. No corrió las pruebas duras con los candidatos
descartados: las razones del tipo «40 falla tres pruebas» no las volvió a
comprobar. Sí rehízo el orden de la lista de R2, pasos 1 a 3, para la ciudad de
un lado y para la banda, y coincide con lo escrito.

Su veredicto, tal cual:

> La alarma salta en 9 casos que no están bien nombrados: 3 de severidad alta
> (curvas), 4 media (medidas) y 2 baja (textos de la bitácora). Todo lo demás
> que dispara la alarma está nombrado con su regla, y los números de la
> bitácora coinciden con los que medí.

Las curvas que quedan bajo 2 de media, según la alarma. Caminos: los ramales
de la W y la X (0,98 y 1,56), el ramal este de la L contra `lowE` (1,70) y la
puerta de la S y la T (1,12); el recto de la D (2,11) y la U (2,04) quedan
apenas encima. Murallas: la D (0,29), el norte de la F y la G (0, idéntica), el
sur de la H y la de la L (0,87) y el muro común de la I (0,08; desde «ultima» ya no existe, y la muralla norte nueva de la I queda a 1,24, medida por quien implementó esa etapa). Ninguna
posición, granja, pino ni arbusto queda a menos de 2 sin estar nombrada. En la
paleta, todos los tonos que disparan están en la tabla de la bitácora.

Los números de este párrafo y de la tabla de abajo son los de la alarma, al
cierre, antes de la etapa extra. La alarma no se volvió a correr después: los
ramales de hoy no los midió un agente distinto (§5.1).

Los nueve casos, con lo que sugiere para cada uno. Desde la vuelta de
arreglos del cierre, los nueve están nombrados en la bitácora («cierre: alarma
de parecido») y en la tabla del §5.1, sin cambiar el dibujo. Cuatro quedaron
sin regla al cierre: A3, M1, M2 y M3. Qué pasó después con cada uno, abajo.

| Id | Severidad | Qué encontró | Arreglo que sugiere |
|---|---|---|---|
| A1 | alta | Las murallas de la L y del sur de la H (hondo 22,5 en las siete ciudades de un lado) quedan a 0,87 de media y 1,5 de máxima del hondo 24 de 0.2; los 50 puntos quedan a menos de 2. La bitácora solo nombra «22,5 contra 22» (la D). El 24 aparece solo como valor viejo. El brief (§2) pone «hondos 22 y 24» entre lo que 0.2 trajo midiendo. La regla sí está escrita y se sostiene. El comentario de `CAP_DEPTH` en `tiles.ts` no nombra ninguna de las dos coincidencias | Nombrar en la bitácora y en `tiles.ts` las dos distancias (0,29 a la D; 0,87 a la L y al sur de la H) con su regla. La curva no cambia |
| A2 | alta | El camino de la puerta (S, T), `M50 100V55`, queda a 1,12 de media (máxima 5,0 en la punta) del de 0.2; 36 de 50 puntos a menos de 2. No coincide con 0.1 (llegaba hasta y = 74). La regla está escrita (el ramal derecho, cortado en la muralla de tres lados en y = 55), pero no aparece en ninguna tabla de coincidencias | Nombrarla con esa regla |
| A3 | alta | El muro común de la I, `M0 0 L20 20`, va sobre la misma diagonal que el `L18 18` de 0.2: media 0,08, máxima 2,83 solo en la punta. La bitácora pone (18; 18) y (20; 20) lado a lado sin decir que es una coincidencia. La razón escrita de (20; 20) es dónde cabía la torre de entonces; desde «ubicacion» esa torre va en (16,5; 16,5). Hoy ninguna regla vigente elige ese punto | Nombrar la coincidencia y escribir qué regla vigente elige el punto donde se separan las murallas, o rehacerlo con una |
| M1 | media | `ROAD` {borde 10,2; relleno 7,4} es exactamente el de 0.2, no el de 0.1 (13 y 9,4). Entró con `25bd5f5b`. El brief (R4) lo congela, pero no lo pone entre lo que trajo 0.2. De él salen valores de 0.4: `GATEHOUSE.block`, `GATEHOUSE.arch`, la caja de la granja y el aire de las casas del caserío | Nombrar el origen (0.2) en la bitácora y en el brief, y que quien dirige decida si es razón propia de 0.2 o un valor ajustado |
| M2 | media | `INK` {1; 0,8; 1,3} es exactamente el de 0.2. 0.1 usaba 0,9 en general, 1,2 en torres y puerta, 1,4 en la posada, 1,5 en la iglesia y 1,8 en la cruz. De `INK.building` salen `SHIELD.edge` y las tintas de las franjas de la muralla | Agregarlo a las coincidencias con su origen y su razón, o rehacerlo desde 0.1 |
| M3 | media | `FRAME_GAP` = 2,5 es igual al de 0.2; 0.1 no tenía esa constante. Lo usan `TWIN_AT`, las torres corridas al borde del aire y el margen de las casas al marco | Nombrarlo con su origen y su razón, o derivarlo del módulo |
| M4 | media | El borde de la plaza (1,4) es igual al de 0.2, pero la bitácora lo pone en la tabla «coincide con HEAD, no con 0.2». La regla (un paso V) se sostiene; ponerla en esa tabla es falso | Pasar la fila a la tabla de coincidencias con 0.2 |
| B1 | baja | La bitácora dice que el ramal derecho «no coincide» con 0.2, pero queda bajo 2 (0,98 y 1,56 en la W y la X; 1,70 en la L). La explicación: `M50 100V50` y sus giros son exactamente los ramales de 0.1, base propia. Eso no se dice en ninguna parte | Cambiar «no coincide» por: queda bajo 2 de 0.2, y es exactamente el ramal de 0.1 |
| B2 | baja | Una tabla de «piezas» llama «0.2» a valores de HEAD `0725ccd1`, que es un commit de 0.4: las torres de la puerta (∓7,9; 21) y (±10,6; −2); las de 0.2 son (∓7,1; 21) y (±10,6; −1,8). Hoy esas torres quedan a entre 3,10 y 5,41 de las de 0.2 y no disparan | Corregir el rótulo de esa columna |

Lo que quedó de cada uno, hoy:

| Id | Hoy |
|---|---|
| A1 | Nombrado con su regla (R2 + paso 4 + retícula de 5), también en el comentario de `CAP_DEPTH`. Sigue |
| A2 | Nombrado con su regla (el ramal derecho cortado en la muralla de tres lados). Sigue: la puerta no ondula |
| A3 | Tiene regla desde `1bdaa090` (la esquina de la grilla donde se juntan las dos ciudades y el campo), **escrita después de saber el valor**. La curva no se rehízo y sigue a 0,08 de 0.2 |
| M1, M2, M3 | Quien dirige los deja como están y los declara heredados de 0.2, sin regla propia (brief §11, punto 13). Siguen iguales a 0.2 |
| M4 | Nombrado con su regla (un paso V). Sigue |
| B1 | Ya no aplica: en la etapa extra el ramal de la L, la W y la X dejó de ser el de 0.1 y pasó a ondular (1,86 y 1,52 de 0.2, en el §5.1, medidas por quien implementó la etapa). Desde «caminos del 0.3» es el de 0.2, a distancia 0 |
| B2 | Corregido con una nota en la tabla de «piezas» |

Sobre `ROAD`, `INK` y `FRAME_GAP`: los comentarios de 0.2 (`e7d4c9db`,
`fixtures.ts`) no dicen cómo se eligieron esos números. Si se midieron sobre el
arte oficial o salieron de una razón propia, **no consta**.

Lo que la alarma comprobó y encontró bien, en corto: la D y la banda, con sus
listas rehechas; el recto de la D y la U, sobre el umbral y nombrado igual; las
torres, el homenaje, el caserío, las medidas de las piezas y del caserío y el
escudo de las tablas de arriba, con los mismos números; ningún árbol ni granja
bajo 2 sin nombrar; los 22 tonos que disparan a 3 puntos o menos, todos en la
tabla de color. Igual a 0.1 (base propia, no alarma): 13 claves de la paleta
por modo, los cuatro ramales (hasta la etapa extra; hoy ya no), `HOUSE_HALF`,
el marco y el canto, y el sitio del arbusto de la H. No son de 0.1: las murallas, los codos, el recto, el camino de
la abadía, el de la puerta, los escudos, las torres, `ROAD` ni `INK`.

## 6. Decisiones tomadas con el resultado a la vista

Cada vez que quien dirige cambió una regla después de ver cómo quedaba, la
bitácora lo dice. Ninguna usó medidas del arte oficial. Se decidieron mirando
láminas de antes y de después; en las primeras etapas la de antes era 0.3, el
dibujo ajustado al arte oficial, y algunas razones lo comparan con 0.3 (abajo).
Las marcadas como posteriores a la comparación del §8 se decidieron además
después de mirar las losetas originales.

| Decisión | Qué pedía la regla | Qué quedó | Sección |
|---|---|---|---|
| Paso 4 de R2 | No existía | Aprobado y llevado al brief (§11) | «murallas-y-caminos», «Decisiones de quien dirige» |
| Recto | Una cúbica con dos controles corridos | Una S de dos cúbicas: el quiebre de 18,4° en el borde se veía al juntar losetas. Todo camino cruza el borde en ángulo recto | ídem |
| Esquina recta | La cumplía | Descartada por ser la única muralla sin curva; dos codos, como ya tenía 0.1 | ídem |
| Ramal ondulado | Derecho salvo que falle una prueba | Provisorio; después quedó derecho («piezas», «El ramal»). En la etapa extra volvió a ondular (abajo) | ídem |
| Punta de la torre | Cono equilátero, 16,8 | 14, por el paso 4 llevado a una medida | «piezas», «Al cerrar la etapa» |
| Homenaje | Umbral de 12 celdas | El umbral es condición necesaria; lo llevan C, N y P | «ubicacion», «Al cerrar la etapa» |
| Caserío con plaza de 7,5 | Plaza redonda con pozo | No se dio por bueno: se leía como rotonda, las casas quedaban sueltas y «el cruce perdió presencia frente al de 0.3». Plaza de 8H | ídem; «a-pedido-del-dueno» |
| Nave de la iglesia | Dos salidas nombradas | Una tercera salida: 11H, el primero de la lista que pasa | «a-pedido-del-dueno», «Al cerrar» |
| Límite de legibilidad del caserío | No estaba en el brief | 1,5 px a 56 px; por eso la L lleva 2 casas | ídem |
| Camino de la abadía | Llega al centro | Se dibuja hasta donde su eje entra a la iglesia. Lo hizo a mano quien dirige y no pasó por los dos revisores de la etapa. Estaba previsto que lo revisara el panel del cierre; no consta que se haya hecho | ídem |
| Tinta | 4,5 de contraste | 3: un contorno es un gráfico, no texto | «color-2», decisión 1 |
| Sentido del ajuste de color | El que acerca primero | Gana la paleta que menos tonos de 0.1 mueve | «color-2», decisión 2 |
| D = 4 de los tonos derivados | Paso fijo | Aceptado, sabiendo que se eligió habiendo leído la paleta de 0.2 | «color-2», «Lo que se acepta» |
| Granja, tres versiones | Umbral de área | Solo en losetas de puro camino, junto a su camino (U y V) | «paisaje-2»; «junta-paisaje», §2 |
| Pueblo en hileras | Calles con paso fijo | Descartado: se veía como plantación, la N y la P quedaban casi vacías y «se pierde el pueblo apretado». La misma sección dice que llenar la ciudad «lo trajo 0.2 mirando la caja». Reparto por cuota con tres tamaños | «pueblo-2» |
| **Después de la comparación:** umbral entre áreas | 1,5 de día, 1,3 de noche | 1,3 siempre; el suelo de la ciudad vuelve al tono de 0.1 | «ajustes de la comparación: color» |
| **Después de la comparación:** cruce | Plaza de 8H | Plaza de 6H sin pozo, casas de 3/4 | «ajustes de la comparación: ramales y cruce» |
| **«Ultima»:** cruce | Plaza redonda de 6H, del color de la ciudad, casas que la tocan | Plaza cuadrada de camino, medio lado 4H; casas con `HAMLET_GAP` hasta ella (de tamaño 1 en esa etapa; 7/8 en la junta con «caminos del 0.3»; 3/4 desde «casas del cruce»). Regla de quien dirige, escrita con una maqueta hecha a mano sobre nuestro dibujo a la vista, después del panel de la lámina | «ultima: la I y la plaza» |
| **«Ultima»:** la I | Muro común hasta (20; 20) | Dos tapas de la E que se tocan solo en la esquina; tres torres, una en el encuentro. Retira la regla de `TWIN_AT`. Misma forma de decidir que el cruce | ídem |
| **Después de la comparación:** pueblo | Un solo c mandado por las ciudades de un lado | Cambia quién elige c y el resto de los tercios va a las casas grandes. El total no sube (186 por giro) | «ajustes de la comparación: pueblo» |
| **Después de la comparación:** ramales con vaivén | Derechos | Se probaron cuatro variantes; ninguna dejó sitio a las casas del cruce. Siguen derechos | «ajustes de la comparación: ramales y cruce» |
| **Después de la comparación:** al juntar | — | «Radio primero, escala después» en el cruce; la L sigue con dos casas; no hay otra vuelta sin que la pidamos | «junta de los ajustes de la comparación» |
| **Etapa extra:** si se corre | No había otra vuelta sin que la pidiéramos | Decidimos correrla, a propuesta de quien dirige: ramales con vaivén y ciudades más llenas antes de cerrar. El diálogo que llevó a esa decisión no está en el repo; la bitácora la registra a partir de lo que cuenta quien dirige, que es la única fuente | «junta de la etapa extra» |
| **Etapa extra:** pueblo montado | Lo pintado de dos casas no se toca | Las casas pueden montarse (solo muro, nunca techo, a lo más medio muro) y se pintan por capas; c de 3,5 a 3, de 186 a 216 casas por giro. La regla y el presupuesto de peso se escribieron antes de ver resultados | «etapa extra: pueblo montado» |
| **Etapa extra:** ramales, primera y segunda lista | Ramal «medio recto»; después el recto entero a media escala a lo largo | Las dos fallaron la prueba del caserío | «ajustes de la comparación: ramales y cruce»; «etapa extra: ramales» |
| **Etapa extra:** ramales, tercera lista | — | **Quien dirige probó antes 0,4 y 0,3 con horneado y suite y miró un dibujo propio**; después escribió la lista sabiendo qué ganaba. Quedó s = 0,3, con una excepción escrita a R1; los caminos pasan a cinco piezas | «etapa extra: ramales», «Tercera lista» |
| **Caminos del 0.3** | Regla propia para todo camino (R4); ya habíamos elegido una vez rehacer por regla (§7) | Se reponen tal cual los trazos de 0.2 en la L, la W, la X, la V, la J y la K. Lo decidimos nosotros sobre una maqueta (original, 0.3 y candidatos de regla propia lado a lado), sabiendo que este documento diría que esos trazos se hicieron midiendo el juego original. Quien implementó no vio la maqueta ni imágenes del juego | `docs/bitacora-0.4.md`, «caminos del 0.3» |
| `TWIN_AT` | Sin regla vigente desde «ubicacion» | Regla nueva (la esquina de la grilla donde se juntan las dos ciudades y el campo), **escrita después de saber el valor**; el dibujo no cambió. Retirada en «ultima» (fila de arriba) | «cierre: la regla del muro común de la I y lo heredado de 0.2» |
| `ROAD`, `INK`, `FRAME_GAP` | Sin regla propia | Se quedan y se declaran heredados de 0.2; no se les inventa regla | ídem |
| Iglesia no centrada, homenaje que no mira las anclas, una sola torre en el muro común de la I (esta última, hasta «ultima»: el muro común ya no existe) | R5 y R6 | Aceptadas como excepciones por quien dirige. Lo cuenta quien dirige en el encargo de la vuelta de textos; no pasó por revisores | brief §11, punto 11; «junta de la etapa extra» |
| Junta de la etapa extra | — | Quien dirige resolvió a mano los choques de `README.md`, `src/tile-houses.test.ts`, `src/tiles.test.ts` y `src/tiles.ts`, y pegó los topes de peso al caso nuevo. No pasó por revisores | «junta de la etapa extra» |
| **Junta de las dos últimas etapas:** caserío | La casa a la distancia que pide la plaza | Además se aleja por su bisectriz hasta no pisar el camino; escala 7/8 (a 1 cae una prueba: la ficha del ladrón de la L a 0°, R3). **Escrita por quien dirige con la prueba en rojo y después de medir con una sonda: se sabía que pasaba.** No se probaron otras formas. Quien dirige también resolvió a mano los choques de la junta y pegó los topes. No consta que haya pasado por revisores | «junta de las dos últimas etapas» |
| **Casas del cruce** (a pedido nuestro) | La de la junta: 7/8, alejándose por la bisectriz | 3/4 fijo, en el punto libre más cercano al cruce (`hamletSpot`). Quien dirige avisó, sobre la lámina de la junta, que las casas quedaban más grandes y separadas que en el 0.3; pedimos ajustarlas y cerrar con eso. **Quien dirige eligió a ojo, entre cuatro candidatos sobre nuestro dibujo, el que más se parecía a nuestro 0.3**, que trae las casas que 0.2 puso mirando la caja. Parecido buscado contra el dibujo anterior. No consta que haya pasado por revisores | «casas del cruce»; brief §11, punto 18 |

El brief resume estas decisiones en su adenda del 2026-12-29 (noche), al final
del §11; los puntos 4, 6 y 7 y los nuevos 11, 12 y 13 llevan la marca «(2026-12-29,
etapa extra)»; los 14 y 15 llevan «ultima», el 16 «caminos del 0.3», el 17
«junta de las dos últimas etapas» y el 18 «casas del cruce».

## 7. Lo que pedimos

Tras las láminas de «ubicacion», preferimos la iglesia anterior y, en la U y
la V, la forma de camino de las versiones anteriores, que juzgamos mucho más
exacta. Esa
exactitud venía de medir la loseta real, y eso se sabía al decidir. Había dos
salidas: restaurar los trazos de 0.3 con esa salvedad, o rehacer por regla
propia acercando el carácter. Decidimos lo segundo (bitácora, «ubicacion», «Lo
que pidió el dueño del dibujo»).

- **La iglesia** recuperó las proporciones de la anterior (torre alta, nave
  compacta, puerta donde llega el camino). La anterior se había dibujado
  mirando el juego original. Se tomaron solo esas proporciones, dichas con
  palabras; las medidas son propias, en pasos del módulo, y el trazo no se
  restauró.
- **Los caminos recto y curva** se rehicieron para parecerse más, por regla
  propia: el recto, una S con un vaivén de 8,89, el más cercano a un paso de
  retícula; la curva, un cuarto de círculo. El vaivén de 0.2 era 9: la regla
  que llevó ahí la dio quien dirige después de nuestro pedido, hecho sobre
  las láminas de antes (0.3) y de después (§5.1).
- Ningún número de 0.2 ni de 0.3 se miró para elegir; se leyeron después para
  las coincidencias (bitácora, «a-pedido-del-dueno», «Reglas» y B-M1, B-M2).

Nuestra conclusión, anotada después: todos los caminos y curvas de 0.4
quedaron más rectos, y las versiones anteriores eran lo más
parecido a las losetas reales (bitácora, «Lo que dijo el dueño al ver la lámina de "a pedido del
dueño"»).

**La segunda vez decidimos lo contrario.** El 2026-12-29, sobre una maqueta
(la loseta original, el 0.3 y candidatos de regla propia dibujados a ojo, lado
a lado), descartamos el ramal con vaivén: ondulaba de más y se alejaba de los
trazos anteriores, que juzgamos los más cercanos a las losetas originales.
Para los cruces (L, W, X) y para la curva (V, J, K) optamos por reponer el
trazo exacto del 0.3. Lo hicimos sabiendo que esos trazos se hicieron midiendo
el juego original y que este documento lo diría. El diálogo que llevó a esa
decisión no está en el repo; la bitácora («caminos del 0.3») la registra a
partir de lo que cuenta quien dirige en el encargo de esa etapa, que es la
única fuente. Quien implementó esa etapa no vio
la maqueta ni ninguna imagen del juego: copió los trazos como texto desde
`git show`, del `src/tiles.ts` de la etiqueta `tiles-v0.3.0`. El recto (D, U), el codo
abierto (O, P) y el ramal derecho (A, S, T) siguen por regla propia.

## 8. La comparación con las losetas originales

- El proyecto aportó una carpeta con las imágenes de las losetas del juego
  original y encargó compararlas al terminar: caminos, castillos y detalles.
- Quien dirige las comparó a ojo, una vez, lado a lado con el dibujo 0.3 y el
  0.4 de cada loseta, con el 0.4 ya completo (commit `ef7f051d`).
- No se midió nada sobre las imágenes ni se corrió ningún comparador. Los
  agentes que escriben el código no las vieron.
- Lo que cambió por ella, con reglas propias, en la primera vuelta: el color
  (umbral único de 1,3), el cruce (plaza de 6H sin pozo; desde «ultima», cuadrada) y el pueblo (quién
  elige la cuota, el resto a las casas grandes). Lo que se intentó y no salió
  en esa vuelta: los ramales con vaivén. Lo que se decidió no tocar: la curva,
  el recto, el codo abierto, las murallas y en qué losetas va la granja;
  copiar eso último «sería calcar una decisión del original».
- Después vino la etapa extra (§3): las casas se montan (216 por giro) y los
  ramales de la L, la W y la X pasaron a ondular en la parte de afuera (hasta
  «caminos del 0.3», que repuso los de 0.2). Tampoco en ella
  se midió nada sobre las imágenes, y los agentes que la implementaron no las
  vieron. Pero quien dirige, que sí las vio en esta comparación, también tocó
  el código de la etapa extra: probó 0,4 y 0,3, resolvió la junta a mano,
  pegó los topes y escribió la regla y la prueba de `TWIN_AT` (§3).

Bitácora, «Comparación con las losetas originales», las tres secciones
«ajustes de la comparación», «etapa extra: ramales», «etapa extra: pueblo
montado» y «junta de la etapa extra».

**El 0.4 se parece menos al original que el 0.3.** El 0.3 se parecía más
porque se midió sobre el original. El 0.4 no mide nada contra el arte oficial.
Restaura una sola cosa de 0.2: los caminos de la L, la W, la X, la V, la J y
la K, por decisión nuestra (§7); en esas seis el camino vuelve a ser el
medido. Y en «casas del cruce» quien dirige eligió, a ojo, las casas del caserío que
más se parecían a las del 0.3 (§11): no restaura números, pero es parecido
buscado. Las diferencias que la comparación dejó a la vista y que siguen: las
murallas más regulares y menos hondas; ciudades más ralas (216 casas por giro
contra 250 del poblador de 0.2 corrido sobre las murallas de 0.4, `8395b686`;
el 0.2 original no se midió); el recto de la D y la U, de regla propia. La
curva más limpia (el cuarto de círculo) y el ramal que ondulaba solo en los 30
de afuera ya no están.

## 9. La tabla de celdas 5×5

`LAB_LAYOUT` (en `src/tiles.ts`) dice, para cada tipo de loseta de Carcassonne
Lab, qué hay en cada una de sus 25 celdas (ciudad, camino, campo, monasterio o
cruce) y a qué pieza pertenece. Es un dato de juego, no dibujo. Viene de un
proyecto de terceros: es copia literal de la columna «Feature layout» del
catálogo de losetas de `docs/game-url-format.md`, del repositorio
`DavidEGx/carcassonne-lab`. Las 24 filas se compararon una por una con ese
documento el 2026-12-30: son iguales y están en el mismo orden.

`LAB_LETTER` no viene de Lab: dice qué letra de este paquete corresponde a
cada tipo 1–24 de Lab, y se armó aquí.

Carcassonne Lab se publica bajo `GPL-3.0-only`: lo dicen su `LICENSE`, su
`package.json` y su README, comprobados el 2026-12-29. Ese día decidimos
que este paquete entero use la misma licencia; así la tabla entra bajo
sus propios términos, con crédito en `NOTICE.md`, sin un permiso aparte.

Lo que hubo antes de esa decisión, dicho entero. El brief §3 dice que la
tabla «se usa con autorización de su autor». Lo que hay es menos que eso: una
comunicación informal de quien escribió Lab a este proyecto, según la cual Lab
es código abierto y libre. No hay registro escrito de ella: la única fuente es
lo que cuenta este proyecto (losetario), y su fecha y su medio **no constan**.
No es una autorización
documentada. Nunca se pidió ni se obtuvo permiso para publicar la tabla bajo
otra licencia. Con
`GPL-3.0-only` ese permiso no se necesita.

Antes de esta decisión el paquete no declaraba licencia, y las versiones 0.1,
0.2 y 0.3 ya traían la tabla (desde `b272306d`).

## 10. Herramientas

- El código y los textos de 0.4 los escribió Claude (un modelo de IA de
  Anthropic) con agentes que parten sin contexto, siguiendo el brief y
  nuestros pedidos (brief §8). Nosotros encargamos el dibujo, hicimos pedidos
  sobre las láminas y tomamos las decisiones que este documento nos atribuye.
- 0.1 y 0.2 también se hicieron con un asistente de IA, según sus commits
  (`b272306d`: «Claude Code»; `25bd5f5b`: «Claude Fable 5.2»).
- Las revisiones las hicieron agentes de IA con contexto limpio, casi siempre
  dos por etapa, y cada vuelta de arreglos quedó anotada en la bitácora. Al
  cierre, otro agente midió la alarma de parecido (§5.2). Las dos etapas de la
  etapa extra pasaron por revisión en su copia (ramales: dos revisores; pueblo
  montado: hallazgos B-R1 y B-R2, cuántos revisores no consta). **No pasaron por
  revisores:** la junta de la etapa extra (los choques resueltos a mano y los
  topes de peso), la regla de `TWIN_AT` y su prueba, la decisión sobre `ROAD`,
  `INK` y `FRAME_GAP`, la aceptación como excepciones de las tres diferencias
  con R5 y R6 (brief §11, punto 11), el cambio de texto del punto 6 del brief
  («si no cabe»), y esta puesta al día de los textos, al momento de
  escribirla. Tampoco consta que hayan pasado por revisores la junta de las
  dos últimas etapas (la regla del caserío, los choques resueltos a mano y los
  topes) ni «casas del cruce» (la regla elegida a ojo y sus pruebas); los
  textos de la junta sí los leyó después una revisión adversaria, cuyos
  hallazgos se corrigieron tras «casas del cruce». La sección de la bitácora sobre `TWIN_AT` dice que «lo mira el
  panel del cierre»; no consta que lo haya mirado.
- **No hubo revisión de una tercera persona ni de un abogado.** En la
  bitácora constan nuestros pedidos y conclusiones sobre las láminas de
  «ubicacion», de la etapa 5 (§7) y de la junta de las dos últimas etapas
  («casas del cruce»). También consta que el proyecto aportó las imágenes
  originales para la comparación. **No hay registro** de una revisión del
  proyecto sobre la lámina final de las 24 después de los ajustes, que es lo
  que pide el brief §10.7. El panel de revisión no miró láminas: los agentes no ven
  imágenes. Si alguien más las vio, no consta.

## 11. Lo que queda abierto

Lo que sigue pendiente:

- **El camino de la abadía (A) y el de la puerta (S, T) siguen derechos.**
  Llegan a una puerta; no se probaron con vaivén («etapa extra: ramales»).
- **Ciudades de un lado con 2 casas.** La D, la E, la K y la L llevan 2; la H,
  2 por ciudad; la J, 3; la I, 3 por ciudad. Montarse no les sumó casas (salvo
  la J). En total quedan 216 casas por giro, contra 250 del poblador de 0.2
  («etapa extra: pueblo montado»).
- **Excepciones escritas.** La L lleva dos casas en su caserío para tres
  caminos: el hueco que da a la ciudad queda sin casa. La tinta contra el pino
  (matas) queda en 2,27 de día y 2,20 de noche, bajo el 3 pedido, porque las
  dos son base de 0.1. Los caminos de 0.2 de la L, la W, la X, la V, la J y la
  K son una excepción escrita a R1 y a la alarma del §7 (no son de regla
  propia).
- **El caserío con los caminos de 0.2.** Con la regla de antes de «ultima»
  (la plaza redonda de 6H y casas de 3/4 tocándola), 22 de las 36 casas de la
  L, la W y la X quedaban sobre el borde de un camino de 0.2 («caminos del
  0.3»). Con la plaza cuadrada y solo su condición seguía fallando (la peor,
  en la L a 0°, a 1,79 del eje). Al juntar las dos últimas
  etapas quien dirige extendió la regla: la casa se alejaba por su bisectriz
  hasta no pisar el camino, y la escala bajó a 7/8 (a 1, una casa de la L
  quedaba bajo la ficha del ladrón). La regla se escribió con la prueba en rojo
  y sabiendo que pasaba; no se probaron otras (brief §11, punto 17;
  `docs/bitacora-0.4.md`, «junta de las dos últimas etapas»). A ojo, en la
  lámina (no se midió), las casas del cruce quedaban más grandes (7/8 contra
  0,66 a 0,74 en 0.2) y más separadas de la plaza que las de 0.2 y 0.3. Esa
  regla ya no rige: punto siguiente.
- **Las casas del cruce, a pedido nuestro.** Sobre esa lámina pedimos
  ajustarlas. Quien dirige miró una maqueta de cuatro candidatos sobre nuestro
  dibujo, con nuestro 0.3 al lado, y eligió a ojo: casas de 3/4 en el punto
  libre más cercano al cruce. No se miró el juego original para esto. Pero el
  0.3 lleva las casas que 0.2 puso mirando la caja, el candidato se eligió por
  parecérsele, y la escala (3/4) queda a 0,01 de la quinta casa de 0.2 (0,74)
  y a 0,05 y 0,09 de las de esquina (0,70 y 0,66); casa por casa, contra la
  de 0.2 más cercana, la diferencia media es 0,066. No es una coincidencia:
  es parecido buscado contra nuestro dibujo anterior (brief §11, punto 18;
  `docs/bitacora-0.4.md`, «casas del cruce»). Medido después: de las 36
  casas, una queda a menos de 2 de una de 0.2 (la norte de la W a 0°, a
  1,50); la media es 3,82 (§5.1).
- **Pendientes de la envolvente.** La prueba de la proporción de la caja
  acepta una fila o columna de más; la de los sprites borra cualquier mota de
  menos de 0,3 celdas², esté donde esté; la tabla de `scale` del README salió
  de un script fuera del repo que no calza en una fila (97 contra 99)
  («envolvente», «Pendientes menores»).
- **`CHURCH.at` cambió** a (50; 72,4). Al adoptar 0.4 hay que mirar si algún
  sitio dibuja fijo sobre ese punto.
- **El §10.5 del brief** (la alarma medida y cada curva bajo el umbral con su
  razón) **no se cumple del todo.** Cada curva bajo el umbral tiene hoy una
  razón escrita, pero falta lo demás. La alarma no se corrió sobre los ramales
  de la etapa extra: sus distancias (1,86 y 1,52) las midió quien implementó la
  etapa, no un agente distinto después de dibujar, como pide el §7 (esos
  ramales ya no se usan; los caminos de 0.2 repuestos quedan a 0 de 0.2, por
  decisión nuestra, no por una regla). Y la curva de A3 (`TWIN_AT`) no se rehízo en el cierre: el §7 pide rehacerla cuando la
  única razón es «así estaba», y lo que se hizo fue escribirle una regla
  posterior, sabiendo el valor, que la deja donde estaba. En la etapa
  «ultima» sí se rehízo (la I son dos tapas), por lo que vio el panel de la
  lámina; las distancias nuevas las midió quien implementó, no un agente
  distinto. `ROAD`, `INK` y `FRAME_GAP` no
  son curvas: son iguales a 0.2 y quedan declarados heredados, sin razón
  propia.
- **Lo que no pasó por revisores** (§10): la junta de la etapa extra, los
  topes de peso, la regla de `TWIN_AT`, la decisión sobre `ROAD`, `INK` y
  `FRAME_GAP`, la aceptación de las excepciones a R5 y R6 (brief §11, punto
  11), el cambio de texto del punto 6 del brief y esta puesta al día de los
  textos. Tampoco consta revisión de la junta de las dos últimas etapas (la
  regla del caserío, los choques resueltos a mano y los topes) ni de «casas
  del cruce».

Lo que este documento **no** afirma:

- No afirma que el dibujo esté libre de derechos de terceros sobre el juego.
- No es una opinión legal.
- No afirma que 0.4 sea un diseño en sala limpia (§3).
- No afirma que cada regla se haya escrito antes que su resultado cuando el
  historial no lo puede mostrar (§3).

## Qué cambió al publicar

El 2026-12-30 el paquete se preparó en este repositorio para publicarse como
`losetario` 1.0.0-rc.0:

- **Se compiló.** Antes se usaba como fuente TypeScript sin compilar. Ahora
  viaja compilado a JavaScript (ESM), con sus tipos, en `dist/`.
- **Se renombró.** El nombre de uso interno pasó a `losetario`. En `src/` y
  `tools/` cambiaron comentarios (los que citaban el nombre viejo o los
  sitios donde se usaba, incluido el de la cabecera que `tools/bake.ts`
  escribe en `src/baked.ts`), los títulos de algunas pruebas y una prueba:
  `src/exports.test.ts`, que ahora lee el campo `exports` compilado. Ningún
  archivo que dibuja cambió.
- **El dibujo no cambió.** Es, byte a byte, el de la versión 0.4.0 privada.
  Lo prueban 604 huellas de marcado (SHA-256 del SVG que sale de React):
  las 288 de 24 losetas × 4 giros × 3 niveles de detalle, y 316 más con
  campos pintados, losetas sueltas, valores por defecto y el reverso. Se
  comparan con el paquete ya instalado desde su `.tgz`, no con la fuente.
- **Lo que no se publica.** La bitácora, el brief y el historial de commits
  del repositorio privado se quedan allá (ver arriba). Los sprites de fichas y
  el arte oficial nunca estuvieron en el paquete ni están en este repositorio.
  Los comentarios de `tools/` hablan de esos sprites sin nombrar su carpeta.
