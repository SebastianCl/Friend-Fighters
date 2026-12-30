# Vanessa · Diseño 1

Guardia estática generada con ImageGen y transparencia. Pendiente de aprobación explícita. El usuario eligió los mechones interiores de frontal-3, indicó el lado izquierdo y aclaró que el tatuaje de la pierna es texto y el del brazo una mariposa. Se interpretó izquierda para los tres detalles. La escritura se representa con tres renglones sin transcribir contenido. El lunar de la mejilla lejana no se distingue con claridad en esta vista.

## Prompt exacto de design-v1.png

Entradas en orden: frontal-1.jpeg, frontal-3.jpeg, cuerpo-entero-1.jpeg y `docs/characters/melody/design-v1.png`. Opción `transparent_background: true`.

```text
Create a single full-body transparent PNG character design for our 2D arcade fighting game Fighter Friends. Only Vanessa, one static guard stance. Image 1 for Vanessa's facial likeness, image 2 for her distinctive long straight jet black middle-parted hair with two visible pale blonde inner streaks coming through below ears and gold chain, image 3 for body proportions, clothing and boots. Last image is another fighter Melody ONLY as precise style guide: match her bold black ink outline, clean cel shading, compact adult athletic proportions and slightly large head for gameplay readability. Preserve Vanessa's own face, warm medium tan skin, oval cheeks tapering to soft chin, thick dark brows, dark brown almond eyes, full rose lips, composed confident gaze to screen right. Small beauty mark on her anatomical left cheek (screen right of nose) if visible. 
Vanessa faces screen RIGHT in three quarter view chest turned somewhat toward camera. Distinct compact kickboxing guard: weight back on bent rear right leg on screen left, left leg lightly forward on screen right with soft knee, both boots planted on same baseline spread wide. Her rear right hand clenched in fist below chin, left arm on SCREEN RIGHT reaching forward with elbow bent and relaxed half-open hand at shoulder height, fingers curved. Hair falls behind her back. White fitted short sleeve cropped crew neck tee with small horizontal slit at lower hem, no print. Pale sage-grey camouflage cargo skort with overlapping short skirt panel over built-in shorts and side flap pocket, black chunky Chelsea ankle boots with thick rugged lug soles. IMPORTANT: ONE black ink butterfly tattoo on her LEFT forearm (extended arm on screen RIGHT) and three short horizontal lines of tiny delicate script-like ink marks as a text tattoo immediately above her LEFT kneecap (forward thigh on screen RIGHT), no legible wording. Other arm and leg plain. No floral tattoo, no hoops. Both hands and boots fully visible, clean transparent margins around entire silhouette. No scenery, no ground, no cast shadow, no effects, no captions, no other figures.
```

## Fuentes externas

Carpeta externa `vanesa` con una sola s. El identificador del juego es `vanessa`. Mantener las fotos fuera del proyecto.

- `frontal-1.jpeg` muestra el óvalo de la cara en tres cuartos, mentón suave, cejas gruesas con arco leve, ojos oscuros almendrados, labios definidos y cabello negro liso.
- `frontal-2.jpeg` muestra la raya central, el tono cálido de piel con luz natural, un lunar en la mejilla y parte de un tatuaje. La cámara inclinada acorta el torso.
- `frontal-3.jpeg` muestra mechones rubios interiores, puntas con una curva suave, cadena dorada y marcas en la cara interna del antebrazo. El lunar cambia de lado en pantalla respecto al primer retrato.
- `cuerpo-entero-1.jpeg` guía las proporciones, la camiseta blanca, la falda cargo camuflada y los botines. Tomar solo la figura central. El texto de la camiseta se lee de frente y hay reflejos alrededor.
- `cuerpo-entero-2.jpeg` confirma la silueta, los botines y tres líneas sobre una rodilla. Es una toma en espejo con ropa negra y la posición aparente de las líneas está invertida.

## Dirección visual propuesta

Usar el trazo, las sombras planas y el tamaño de cabeza del diseño aprobado de Melody. Conservar la relación entre torso corto, caderas y piernas de Vanessa. Cabello largo suelto por detrás del hombro. Camiseta blanca de manga corta con un pequeño corte horizontal al bajo, sin letras. Convertir la falda en falda pantalón con short interior y panel cargo gris salvia, con manchas grandes para que se lean al reducir. Cadena fina y botines negros con suela gruesa dentada.

Guardia de tres cuartos hacia la derecha, mirada tranquila y fija. Peso sobre la pierna trasera flexionada, bota adelantada ligera, palma delantera abierta para medir distancia y puño trasero junto al mentón. Mantener la cara despejada. Reservar los efectos para el ataque.

## Pata de carbón

Propuesta para probar en simulación. Una patada de talón sin avance ni proyectil. El alcance efectivo entre centros suma 30 unidades al alcance del movimiento según `combatSpace.bodyHalfWidth`. Tiempos en cuadros de simulación.

| Variante | Alcance propio / entre centros | Altura sobre el apoyo | Inicio / activa / recuperación | Defensa |
| --- | --- | --- | --- | --- |
| Lateral al torso | 140 / 170 | 135 | 18 / 5 / 33 | De pie o agachado |
| Barrido a las piernas | 120 / 150 | 90 | 17 / 7 / 30 | Agachado |
| Talón diagonal descendente | 114 / 144 | 85 sobre la posición aérea | 12 / 5 / 30 | De pie |

Mantener el especial común de 18 de daño, 2 al bloquear sin KO, 18 cuadros de bloqueo, 26 de reacción, empuje 22 y recarga de 180. Un impacto por uso. La lateral alcanza ocho unidades más que Ciclón rosa a cambio de una preparación más larga, menos tiempo activo y más recuperación. El talón aéreo debe coincidir en altura con el rival y puede pasar por encima si se lanza demasiado pronto.

La CPU de Vanessa priorizará la lateral a 145–170 contra un rival en suelo que esté entrando o recuperándose. Alternará el barrido contra guardia alta dentro de 150 y el talón en descenso contra guardia baja dentro de 144 si prevé contacto antes de aterrizar. Respetar la recarga, la cadencia de decisión y el azar del controlador. Evitar gastar el especial contra saltos altos o fuera de alcance.

Al recoger la rodilla se encienden grietas naranja entre los tacos negros. Al extender, la bota deja una estela corta de humo oscuro con borde gris y fragmentos de carbón. En contacto saltan brasas ámbar, más pequeñas al bloquear. Al fallar se disipa el humo sin explosión. El efecto sigue la suela, se refleja con el personaje y se congela en pausa. Sin daño persistente ni colisión adicional.

## Continuación

El pipeline midió 1439 px visibles en un PNG de 1065 × 1476. Apoyo horizontal 490 y recorte facial [275, 0, 425, 425]. Se ejecutó el visor de pipeline/review.mjs con Chrome sustituyendo en memoria Mariana por Melody, mariana por melody y la región guard por guard-1. Ambas a 420 px en la misma línea de suelo. Salidas locales en pipeline/generated/vanessa/ (review.png, pair.png transparente, face.png y avatar.png).

Esperar aprobación explícita del dibujo antes de fijar approvedHash y ejecutar npm run character -- plan vanessa. El mapa de 64 dibujos seguirá src/sequence-layout.json.

Versión rechazada por el tono de piel demasiado claro. Continuar en design-v2.md.
