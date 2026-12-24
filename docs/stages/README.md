# Escenarios

El catálogo vive en `src/stages.ts` y se elige en la pantalla de selección (versus, práctica y torneo). El escenario elegido se guarda en `localStorage` como `ff-stage`; un id desconocido vuelve a Distrito Neón.

| Id               | Nombre            | Archivo                                 | Origen                                                    |
| ---------------- | ----------------- | --------------------------------------- | --------------------------------------------------------- |
| `neon-street`    | DISTRITO NEÓN     | `public/art/visual-v1/neon-street.png`  | Escenario original (por defecto).                         |
| `tropical-slide` | RESBALÍN TROPICAL | `public/art/stages/tropical-slide.webp` | Ilustración pixel art entregada el 2026-10-25 (1672×940). |
| `club-fase-ii`   | FASE II           | `public/art/stages/club-fase-ii.webp`   | Ilustración pixel art entregada el 2026-10-25 (1672×941). |

Todos los fondos se dibujan como capa CSS de `#game` (`center / cover`) sobre un lienzo de 1280×720 con el suelo en `y = 612`. Los personajes no cambian de tamaño ni de altura entre escenarios.
