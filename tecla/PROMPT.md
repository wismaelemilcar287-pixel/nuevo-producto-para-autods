# Prompt — landing page "Tecla°"

## Antes de empezar: pregunta

Antes de escribir cualquier código, haz estas preguntas, una por vez y en lenguaje simple (la persona puede no ser programadora):

1. **¿Qué quieres hacer con este sitio?**
   - **Montar la demo tal como es**, para verla funcionando y cambiarla después.
   - **Hacer el sitio de mi marca** con esta estructura y estas animaciones.
   - **Usar solo algunas piezas** (una animación o una sección) en un sitio que ya tengo.
2. Si es su marca: el nombre, qué vende y para quién, y **qué material ya tiene** (fotos del producto, logo, colores, ficha técnica). Avisa desde ya que el producto de la página es el teclado T75 dibujado en código 3D (Three.js), con las 75 teclas, las cinco capas, el switch y la escritura en vivo. Si vende teclados, se pueden ajustar colores, layout, grabados y números en el propio código. Si vende otra cosa, su producto solo entra con un modelo 3D nuevo (`.glb`) y una reescritura del escenario y de las secciones 03 a 05, que están hechas para un teclado; la guía explica el tamaño de ese cambio. Esta plantilla no tiene versión sin 3D.
3. Si son piezas: cuáles, y dónde está el sitio que las va a recibir.

Después, en cualquier camino, **monta primero la demo completa como se describe abajo** y comprueba que funciona: es el camino probado y queda de referencia. Solo entonces aplica la marca o extrae las piezas, siguiendo la sección "Personalizar" de la guía. Termina con una lista corta de lo que todavía es de la demo y de lo que le falta enviar a la persona.

## La demo

Junto con este prompt vienen la guía del proyecto (`CLAUDE.md`, o `AGENTS.md` en Codex y otros agentes: diseño, calidad, cómo comprobar y cómo personalizar) y la carpeta `arquivos/`. Lee los dos antes de empezar.

---

## Parte 1 — El sitio

Construye la landing page de **Tecla°**, una marca inventada de teclados mecánicos de Ciudad de México, que lanza un solo producto: el **T75**, teclado de aluminio maquinado con **setenta y cinco teclas** (de verdad: el layout tiene exactamente 75), switches lineales de 45 g, 1.1 kg, hecho en lotes de 300, por US$ 349. Público: programadores, diseñadores y quien escribe el día entero, de 22 a 40 años. Tono: técnico y seco, frases cortas con un número concreto. Todo el texto en español de América Latina, exactamente como está abajo.

La idea que une la página: **un plano continuo**. Un único teclado en 3D en tiempo real (Three.js, todo geometría hecha en código, ningún modelo descargado) queda en un `<canvas>` fijo detrás de la página entera y cambia de pose según el scroll: tres cuartos en el hero, la cámara rozando las teclas, las capas separándose, el primer plano de un switch, visto desde arriba, volteado panza arriba, pequeño sobre el crema de la ficha. La vista explosionada es el clímax. Nada de cards genéricas; nada que parezca un configurador de tienda.

Las imágenes de `arquivos/conceito/` son el objetivo visual de cada sección. Compara tu resultado con ellas.

### Identidad
- Fondo `#0a0a0b`, texto `#f2f0eb`, secundario `#8f8d88`, líneas `rgb(242 240 235 / .16)`, panel `#151517` (botones cuadrados, contador, píldora). Ficha en crema `#ebe6da` con texto `#0a0a0b`.
- Un solo acento: la luz azul blanca de debajo de las teclas, `#cfe0ff`.
- Tipo: **Archivo** variable (Google Fonts, eje de ancho) — display en ancho 125%, peso 800, mayúsculas, espaciado entre letras −0.035em; texto en ancho normal 400–500. **Geist Mono** para el HUD, los rótulos (11 px, mayúsculas, espaciado 0.1em), los contadores y la línea escrita.
- Marca: "TECLA°" en Archivo ancha 600 con el "°" pequeño arriba.

### El teclado (3D)
- Layout de 16 unidades (1u = 19.05 mm): fila de funciones (esc, F1–F12 en grupos de cuatro) con una **perilla giratoria moleteada** en la esquina derecha; cuatro filas de letras; fila de abajo con ctrl, alt, espacio de 7u, alt, fn y las flechas. La columna de la derecha guarda la perilla, una **placa de acero** con "TECLA°" grabado en vertical y la flecha →. Total: 75 teclas.
- Keycaps esculpidas (pared inclinada, hombro redondeado, leve concavidad esférica arriba), crema `#ddd6c6` con acentos oscuros `#1c1d20` (esc, borrar, enter, shift derecho, fila de abajo y flechas); leyendas pequeñas en gris dibujadas en un atlas de canvas.
- Capas: case de aluminio grafito con chaflán, columnas internas, patas de goma, tornillos y grabado en el fondo; PCB verde oscuro con pistas, pads dorados y componentes; batería sobre la PCB; placa de acero con 75 orificios; switches con base y tapa negras y vástago crema en cruz.
- Luz: RoomEnvironment de three como estudio, luz principal con sombra suave, contorno blanco frío por detrás (marca la parte de arriba de las teclas y el borde del case), brillo aditivo azul blanco tenue debajo de las teclas (aparece en los huecos). Canvas transparente: el fondo es el CSS.

### 0. Carga y apertura (es el hero naciendo)
**Pantalla de carga de verdad**, que ya es la pieza: sobre el negro, el **plano del T75 visto desde arriba**, en líneas finas — el contorno del case (externo e interno), los 75 orificios cuadrados de la placa (14 mm) en las posiciones exactas del layout y el círculo de la perilla, con cotas de dibujo técnico ("329 mm" arriba, "143 mm" en el costado, en mono) y la leyenda "T75 · PLACA DE ACERO 0.6 mm · 75 ORIFICIOS" abajo a la izquierda ("TECLA° · CIUDAD DE MÉXICO" a la derecha, solo en escritorio). Las líneas se dibujan en ~0.5 s al abrir. Cada switch se **enciende** a medida que avanza la carga (el cuadrado recibe la luz azul blanca `#cfe0ff` y aparece la cruz del vástago), en el mismo barrido de izquierda → derecha de la caída de las teclas. Abajo, en el centro, el contador `[ 0524 / 0871 KB ]` en mono: los **KB que de verdad llegaron**, nunca un tiempo fingido.
- El progreso es real: 85% bytes (el fragmento de JS del 3D descargado por stream contando los bytes, más el CSS y las fuentes latinas marcados por el Resource Timing) y 15% montar la escena (módulo evaluado, fuentes listas, geometría, shaders compilados con `compileAsync`, primer cuadro dibujado todavía oculto). Mínimo de 0.6 s, para no parpadear con el caché caliente: con buena red, la carga entera dura ~0.75 s. El scroll queda bloqueado.
- **Paso sin costura**: lista, el plano **se acuesta en perspectiva** hasta la pose del hero (1 s, cúbica de entrada y salida): una cámara de apoyo sale exactamente desde arriba, con la misma escala y el mismo centro del plano, y orbita hasta la cámara del hero, proyectando cada punto del plano. Al final, las líneas se posan exactamente sobre los switches del 3D; el canvas aparece debajo de ellas (0.6 s) mientras las líneas desaparecen (0.5 s), y las teclas ya empiezan a caer. Al mismo tiempo el contador **rueda** de `[ 0871 / 0871 KB ]` a `[ 00 / 75 ]` (mismo lugar, mismos corchetes, máscara).
- Después, la apertura de antes: el case vacío con los switches a la vista; las 75 teclas caen en su lugar en un barrido de izquierda a derecha, cada una se hunde un poco al aterrizar, y el `[ 00 / 75 ]` llega a 75. El título sube desde la máscara y la nav baja mientras las últimas teclas, a la derecha, todavía aterrizan. De la apertura de la página al título: ~4 s. En el celular las teclas caen desde 820 mm (la cámara está alta: desde 240 mm aparecerían flotando sobre el case vacío).
- Red lenta: pasados 6 s, las fuentes que faltan dejan de retener (el 3D retiene siempre); si el 3D no llega en 20 s, la carga sale y la página abre sin la apertura.
- `?hd`: espera todo, sin límite, y muestra "· HD" en el contador. `prefers-reduced-motion`: el plano se enciende sin animación y la pantalla de carga desaparece por un fundido de 0.5 s, con la página ya montada debajo.

### 1. Hero — objetivo `00-hero.jpg`
- Nav: "TECLA°" a la izquierda; "Nosotros", "Producto", "Dudas"; a la derecha "14:21 CDMX | UTC−6" (reloj en vivo de Ciudad de México), botón blanco "COMPRAR +" y un botón cuadrado de menú.
- Teclado en tres cuartos a la derecha y hacia arriba. Abajo a la izquierda, enorme, en tres líneas: "SETENTA / Y CINCO / TECLAS". A la derecha del título, en mayúsculas pequeñas: "Teclado mecánico de aluminio maquinado. / Switches lineales, 1.1 kg. / Hecho en lotes de 300." En el centro abajo "[ Desplázate para explorar ]"; abajo a la derecha "IG YT X" y el contador de sección "01" en un cuadrado.
- El cursor inclina un poco el teclado; la tecla bajo el mouse se hunde 1.5 mm (sin sonido).
- El texto del hero queda en capas fijas (no se desplaza con la página). En el primer píxel de scroll sale por la máscara de línea (cada línea sube hacia dentro de su propia máscara, holgura 0.12em/0.22em) con fade, 0.4 s `power3.in`, y vuelve de la misma forma arriba del todo: nunca pasa por encima del teclado.
- Celular: cámara más desde arriba, el teclado ocupando todo el ancho (se sale por los costados); "SETENTA / Y CINCO" arriba, en una capa detrás del canvas, y "TECLAS" abajo, delante del teclado, cortándolo.

### 2. 02 — El toque (sección fija, ~5 pantallas junto con la 3)
La cámara baja hasta rozar las teclas (mitad de abajo de la pantalla, la barra espaciadora y las teclas en primer plano, el brillo saliendo de abajo). En el negro de arriba, a la derecha: rótulo "02 — El toque", la frase "Setenta y cinco / veces el mismo / toque." (Archivo normal, grande) y "Cada tecla baja 4 mm y vuelve igual, de la primera a la última." Abajo, una línea de specs con líneas entre los elementos: "75 teclas · 1.1 kg · 6,000 mAh · USB-C · Bluetooth 5.3 · 2.4 GHz".

### 3. 03 — Por dentro — objetivo `01-explodida.jpg`
El plano se abre mientras las capas ya se sueltan en vertical: keycaps (con la perilla y la placa) arriba, switches, placa de acero, PCB con la batería, case abajo. Arriba a la izquierda "03 — Por dentro" y "Cinco capas, nada de pegamento." Durante la lectura el modelo nunca se detiene: órbita lenta de ~9° ligada al scroll, la cámara acercándose 6% y las capas todavía separándose 14%. Cuatro rótulos fijos a puntos del 3D (la posición sigue a la cámara en cada cuadro) entran uno a uno, escalonados por marcas, con una línea fina que se dibuja hasta un punto: "45 g / Fuerza de actuación" (en un switch), "0.6 mm / Placa de acero", "6,000 mAh / Batería" (a la derecha), "CNC / Aluminio 6063" (en el case). El contador pasa a "03".

### 4. 04 — El switch (fija, ~4 pantallas) — objetivo `02-switch.jpg`
El teclado se recompone sumergiéndose directo en la tecla **T**; las teclas vecinas se apagan hasta el negro (foco en el shader), la keycap de la T sube unos 26 mm y revela el switch; después el vástago baja con el scroll. A la derecha: "LINEAL. / SIN CLIC, / SIN TOPE." en display; abajo la lectura "0.0 mm · Recorrido" en mono, que va a 4.0, y una gráfica de líneas finas fuerza × recorrido (ejes 0–4 mm): la línea sube de 28 g en 0 mm a 62 g en 4 mm y se dibuja junto con el vástago; el punto "2.0 mm · 45 g · actuación" y el final "4.0 mm · 62 g" se encienden cuando el vástago pasa por ellos. Abajo a la izquierda: "Switch L1 · lineal · lubricado a mano".

### 5. 05 — Pruébalo (fija, ~3 pantallas) — objetivo `03-digite.jpg`
El teclado visto desde arriba, plano, en la mitad de abajo. Arriba: "05 — Pruébalo" a la izquierda y "Toques 0000 · 00 ppm" a la derecha; en el centro, una línea grande en mono con cursor parpadeando (fantasma "cada tecla en su lugar" mientras está vacía) y "[ Escribe lo que quieras — el sonido lo pones tú ]". Cada tecla del teclado del visitante hunde la tecla del mismo lugar en el 3D (por el `KeyboardEvent.code`) y la letra aparece en la línea; borrar borra, enter limpia. Hacer clic (o tocar) en una tecla del 3D también escribe. Si nadie escribe durante 6 s (y siempre en el celular), escribe "cada tecla en su lugar" solo, tecla por tecla.

### 6. 06 — El lote (fija, ~3.6 pantallas) — objetivo `04-lote.jpg`
El teclado se voltea panza arriba (una vuelta en X) y gira despacio, mostrando el fondo grafito con patas, tornillos y el grabado "TECLA° · LOTE 03 · Nº 128/300 · MAQUINADO EN MONTERREY, NL". A la izquierda: "HECHO EN / LOTES / DE 300." y "Cada case sale de un bloque de aluminio de 2.4 kg, después de tres horas de fresadora. El número del tuyo queda grabado abajo."; un número enorme en odómetro que va de 001 a **128** con "/300" al lado; una fila de 300 rayas finas que se encienden hasta 212; "Lote 03 · 212 de 300 reservados · envío en noviembre".

### 7. 07 — Ficha — objetivo `05-ficha.jpg`
Una cortina crema sube detrás del teclado (su borde superior acompaña el de la sección) mientras él termina la vuelta, se endereza y se encoge arriba a la derecha. "TODO LO QUE / VA DENTRO." a la izquierda. Tabla de líneas finas, columnas "Componente · Material · Peso": Case — Aluminio 6063 maquinado en CNC, anodizado grafito — 610 g; Placa — Acero 0.6 mm — 112 g; PCB — FR4 1.6 mm, hot-swap — 58 g; Switches — L1 lineal, 45 g — 75 × 1.8 g; Teclas — PBT 1.5 mm, leyenda sublimada — 94 g; Batería — 6,000 mAh — 88 g; **Total — 1.1 kg**. Botón negro de ancho completo, rectangular: "COMPRAR TECLA°" a la izquierda y "US$ 349 +" a la derecha (en el hover, la luz azul blanca lo llena desde la izquierda y el texto queda negro). Abajo: "Envío gratis · 12 meses sin intereses de US$ 29.08 · garantía de 2 años". De aquí en adelante el teclado se desplaza junto con la página.

### 8. 08 — Dudas y pie de página — objetivo `06-duvidas.jpg`
Fondo negro opaco que sube por encima del crema. "DUDAS." a la izquierda; a la derecha, acordeón con líneas y un "+" que gira:
- ¿Funciona en Mac y en Windows? — Funciona en los dos. Mantén Fn + M para Mac y Fn + W para Windows; las teclas de Mac vienen en la caja.
- ¿Se pueden cambiar los switches? (abierta) — Sí. La placa es hot-swap: sacas el switch con la pinza que viene en la caja y pones otro, sin soldar.
- ¿Cómo se conecta? — Por cable USB-C, por Bluetooth 5.3 (hasta tres dispositivos) o con el receptor de 2.4 GHz que va guardado debajo del case.
- ¿Cuánto dura la batería? — Con la luz apagada, unas ocho semanas de oficina. Con la luz al máximo, cerca de dos. Se carga por USB-C en tres horas.
- ¿Y si no me gusta? — Tienes 30 días para devolverlo, con el envío de regreso pagado por nosotros.
- ¿Cuándo llega? — El lote 03 sale del taller en noviembre. Los pedidos hechos ahora entran en él, por orden de compra.

Pie de página: línea, una fila en mono ("Tecla Periféricos S.A. de C.V. · RFC TPE000000AA0" · "Ciudad de México · 14:21" · "IG YT X") y "TECLA°" en display de margen a margen, cortado por el borde de abajo, subiendo desde detrás de él al entrar.

### Nav, contador y menú
- Después del hero la nav completa sale y se vuelve una **píldora centrada** ("TECLA°", botón blanco cuadrado "+", menú). La píldora **desaparece al bajar y vuelve al subir**: nunca queda sobre un título.
- Contador de sección (01 a 08) en un cuadrado en la esquina inferior derecha, con los dígitos rodando en una columna con `overflow: clip`; desaparece en el pie de página.
- Menú de pantalla completa con cortina: El toque, Por dentro, El switch, Pruébalo, El lote, Ficha y compra, Dudas.

### Movimiento (la regla)
- **El scroll dirige solo lo continuo**: cámara, explosión, tecla suelta, vástago, volteo, cortina, recorrido y línea de la gráfica. Hazlo con una lista de poses fijas a puntos del scroll, interpoladas por tramo con curva cúbica, leída en cada cuadro (`arquivos/codigo/motion/track.js`). Una sola suavización: la de Lenis.
- **El texto entra y sale por tiempo**, nunca scrubeado: cada bloque tiene una ventana en el progreso de la sección; al entrar, las líneas suben desde dentro de una máscara (`expo.out`, ~1 s, holgura de 0.12em arriba y 0.22em abajo); al salir, salen por el otro lado (`power3.in`, ~0.4 s), en la dirección del scroll (`arquivos/codigo/motion/beats.js`).
- Celular: el mismo guion con poses propias, DPR 1, sin shadow map. Tiene que correr a 60 fps con la CPU 4× más lenta.
- `prefers-reduced-motion`: sin Lenis ni apertura (la carga sale por fundido); las poses cambian por corte; textos sin desplazamiento; `transition: none !important`.
- Parámetro `?hd` en la URL: devicePixelRatio 2 y sombra 4096, para grabar video; la carga espera todo, sin límite de tiempo.

---

## Parte 2 — Stack y archivos

- **Vite sin framework** (HTML, CSS y JS puros), `npm create vite@latest` con el template vanilla. Dependencias con versión fija: `three@0.186.1`, `gsap@3.15.0`, `lenis@1.3.26`, `@fontsource-variable/archivo@5.3.0` (importa `@fontsource-variable/archivo/wdth.css` para tener el eje de ancho), `@fontsource-variable/geist-mono@5.3.0`.
- **Dos fragmentos de JS**: `src/main.js` (entrada) solo importa el CSS y la pantalla de carga (`src/motion/loader.js`, sin three ni gsap); todo el resto del sitio queda en `src/app.js`, que la carga descarga contando los bytes y solo entonces importa (`carga.load(() => import('./app.js'))`; el `import()` sale del caché, con 304). Usa `arquivos/codigo/main.js` y `arquivos/codigo/vite.config.js` tal como están: el plugin `carga` del `vite.config.js` escribe en el `index.html` del build un `<script type="application/json" id="carga">` con cada archivo crítico y su tamaño (el fragmento de la app, el CSS y las fuentes latinas). `build.target: 'es2022'` (la app usa `await` en el nivel superior).
- En el `index.html`: `<html class="is-loading">`, un `<style>` inline con lo mínimo de la carga (pinta antes del CSS), el failsafe de 20 s y el marcado de la carga (el fragmento está en la guía del proyecto).
- `src/app.js` avisa a la carga en cada paso (`carga.step('app' | 'fontes' | 'cena' | 'shaders' | 'quadro')`), espera `carga.ready`, llama a `carga.handoff(blueprint(stage, carga.plan))` (`arquivos/codigo/three/blueprint.js`) y, cuando las líneas se posan, empieza la caída de las teclas (`intro({ …, delay: 0, lead: 0.05, fade: 0.6 })`) y `carga.fade(0.5)`. El cursor solo inclina el teclado después de eso.
- Estructura: tokens en variables CSS (`src/styles/tokens.css`), un CSS por sección (`src/sections/`), el 3D en `src/three/`, el motion en módulos propios en `src/motion/`.
- `arquivos/codigo/three/` trae el teclado listo: `layout.js` (las 75 teclas), `geometry.js` (keycap, leyenda curva, perilla moleteada), `textures.js` (atlas de leyendas, PCB, grabado, sombra de contacto), `keyboard.js` (capas, resortes de las teclas, foco) y `scene.js` (`createStage({ canvas, quality, hd, focusKey: 'T' })` con `pose`, `frame(dt)`, `compile()`, `size()`, `view()`, `pick(x, y)`, `project(v, out)`, `setTilt`, `setScrollShift`, `setVisible`, y `aim()` exportado). Úsalo como base y ajústalo a tu layout.
- `arquivos/codigo/motion/` trae la pantalla de carga (`loader.js`), el guion de poses (`track.js`), las marcas de texto (`beats.js` + `split.js`), los rótulos fijos al 3D (`callouts.js`), el HUD del switch (`hud.js`), la apertura (`intro.js`, con `prepareIntro`) y la escritura (`digite.js`). `arquivos/codigo/three/blueprint.js` proyecta el plano de la carga con la cámara que se acuesta hasta el hero.
- Secciones fijas con `position: sticky` (cuadro de una pantalla dentro de una sección alta) y pegadas con margen negativo de una pantalla, para que no haya tramo muerto entre ellas. Si usas pins de ScrollTrigger, créalos todos **antes** de Lenis o llama a `lenis.resize()` después.
- Favicon en `arquivos/favicon.svg`.
- `npm run build` genera `dist/`, HTML estático que se sube a cualquier hosting.

Sigue la guía del proyecto (`CLAUDE.md` o `AGENTS.md`) para comprobar el resultado sección por sección contra las imágenes de `arquivos/conceito/`.
