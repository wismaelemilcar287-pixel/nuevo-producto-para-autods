# Guía del proyecto — Tecla°

(Guárdala como `CLAUDE.md` en la raíz del proyecto si usas Claude Code, o como `AGENTS.md` si usas Codex, Cursor u otro agente. El contenido es el mismo.)

Guía de diseño y calidad de esta landing page. Léela antes de programar y vuelve a ella al comprobar cada sección.

## La regla de la página
Un objeto, un plano: **el teclado en 3D en tiempo real**, en un canvas fijo detrás de toda la página, cambiando de pose con el scroll. Cada sección muestra el teclado de una forma nueva (entero, a ras, abierto en capas, un switch, desde arriba, volteado, pequeño sobre el crema). Si una sección se vuelve "tres cards con ícono" o "foto del producto con viñetas", está mal: rehazla con el teclado.

## Tokens
```css
--bg: #0a0a0b;   --ink: #f2f0eb;   --muted: #8f8d88;   --panel: #151517;
--cream: #ebe6da; --ink-dark: #0a0a0b; --glow: #cfe0ff;   /* el único acento */
--display: 'Archivo Variable';  /* font-stretch: 125%; weight 800; mayúsculas; letter-spacing -0.035em */
--mono: 'Geist Mono Variable';  /* 11 px, mayúsculas, letter-spacing 0.1em */
--t-hero: clamp(3.4rem, 6.9vw, 8.4rem);   --t-h2: clamp(2.6rem, 5.1vw, 6rem);
--gutter: clamp(1rem, 1.8vw, 2rem);
```
- Unidades nunca en mayúsculas: "mm", "g", "mAh", "kg" (quita el `text-transform` de los rótulos con unidad).
- Botones: blanco con texto negro (6 px de radio); cuadrados `--panel`; el CTA de la ficha es rectangular, negro, de ancho completo.

## El 3D
- Todo geometría del código. Keycap por loft de anillos de rectángulo redondeado (base → hombro → concavidad), no `BoxGeometry`: una caja recta parece configurador de tienda.
- Keycaps en `InstancedMesh` por ancho, con color por instancia; **`frustumCulled = false`** en ellas (las teclas caen desde arriba en la apertura y la esfera de recorte calculada en el primer cuadro miente: la barra espaciadora desaparece).
- Leyendas en un atlas de canvas, un plano curvo por tecla que sigue la concavidad (+0.07 mm), UV por instancia (`onBeforeCompile`). Espera a que cargue la Archivo (`document.fonts.load`) antes de dibujar el atlas.
- Canvas transparente (`alpha: true`) y el fondo en el CSS: así la cortina crema de la ficha pasa por detrás del teclado.
- Render bajo demanda: solo dibuja cuando cambian la pose, una tecla o el cursor; deja de dibujar cuando las dudas cubren la pantalla.
- Encuadre con `camera.setViewOffset` (desplaza el producto hacia el lado del texto sin cambiar la perspectiva). En el celular, aleja la cámara según el aspecto para que el teclado quepa a lo ancho.
- Foco del switch: oscurece en el shader por la distancia **horizontal** (xz) hasta el color del fondo `#0a0a0b`; con la distancia 3D la keycap suelta, allá arriba, también se apagaría.

## Pantalla de carga (el plano que se vuelve teclado)
- Es la pieza naciendo, no un spinner: el plano del T75 en líneas, con los 75 switches encendiéndose por el progreso real y el contador en KB. Nada de barra genérica, porcentaje suelto ni logo latiendo.
- **Progreso de verdad**: el JS del 3D se descarga con `fetch` y `body.getReader()` contando los bytes, y solo después se importa (sale del caché: comprueba en el Resource Timing que el `script` tiene un `transferSize` de algunos cientos de bytes, no el archivo entero otra vez). El CSS y las fuentes cuentan por el `PerformanceObserver` de `resource`. Los tamaños vienen del manifiesto que el `vite.config.js` escribe en el build. En el `npm run dev` no hay manifiesto: el contador suma lo que llegó (los módulos sueltos pesan ~8 MB) y el progreso es solo por los pasos. Comprueba la carga en `npm run build && npm run preview`.
- Lo mínimo de la carga queda inline en el `index.html`, para pintar antes del CSS (en el dev el CSS llega por el JS y, sin esto, la página aparece cruda por un instante):
```html
<html lang="es" class="is-loading">
<style>
  html.is-loading { overflow: hidden; }
  html, body { background: #0a0a0b; }
  .intro { position: fixed; inset: 0; z-index: 40; pointer-events: none; }
  .intro.is-loading { z-index: 90; background: #0a0a0b; pointer-events: auto; }
  .intro__plate { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .intro__count { opacity: 0; }
  html.no-intro .intro { display: none; }
</style>
<!-- en el body -->
<div class="intro is-loading" aria-hidden="true">
  <canvas class="intro__plate"></canvas>
  <p class="intro__count mono">
    <span class="intro__line">[ <span class="intro__kb">0000</span> / <span class="intro__tot">0000</span> <span class="intro__unit">KB</span><span class="intro__hd" hidden> · HD</span> ]</span>
    <span class="intro__line">[ <span class="intro__n">00</span> / 75 ]</span>
  </p>
</div>
```
  Las dos líneas del contador quedan en la misma celda de grid (`grid-area: 1 / 1`), con `overflow: clip` y holgura arriba y abajo; la segunda empieza en `translateY(140%)`. El fade y el rodar del contador van por WAAPI (`el.animate`), sin `transition` CSS (GSAP anima su opacidad al final de la apertura).
- **Paso**: el plano es la cara superior de los switches (21.2 mm) vista desde arriba. La cámara de apoyo sale de `el 89.98°, az 0` con `dist = (H/2) / (tan(fov/2) · px_por_mm)` y un `setViewOffset` que pone el centro del plano donde estaba; interpola hasta la cámara del hero (`stage.view()`, con la distancia ya ajustada al aspecto). Si en t = 1 las líneas no caen exactamente sobre los switches del 3D, la fórmula está mal: compruébalo con un recorte ampliado del cuadro en que aparece el canvas.
- Antes del primer cuadro (oculto) las teclas ya suben (`prepareIntro`) y el canvas queda con `opacity: 0`; el cursor no inclina el teclado hasta que las líneas se posan.
- Prueba con la red limitada (CDP `Network.emulateNetworkConditions`): el contador avanza junto con los bytes que muestra el DevTools, nunca por delante, y la apertura solo empieza después del último byte crítico y de la escena montada. Fuentes trabadas: sin `?hd` sigue a los 6 s; con `?hd` espera.

## Motion
- Lenis (lerp 0.1) en el ticker de GSAP (`gsap.ticker.add(t => lenis.raf(t * 1000))`, `lagSmoothing(0)`).
- **El scroll dirige solo lo continuo** (cámara, capas, vástago, volteo, cortina, números del HUD, línea de la gráfica). Poses fijas a puntos del scroll, curva por tramo, sin resorte encima.
- **Texto por tiempo**: ventana en el progreso de la sección; entra por máscara (`expo.out` ~1 s), sale por el otro lado (`power3.in` ~0.4 s), en la dirección del scroll. Un texto scrubeado queda "cortado" para quien deja de desplazarse a la mitad.
- Odómetro: el valor sigue el scroll, pero cada dígito cambia por tiempo (detenido a la mitad de un giro continuo parece un defecto).
- Nada de `transition` CSS en una propiedad que GSAP anima. Curvas con firma: `expo.out` en las entradas, `power3.in` en las salidas, `expo.inOut` en las cortinas.
- Nav: píldora que desaparece al bajar y vuelve al subir; comprueba sección por sección que ningún título pasa por debajo de ella.
- `prefers-reduced-motion`: sin Lenis, sin apertura, poses por corte, `transition: none !important` (nunca 0.01ms).

## Celular (tan cuidado como el escritorio)
- 390 × 844 de referencia. DPR 1, sin shadow map (queda la sombra de contacto en canvas), geometría de las keycaps más ligera.
- Poses propias: textos abajo cuando el 3D está arriba y viceversa; rótulos de la vista explosionada todos a la izquierda con el teclado desplazado a la derecha.
- Pruébalo: tocar las teclas del 3D escribe; la demostración automática corre cuando la sección está en pantalla.
- Nada puede desbordar el ancho (`overflow-x: clip` en el body).

## Cómo comprobar
1. `npm run dev` y abre cada sección al lado de la imagen correspondiente de `arquivos/conceito/`.
2. Graba el scroll entero (Playwright headless, un cuadro cada ~150 ms) en 1456 × 840 y 390 × 844 y busca: texto cortado, tramo muerto sin nada cambiando, pose en la que el 3D tapa un texto, nav sobre un título, estado detenido a la mitad de una marca.
3. Mide los cuadros por segundo en el celular con la CPU 4× más lenta (DevTools → Performance o CDP `Emulation.setCPUThrottlingRate`): 60 fps en los tramos fijos.
4. Comprueba en Safari (las líneas de la gráfica y de los rótulos usan `stroke-dashoffset` como atributo; no pongas el mismo valor en el CSS, que le gana al atributo).
5. Comprueba la carga con la red limitada, `prefers-reduced-motion` (la carga sale por fundido) y el `?hd` (espera todo).
6. `npm run build` sin errores y el `dist/` abriendo en un servidor estático, sin errores en la consola.

## Personalizar

El sitio llega como la demo de Tecla°, una marca inventada. Esta sección vale siempre que la persona pida un cambio, hoy o dentro de meses: cambiar la marca, un texto, un color del teclado, el producto, o llevar una sección a otro sitio.

### Antes de tocar
- Si todavía no sabes el objetivo, pregunta cuál de estos es (una pregunta por vez, en lenguaje simple):
  1. **Ver la demo funcionando** tal como está, para cambiarla después.
  2. **El sitio de mi marca**, con esta estructura y estas animaciones.
  3. **Solo algunas piezas** (una animación o sección) para un sitio que ya existe.
- Para el camino 2, pregunta lo que todavía no sabes: nombre de la marca, qué vende y para quién, precio y condiciones, colores y logo (si tiene), la ficha técnica del producto y **qué material ya tiene la persona** (fotos del producto, un modelo 3D, dibujos técnicos). No pidas todo de una vez.
- Para el camino 3, pregunta qué piezas y dónde está el sitio de destino. Lee antes el código del destino: si es React, Next u otro framework, adapta los módulos de `src/three/` y `src/motion/` al framework en lugar de pegar el HTML de esta página. La pantalla de carga (`src/motion/loader.js` + el plugin `carga` del `vite.config.js`) depende de la división `main.js` / `app.js`; en un sitio que no tiene esa división, lleva solo el plano o deja la carga fuera.
- Di con claridad qué cambia solo con texto y qué depende de material nuevo (tabla de abajo). El producto de la página es un teclado **dibujado en código**: no hay foto ni video que cambiar. Nadie logra "poner mi producto en el 3D" solo con pedirlo: el producto de la persona entra como un modelo 3D nuevo, y las secciones que muestran teclas y el switch tienen que rehacerse para él.

### Qué cambia y dónde
| qué | dónde | ¿necesita material nuevo? |
|---|---|---|
| Nombre, textos, precio, meses sin intereses, preguntas, enlaces, pie de página | `index.html` (hero `.hero-front` y `.hero-back`, `.specline`, `[data-beat]`, `.callout`, `.switch__hud`, `.lote__cap`, tabla `.spec`, `.cta`, `.ficha__small`, `.faq`, `.foot`) | no |
| Título del hero ("SETENTA / Y CINCO / TECLAS") | `index.html`, en las dos capas: `.hero-back` (las dos primeras líneas, detrás del canvas en el celular) y `.hero-front h1`; cada línea es un `span.hl`; hasta 3 líneas cortas | no |
| Colores del sitio | `src/styles/tokens.css` (`--bg`, `--ink`, `--cream`, `--panel`, `--glow` es el único acento) | no |
| Fuentes | `@fontsource` en el `package.json` + `import` en `src/main.js` + `tokens.css`; las leyendas de las teclas y los grabados se dibujan con la misma fuente (`document.fonts.load` en `src/app.js`, `FONT`/`MONO` en `src/three/textures.js`) | no |
| Colores de las teclas | `COLORS` en `src/three/keyboard.js` (crema, oscura y las leyendas); qué teclas son oscuras: el 4.º campo de cada tecla en `src/three/layout.js` | no |
| Colores y materiales del case, la placa, la PCB y los switches | materiales en `buildKeyboard` (`src/three/keyboard.js`: `alu`, `steel`, `housing`, `stem`...) y `pcbTexture` en `src/three/textures.js` | no |
| Layout de las teclas (otro tamaño, latinoamericano o ISO, otro número de teclas) | `src/three/layout.js` (`R0`…`R5`, `COLS`, `ROW_Y`); el título del hero, el "/ 75" del contador de la carga (`.intro__line` en el `index.html`; `src/motion/intro.js` cuenta por las teclas del layout), las cotas del plano (`src/motion/loader.js`: "329 mm", "143 mm", "75 ORIFICIOS") y el aviso `KEYS.length !== 75` lo acompañan | no |
| Grabados en el 3D (fondo del case, placa, PCB) | `engravingTexture`, `badgeTexture` y `pcbTexture` en `src/three/textures.js` | no |
| Rótulos de la vista explosionada | texto en el `index.html` (`.callout[data-anchor]`) y el punto 3D de cada uno en `anchors` (`src/three/keyboard.js`) | no |
| Gráfica fuerza × recorrido del switch | el `svg.chart` en el `index.html` (línea y marcas) y el recorrido en `TRAVEL` (`src/three/keyboard.js`) | no |
| Frase que se escribe sola | `PHRASE` en `src/motion/digite.js` y `.typed__ghost` en el `index.html` | no |
| Número de serie y reservas del lote | `src/motion/lote.js` (`127` lleva el odómetro a 128, `212` enciende las rayas) + `.lote__num` y `.lote__cap` en el `index.html` | no |
| Poses de la cámara por sección | `FRAMES` en `src/motion/track.js` (una pose para escritorio y otra para celular en cada punto) | no |
| Reloj y ciudad | `clock()` en `src/motion/nav.js` (`timeZone`) y el texto de la ciudad en el `index.html` y en el plano (`src/motion/loader.js`) | no |
| Quitar una sección | borra el HTML, el `import` del CSS en `src/main.js`, la sección en `sections` y sus líneas en `onScroll` (`src/app.js`) y sus puntos en `FRAMES` (`track.js`); revisa el margen negativo (`overlap()` en `app.js`) | no |
| El producto 3D (otro producto que no sea un teclado) | `src/three/` entero, `track.js`, las secciones 03 a 05 y el plano de la carga | sí: un modelo `.glb` del producto y una reescritura grande |

### Material de la persona
El único visual de la página es el teclado 3D hecho en código. Ofrece estos caminos, del más simple al más trabajoso, y deja que la persona elija:
1. **Mantener el T75 de la demo por ahora** y cambiar textos, precio y colores. El sitio queda listo hoy, con el teclado de una marca que no es la suya: díselo.
2. **Ajustar el teclado en código**, si vende teclados: colores de las teclas y del case, layout, grabados con su nombre, número de teclas (tabla de arriba). Pide una foto de su teclado para acertar los colores (códigos hex) y el layout. Nada de esto necesita un archivo nuevo.
3. **Cambiarlo por un modelo 3D de su producto** (`.glb`, para cualquier producto). Dónde conseguirlo: el archivo CAD del fabricante exportado a glTF, un modelo encargado a un modelador 3D, o un generador de 3D a partir de una foto (el resultado suele necesitar limpieza). Exporta desde Blender como glTF binario (`.glb`), en milímetros o con la escala anotada, origen en el centro de la base, frente hacia +Z, materiales PBR simples, hasta ~5 MB (comprime con Draco o meshopt). Para la vista explosionada, las piezas tienen que venir como objetos separados y con nombre. El trabajo en el código: cargar con `GLTFLoader` en `src/three/scene.js` en lugar de `buildKeyboard`, mapear las capas que suben en `EXPLODE`, rehacer los `anchors` de los rótulos y las poses de `FRAMES`, y rehacer o quitar 04 El switch, 05 Pruébalo (que dependen de teclas con `KeyboardEvent.code`) y el plano de la pantalla de carga (que dibuja los 75 orificios del layout). Avísale antes a la persona: es reconstruir la mitad del sitio, no cambiar un archivo.
4. **Sin 3D**: esta plantilla no tiene versión sin 3D. Ni el movimiento reducido ni la falla de la carga cambian el teclado por una imagen. Si la persona no quiere 3D, esta no es la plantilla correcta para ella.

### Reglas al cambiar
- Las reglas de motion de arriba siguen valiendo: el scroll dirige solo lo continuo, el texto entra y sale por tiempo, títulos cortos que no pasan por debajo de la nav.
- Si cambió el layout de las teclas: comprueba que el plano de la carga todavía se posa exactamente sobre los switches del 3D (recorte ampliado del cuadro en que aparece el canvas) y que se hunden las teclas correctas en la sección 05.
- Si cambió el producto: cada pose de `FRAMES` tiene versión de celular; comprueba las dos, y comprueba los 60 fps en el celular con la CPU 4× más lenta (un `.glb` pesado los derrumba).
- Nada de texto, precio, ficha técnica o testimonio inventado como si fuera de la marca: lo que la persona no informó queda marcado como `[completar]` y entra en la lista del final. Los números de la ficha, de la gráfica y de los rótulos son del T75 de la demo y hay que cambiarlos por los suyos.
- Después de cada cambio, vuelve a correr el "Cómo comprobar" en los tramos que cambiaron, y al final dale a la persona la lista de lo que quedó de la demo (el teclado, grabados, números) y de lo que le falta enviar.
