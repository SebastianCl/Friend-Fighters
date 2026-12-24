# Plan: publicar Fighter Friends

Objetivo: publicar el juego en una URL HTTPS para abrirlo desde cualquier dispositivo, conservando el juego local sin cuentas ni servidor de aplicación.

## Alcance actual

- Desplegar el build de Vite como sitio estático.
- Publicar `index.html`, sus recursos y `visual-preview.html`.
- Automatizar nuevos despliegues al hacer push al repositorio.
- Verificar el juego publicado en navegadores de escritorio y móvil.

## Propuesta inicial

Usar GitHub Pages mediante GitHub Actions. El repositorio ya está en GitHub, puede ser público y Vite documenta este flujo para proyectos que necesitan ejecutar `npm run build` antes de publicar. El build existente usa `dist` y no depende de servicios externos en tiempo de ejecución.

Netlify o Cloudflare Pages serían alternativas válidas si se priorizan previews de pull requests, configuración de dominio más guiada o una CDN adicional. Vercel también encaja, aunque aporta menos valor para este sitio estático que para una aplicación con rutas dinámicas o backend.

## Decisiones abiertas

- Confirmar si los teléfonos deben poder jugar mediante controles táctiles o solo abrir la página.

## Decisiones tomadas

- El repositorio será público.
- Se usará la URL gratuita de GitHub Pages, con formato `https://<usuario>.github.io/Friend-Fighters/`.
- En teléfonos se requiere acceso a la página, no controles táctiles para jugar.

## Plan de implementación

1. Ajustar la base de Vite a `/Friend-Fighters/` para que funcionen los recursos en una URL de proyecto.
2. Añadir un workflow de GitHub Actions que instale dependencias, ejecute `npm run build` y publique `dist` en GitHub Pages.
3. Configurar GitHub Pages para usar GitHub Actions y comprobar el primer despliegue.
4. Verificar la URL publicada, la página de preview, los recursos de arte, audio tras interacción, pantalla completa y el flujo principal del juego.
5. Ejecutar las pruebas automatizadas antes de entregar el enlace.

## Criterio de terminado

- Una URL HTTPS pública carga el juego y la página de preview.
- El build se ejecuta automáticamente después de un push.
- El juego funciona en el dispositivo objetivo, incluyendo pantalla completa, audio tras interacción y controles disponibles.
- Un cambio posterior en el repositorio produce un despliegue verificable.
