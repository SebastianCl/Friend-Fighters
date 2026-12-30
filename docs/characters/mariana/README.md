# Mariana

**Fuerza serena** usa el [diseño 2 aprobado](design-v2.md), con el corte de pelo elegido en la primera revisión y el rostro ajustado en la segunda. Las fotos permanecen fuera del repositorio.

## Arte y combate

La versión anterior tenía 21 poses y tres agarres aparte. Sus originales `source-sheet.png` y `source-avatar.png` se conservan en `public/art/characters/mariana/`. La versión actual usa en esa carpeta un atlas RGBA de 3584 × 2816 con 64 dibujos únicos en 17 secuencias y un avatar de 100 × 100 para selección, torneo y HUD.

La preparación de Ciclón rosa está inspirada en la salida de una velocista. Consulta los [prompts y decisiones](animations.md) y el [mapa de recortes](frames.json). El juego usa la misma simulación y los mismos tiempos de ataque.

## Retomar y verificar

Desde la raíz, con Node 22 y las dependencias instaladas, ejecutar lo siguiente. Si no está disponible Chromium, definir `PLAYWRIGHT_CHANNEL=chrome` para la revisión y las pruebas de navegador.

```sh
npm run character -- status mariana
npm run character:review -- mariana
npm run character -- check mariana
npm run character -- build mariana
```

Abrir `pipeline/generated/mariana/motion.html` junto al atlas generado para comprobar ambas orientaciones. El visor usa intervalos uniformes. En el juego, probar la salida, la carga de la rodilla y el contacto en práctica. El SHA-256 del atlas integrado es `8ae49e5254a077ef94bb056d3132ef142668d3ea938a6bc8e6bedaf8e84086bc`.
