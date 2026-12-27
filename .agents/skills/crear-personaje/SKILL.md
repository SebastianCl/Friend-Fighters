---
name: crear-personaje
description: Crea o retoma un luchador de Fighter Friends desde una carpeta de fotos o una ficha guardada. Úsala para diseñar, aprobar, animar, validar o integrar personajes con 64 dibujos, retrato y ataque especial propio.
---

# Crear un personaje de Fighter Friends

Trabaja desde la raíz con Node 22 y las dependencias de npm instaladas. Lee las instrucciones del repositorio. Los comandos siguientes usan `melody` como ejemplo. Sustituye el identificador por el del personaje en minúsculas y con guiones. Las herramientas compartidas viven en `pipeline/`. Las rutas de los archivos de trabajo se resuelven desde `docs/characters/<id>/`.

## Retomar o empezar

1. Busca `character.json` en esa carpeta. Si existe, ejecuta `npm run character -- status melody`. Lee la ficha, el prompt y, si existe, `frames.json`. Reanuda solo el trabajo pendiente. Si el encargo es comprobar o reconstruir una hoja aprobada, basta con los PNG guardados. No regeneres imágenes ni pidas otra aprobación cuando el hash coincida.
2. Con fotos nuevas, ejecuta `npm run character -- photos melody`. La carpeta por defecto es `../Fighter_Friends-Personajes/melody`. Puedes añadir una ruta entre comillas como último argumento. Revisa las referencias proporcionadas con el visor de imágenes. Distingue rostro, perfiles, cuerpo, ropa y posibles reflejos. Mantén las fotos y los nombres de ruta locales fuera de Git y de los recursos públicos.
3. Para un personaje nuevo, ejecuta una vez `npm run character -- init melody Melody`. Completa `appearance` y `special` con los rasgos, la guardia y un ataque exclusivo con una defensa clara. Usa las preferencias ya indicadas. Si faltan datos secundarios, propone una opción al presentar el diseño.

## Diseñar y esperar la aprobación

Usa la [guía de arte y recortes](references/arte.md) y la herramienta de generación de imágenes con las referencias vistas. Guarda el diseño de guardia en PNG transparente y el prompt exacto en la ficha indicada por `design.image` y `design.prompt`. Completa las tres medidas de la guía.

Ejecuta `npm run character:review -- melody`. Usa Chromium de Playwright o define `PLAYWRIGHT_CHANNEL=chrome` si está instalado Chrome. Muestra al usuario `pipeline/generated/melody/review.png`, donde puede revisar el rostro, la miniatura y la escala junto a Mariana. Explica la guardia, la ropa, los rasgos y el especial. **Espera la aprobación explícita del diseño antes de generar cualquier animación.** La aprobación del plan por sí sola es insuficiente.

Solo al recibirla, copia el valor `hash` de `status` en `design.approvedHash`. Registra la decisión en el documento del diseño. Ante correcciones, conserva la versión anterior, incrementa la versión de los archivos, actualiza la ficha, vacía el hash y repite la revisión. Si existía un mapa anterior, guárdalo con otro nombre antes de crear el nuevo. Nunca cambies solo el hash del mapa para reutilizar dibujos obsoletos.

## Animar y comprobar

- Con `approved: true`, ejecuta `npm run character -- plan melody` solo si falta el mapa. La plantilla enumera los dibujos en el orden de `src/sequence-layout.json`. Una discrepancia entre el diseño y `designHash` impide la compilación. `designMatchesPlan` indica que el mapa corresponde al diseño. `missing` enumera los dibujos pendientes. Cuando `readyToCheck` sea verdadero, valida la hoja con `check`.
- Usa el diseño aprobado como referencia común y aplica [la guía](references/arte.md). Revisa guardia, paso y patada extendida a escala antes de completar los grupos. Registra los prompts, decisiones y entradas del mapa a medida que avances. Para reanudar una serie incompleta, busca la pose en sus fuentes antes de generar solo los dibujos que faltan.
- Ejecuta `npm run character -- check melody` y después `npm run character -- build melody`. Corrige los diagnósticos por identificador. La segunda orden escribe `pipeline/generated/melody/animation-atlas.png` y `motion.html`. Abre el HTML junto al atlas para revisar cada grupo con las flechas y el botón de invertir lado. Usa intervalos uniformes para comparar dibujos y verifica los tiempos reales en el juego. Para comprobar la repetibilidad, compara el SHA-256 indicado con el del PNG publicado. Generar arte de nuevo puede dar otro resultado. Reconstruir el atlas desde las mismas fuentes y medidas es determinista.
- Examina el resultado a escala de juego, a ambos lados y en movimiento. Revisa identidad, anatomía, apoyos, deslizamiento, cortes, saltos de escala, agarres y correspondencia con el contacto. Las comprobaciones de píxeles no evalúan el parecido.

## Integrar y entregar

Para un encargo de integración, copia únicamente `animation-atlas.png` y el `avatar.png` de la última revisión desde la carpeta generada a `public/art/characters/<id>/`. Registra la firma y el perfil en `src/techniques.ts` y añade `sequenceCharacter` en `src/visual-assets.ts`. Usa acciones semánticas y conserva las reservas y las plantillas anteriores. Los personajes existentes mantienen su formato.

Implementa la respuesta de la CPU en `src/cpu-controller.ts` y los efectos en `src/effects/techniques.ts`. Asigna el color del impacto en `src/arena-renderer.ts`. Conserva las reglas compartidas de golpes básicos, bloqueo y recarga. Sincroniza el arte con la simulación y la pausa. Mantén el juego autónomo, sin llamadas externas.

Añade pruebas de alcance, impacto desde ambos lados, defensa, especial, CPU, secuencias y selección. Comprueba práctica, versus, torneo, espejo y rivales anteriores. Ejecuta `npm test`, `npm run test:e2e`, `npm run build` y `graphify update .` tras modificar código. Entrega una captura, enlaces a fuentes y prompts, resultados y cualquier limitación. Para continuar otra sesión, indica el identificador y el siguiente paso según `status`.
