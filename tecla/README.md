# Tecla° — landing con teclado 3D

Demo de la landing de Tecla°, una marca inventada. El teclado se dibuja en código con Three.js y cambia de pose con el scroll; el texto entra y sale por tiempo (GSAP) y el scroll lo lleva Lenis.

Las reglas de diseño, movimiento y cómo personalizar el sitio están en `CLAUDE.md` (igual que `AGENTS.md`). El encargo original está en `PROMPT.md`; las imágenes de referencia, en `arquivos/conceito/`.

## Requisitos

- Node.js, una versión LTS reciente.
- Un navegador con WebGL.

## Correr en local

```bash
npm install
npm run dev        # http://localhost:5173
```

En `npm run dev` no hay manifiesto de tamaños, así que el contador de la pantalla de carga suma los bytes que llegan y el progreso va por pasos. Para comprobar la carga como en producción, usa el build:

```bash
npm run build      # genera dist/ (y el manifiesto de la carga)
npm run preview    # sirve dist/ en http://localhost:4173
```

## Estructura

- `index.html` — todo el contenido (textos, tabla, FAQ, pie). Las secciones son `#hero`, `#mergulho` (02 y 03), `#switch` (04), `#digite` (05), `#lote` (06), `#ficha` (07) y `#dudas`.
- `src/main.js` — pantalla de carga; descarga `app.js` contando bytes.
- `src/app.js` — la página: escena, pista de poses, texto por tiempo, nav, menú, Lenis.
- `src/three/` — geometría, texturas, teclado, escena, plano de la carga.
- `src/motion/` — pista de poses (`track.js`), textos, rótulos, HUD, escritura (`digite.js`), lote, nav.
- `src/sections/` y `src/styles/` — CSS por sección y tokens.
- `vite.config.js` — plugin `carga`, que escribe el manifiesto de tamaños en el build.

## Notas

- El celular usa calidad baja (sin mapa de sombras; la sombra de contacto va en canvas).
- `?hd` espera a que cargue todo antes de abrir la página.
- Con `prefers-reduced-motion` no hay apertura, ni Lenis, y las transiciones son cortes.
