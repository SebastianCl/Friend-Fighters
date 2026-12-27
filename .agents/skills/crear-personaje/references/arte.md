# Referencia de arte y geometría

## Guardia

Consulta `docs/characters/melody/design-v1.md` como ejemplo. Sustituye sus rasgos por los del nuevo personaje. Asigna una función a cada foto. Usa como referencia de estilo un luchador del juego. Conserva la autoría del personaje y su ropa propia.

```text
Dibuja una única figura completa para el juego de lucha 2D Fighter Friends.
Referencia 1 para rostro y expresión. Referencias 2 y 3 para perfil y silueta.
Referencia 4 para ropa. Última referencia solo para estilo, proporciones y línea.
Rasgos que debes conservar [lista]. Vestuario [lista]. Guardia distintiva [pose].
Vista lateral tres cuartos mirando a la derecha, pies y manos completos.
Contornos limpios, sombras planas, lectura clara a tamaño de juego.
PNG transparente con margen, sin suelo, texto, efectos, sombra ni otras figuras.
```

Guarda el PNG con un nombre en minúsculas y guiones. Ejecuta `npm run character -- inspect docs/characters/melody/design-v1.png`. En píxeles de la fuente, anota en `character.json` los siguientes datos.

- `design.referenceHeight` es la altura visible de pie en guardia.
- `design.anchorX` es la coordenada horizontal de apoyo bajo la cadera, entre los pies.
- `design.face` es un recorte cuadrado `[x, y, ancho, alto]` que muestre el rostro y sus rasgos principales.

## Dibujos tras la aprobación

Revisa las fases de `src/fighter-sequence.ts` y los ejemplos completos de `docs/characters/melody/animations.md`. La distribución suma 14 dibujos de guardia, marcha y salto, 18 de golpes de pie, 22 de ataques bajos y aéreos, seis de defensa y reacción y cuatro de agarre. El retrato y los efectos se generan aparte.

```text
Usa la guardia aprobada como modelo exacto de identidad y escala.
Una hoja PNG transparente de 4 columnas y 2 filas con 8 dibujos únicos.
Vista hacia la derecha, una figura completa y centrada por celda. Sin solapar.
Conserva rostro, pelo, vestuario, proporciones y lado de los detalles.
Separa las celdas con margen transparente. Sin letras, cuadrícula, rivales ni efectos.
Fila superior de izquierda a derecha [describir cada gesto y apoyo].
Fila inferior [describir cada gesto y apoyo].
```

Usa la misma referencia para las correcciones puntuales. Conserva las poses buenas. Para arreglar una pose defectuosa, genera un PNG individual y cambia solo su entrada. Documenta cualquier dibujo descartado.

## Del PNG a la celda

Ejecuta `npm run character -- grid docs/characters/melody/sheet-1.png 4 2` para proponer recortes y pivotes. Ajusta a mano si las filas o columnas se desvían. Comprueba una región con `npm run character -- inspect <archivo.png> x y ancho alto`. Copia cada entrada revisada en su acción de `frames.json` con el nombre de archivo y las medidas. Usa la ficha de Melody para ver un ejemplo real.

- `file` es el nombre del PNG local. `rect` delimita una figura completa con margen transparente en coordenadas absolutas de la hoja.
- `root` es el pivote absoluto `[x, y]` en esa misma hoja. En tierra, usa la línea inferior del pie de apoyo que devuelve `bottom`. Sigue la cadera y el pie, incluso si la mano o pierna extendidas desplazan el centro de la silueta. En el aire marca el apoyo virtual. La simulación ya aplica la altura de salto.
- `referenceHeight` expresa cuánto mediría de pie la figura dibujada a esa escala. Compara cabeza, torso y piernas con la guardia. Evita estirar al personaje al agacharse o encogerlo al levantar una mano. Si la fuente cambia de escala, calibra cada grupo.
- El exportador usa el perfil de tolerancias de `docs/characters/geometry-profile.json` y el diseño de celda de `src/sequence-layout.json`. Comprueba presencia y unicidad de las poses, bordes, margen, escala de guardia y apoyo. Si hay un error, corrige el origen, la escala, el recorte o el dibujo afectado. Evita compensar un mal recorte cambiando la física o la escala global.
