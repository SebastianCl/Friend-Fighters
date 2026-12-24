# P10 — Autoría documental de personajes

El contrato de autoría valida referencias, evidencia, decisiones de diseño y revisiones humanas sin generar imágenes ni aprobar automáticamente la semejanza. Los ejemplos sintéticos de `tests/fixtures/character-authoring/` permiten probarlo sin incorporar datos personales.

```sh
npm run validate:character-authoring -- --authoring tests/fixtures/character-authoring/character-authoring.json
```

Para validar evidencia externa, añade `--evidence-dir <directorio>` y, si todas las fuentes deben estar disponibles, `--require-evidence`. El comando valida únicamente el documento indicado y no modifica recursos.
