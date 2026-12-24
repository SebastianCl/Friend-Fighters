# Amigos y Rivales v2

Sebastián, Rata y Mariana mantienen los mismos puntos de vida, velocidad base, salto y controles. Cada luchador tiene un especial distinto. El torneo conserva las cuatro plazas con los tres personajes activos de la rama principal.

![Selección de personaje y especial](./rivales-v2/seleccion.png)

## Cómo jugar

Entra en práctica y prueba el especial con **H**. Para el jugador 2 se usa **L** y para el mando Switch Pro, **ZL**. Puedes cambiar las teclas desde la guía de controles. Cada especial hace **18 de daño** y se recarga en **3 segundos**. Un bloqueo correcto reduce el daño a 2 y deja al defensor con al menos un punto de vida.

| Luchador | Especial | Cuándo usarlo | Cómo responder |
| --- | --- | --- | --- |
| [Sebastián](./rivales-v2/sebastian.png) | Pulso de tinta | Desde la distancia inicial, lanza un proyectil que desciende al viajar. | Salta cuando se acerque o interrumpe al atacante para disiparlo. |
| [Rata](./rivales-v2/rata.png) | Rayo fugaz | A media distancia, avanza hasta 84 unidades antes de golpear. | Bloquea y aprovecha la recuperación larga. |
| [Mariana](./rivales-v2/mariana.png) | Ciclón rosa | A corta distancia, su patada se activa pronto y empuja 42 unidades. | Retrocede antes de que empiece y castiga el fallo. |

La postura inicial determina la defensa. El especial de pie se bloquea de pie o agachado. El especial bajo se bloquea agachado y el especial aéreo se bloquea de pie. Esta regla se conserva aunque el proyectil descienda o el atacante aterrice.

## Técnicas compartidas

- **Atrás + Puño** lanza un golpe alto de 9 puntos para interceptar saltos. Se esquiva agachándose.
- **Adelante + Patada** ejecuta una patada de hacha de 13 puntos. Se bloquea de pie y supera la guardia baja.
- **Agarre al ser atrapado** permite soltarse sin recibir daño si se vuelve a pulsar durante los primeros 6 pasos de simulación tras la captura, unos 100 ms. Mantener el botón pulsado de antemano no sirve.

Las dos técnicas direccionales se hacen de pie. Adelante apunta al rival y cambia al cruzar de lado. En la posición inicial, usa **A + F** y **D + G** para el jugador 1. Para el jugador 2 usa **→ + J** y **← + K**. Agarre se activa con **C** o **M**, respectivamente.

Para probar el combo de 36 puntos, acércate hasta el límite de separación y encadena puño, patada y especial al terminar cada ataque. Pulsa **R** para reiniciar la práctica.

## Arte y animación

Las 21 poses base y 3 poses de agarre de cada personaje se renderizan al cargar la arena en una escala común de 210 píxeles de referencia y se muestran al doble de tamaño. El tratamiento de sombras, luces, contorno y transparencia se comparte. Cada retrato de selección procede de la pose de guardia del propio luchador.

Se conservan los atlas y las fotos de origen. Los nuevos movimientos combinan poses existentes con efectos que siguen los pasos de la simulación. Este tratamiento conserva las diferencias de dibujo y anatomía de las hojas originales. La página estática de referencia visual sigue mostrando el arte anterior.

## Implementación y verificación

[Perfiles de técnicas](../src/techniques.ts) y [simulación](../src/combat.ts) definen el alcance, el movimiento y las colisiones. La CPU usa la distancia del especial seleccionado. El [renderizado de personajes](../src/fighter-render.ts) y los [efectos](../src/effects/techniques.ts) son independientes de las reglas de daño.

Para verificar los cambios, ejecuta `npm test`, `npm run build` y `npm run test:e2e`. Las [pruebas de simulación](../tests/techniques.test.ts) cubren golpes simultáneos, esquiva, interrupción, daño, guardias y alcance. Las [pruebas de navegador](../tests/browser/techniques.spec.ts) ejercitan los controles y la práctica.

El balance inicial se basa en el mismo daño y recarga con ventajas de alcance, tiempo o empuje. Conviene evaluar las tres parejas en partidas humanas antes de ajustar estos valores.
