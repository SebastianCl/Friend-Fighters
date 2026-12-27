# Amigos y Rivales v2

Juego de pelea 2D con versus local, rival CPU, torneo y práctica. Se puede jugar con teclado reasignable o mando.

La versión jugable incluye a **Sebastian**, **Rata**, **Mariana** y **Melody**. Ambos jugadores pueden elegir al mismo personaje. El juego funciona sin cuentas ni servidor de aplicación.

Melody estrena 64 dibujos y **Flor ascendente**, un golpe de palma que intercepta saltos cercanos. Puedes bloquearlo de pie o agacharte para esquivarlo.

## Crear otro personaje

En una sesión nueva de Codex dentro de este proyecto, escribe por ejemplo `$crear-personaje Agrega a Alex desde la carpeta Alex`. La [skill del proyecto](.agents/skills/crear-personaje/SKILL.md) explica cómo revisar el diseño, generar las poses tras la aprobación y comprobar el personaje en el juego. Las fotos originales se mantienen fuera del repositorio.

Para reproducir el ejemplo de Melody, usa `npm run character -- status melody`, `npm run character:review -- melody` y `npm run character -- build melody`. Las salidas se guardan en `pipeline/generated/melody/`. La revisión usa Chromium de Playwright o el navegador indicado por `PLAYWRIGHT_CHANNEL`. Abre `motion.html` junto a su atlas para recorrer las 17 secuencias, invertir el lado y revisar los apoyos. El visor usa intervalos uniformes para comparar dibujos. El juego sincroniza cada golpe con la simulación.

## Novedades de combate

Los especiales hacen 18 de daño, cuestan 3 segundos de recarga y tienen distintas trayectorias. Consulta la [guía de técnicas y capturas de la versión 2](docs/amigos-y-rivales-v2.md).

## Ejecutar

Requiere Node.js 22 y npm.

```sh
npm install
npm run dev
```

Abrir la dirección que muestra Vite, normalmente `http://localhost:5173/`. La referencia artística estática permanece en `/visual-preview.html`.

```sh
npm run build
npm run preview
```

`dist/` contiene ambas páginas y todos los recursos de arte. El juego actual no requiere fuentes ni imágenes de servicios externos en tiempo de ejecución.

## Controles

| Acción    | Jugador 1 | Jugador 2 |
| --------- | --------- | --------- |
| Moverse   | A / D     | ← / →     |
| Saltar    | W         | ↑         |
| Agacharse | S         | ↓         |
| Puño      | F         | J         |
| Patada    | G         | K         |
| Especial  | H         | L         |
| Bloqueo   | E         | I         |
| Agarre    | C         | M         |

- De pie, pulsa **atrás + puño** para interceptar un salto o **adelante + patada** para superar la guardia baja. Adelante apunta al rival.
- Pulsa **Agarre** a corta distancia para lanzar al rival. Si te atrapa, pulsa Agarre durante los primeros seis cuadros para soltarte.
- Mantén **Bloqueo** para defender de pie o **Agacharse + Bloqueo** para defender abajo. No puedes bloquear en el aire, atacando, recuperándote de un ataque o durante el aturdimiento de un golpe.
- Los altos se bloquean de pie y se evaden agachado; los medios se bloquean en ambas posturas; los bajos solo agachado; los overhead solo de pie. Los imbloqueables nunca se bloquean. Sin contacto físico no hay daño ni bloqueo.
- El puño de pie y Flor ascendente de pie son altos. La patada sin avance, los demás especiales de pie y el puño agachado son medios. La patada y el especial agachados son bajos. Los ataques aéreos conservan su tipo overhead al aterrizar.
- Bloquear evita el daño normal. Solo los especiales producen chip: 2 puntos, sin reducir la vida por debajo de 1.
- El guard stun dura 8 frames para puño, 12 para patada y 18 para especial, a 60 Hz. Impide moverse, saltar y atacar; permite cambiar de postura. Debes mantener Bloqueo y elegir la guardia correcta ante cada nuevo golpe. Soltar Bloqueo permite recibir daño. Las pulsaciones durante stun no se almacenan: suelta y vuelve a pulsar para saltar o atacar.
- Suelta y vuelve a pulsar para repetir un ataque. El especial recarga durante tres segundos.
- **Esc** o **Start** pausa. **R** reinicia la práctica. Cambiar de pestaña/ventana o desconectar un mando asignado pausa el juego.
- **Guía de controles** permite cambiar y guardar teclas en este navegador. Escape, R, Tab, Enter y Espacio están reservados; no se admiten duplicados.
- En el Switch Pro usa la cruceta o el stick para moverte, B para puño, A para patada, L para agarre, R para bloqueo y ZL para especial. Pulsa un botón para que el navegador detecte el mando y asígnalo en la selección.
- Admitidos: teclado compartido, dos mandos, teclado + mando. Las pulsaciones simultáneas en teclado dependen de su capacidad física.
- El icono de la esquina superior derecha activa la pantalla completa.
- **SONIDO** controla los efectos y **MÚSICA** controla por separado los temas chiptune. Ambas preferencias se guardan en el navegador. La música comienza con el primer clic o tecla, se atenúa durante la pausa y se retoma desde el mismo compás al volver a activarla.

Versus: 100 de vida, rounds de 60 segundos, gana quien consigue dos rounds. Un empate repite el mismo round sin conceder puntos. Práctica: rival inmóvil, sin reloj ni victoria, vida restaurada al agotarse y botón de reinicio de posiciones.

## Arquitectura

El piloto separa la coordinación de partidas del navegador. Consulta la [decisión de arquitectura, contratos y ejemplos SOLID](docs/architecture/match-session.md).

- `src/application/match-session.ts`: ciclo de vida, pausa y avance fijo de la partida.
- `src/adapters/match-presentation.ts`: traducción de pasos del combate a audio y efectos.
- `src/combat-state.ts`: vista de lectura del combate para sus consumidores.

- `src/combat.ts`: simulación independiente a 60 pasos por segundo, ataques, colisiones, rounds y `combatSpace` para la geometría.
- `src/techniques.ts` define los especiales y las técnicas direccionales.
- `src/animation.ts` selecciona entre 21 poses base y 3 de agarre por luchador.
- `src/fighter-render.ts` aplica una escala y un tratamiento de color comunes al cargar las hojas.
- `src/effects/techniques.ts` dibuja los efectos según el fotograma del ataque.
- `src/arena-renderer.ts`: carga de ilustraciones, anclajes, cámara, efectos y presentación en Phaser Canvas 2D.
- `src/input.ts`: teclado, mandos y preferencias de teclas.
- `src/main.ts` y `src/game.css`: flujo de menús, interfaz y conexión con el motor.
- `src/audio.ts` y `src/music.ts`: efectos sintetizados y temas chiptune programados con Web Audio.
- `src/visual-assets.ts`: referencias de la dirección artística aprobada.

Los ataques declaran `attackType`, `contactHeight`, `chipDamage`, `guardStunFrames`, `chipCanKO` y variantes por contexto (`standing`, `crouching`, `airborne`). `resolveMove` guarda una copia de la variante al iniciar el ataque. `guardCompatibility`, `guardFor` y `resolveContact` concentran las reglas; `Combat` admite un conjunto de movimientos opcional para probar o incorporar configuraciones. La altura de contacto es independiente del tipo de bloqueo. `stun` representa hit stun y `guardStun` la restricción defensiva; `stance` define la postura corporal sin depender de la animación. Un nuevo bloqueo conserva el mayor guard stun entre el restante y el nuevo. El empuje bloqueado es la mitad del normal.

La apariencia se mantiene separada de daño y tiempos. Las hojas de futuros personajes deberán registrar regiones, anclajes y altura anatómica, y conservar los mismos estados de animación. El motor no debe deducir las cajas de daño a partir de los píxeles del traje.

Arte, prompts y decisiones: [integración jugable](docs/combat-v2/README.md) y [prueba visual aprobada](docs/visual-v1/README.md).

## Verificar

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

En Linux, Chromium puede requerir dependencias del sistema (`npx playwright install --with-deps chromium`). Las pruebas de motor cubren también diez partidas simuladas consecutivas; las de navegador recorren una partida por teclado hasta el resultado y la revancha, práctica, controles, mandos simulados y las nuevas animaciones.

### Validación manual pendiente

- [ ] Dos jugadores con teclado físico, probando saltos y ataques simultáneos.
- [ ] Dos mandos físicos y teclado + mando, con desconexión y reconexión.
- [ ] Rendimiento y legibilidad en Chrome y Edge del equipo donde se jugará.
- [ ] Diez partidas humanas seguidas sin bloqueos ni puntuaciones incorrectas.
- [ ] Sesión con amigos para ajustar alcance, respuesta y claridad de las poses.

Las pruebas automatizadas no sustituyen estas comprobaciones. Quedan fuera de esta versión el juego en línea y los controles táctiles.
