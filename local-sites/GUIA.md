# Guía: crear landings para negocios locales

## Qué muestra el video

El video muestra un proceso de ocho pasos. Estos son los textos en pantalla, traducidos:

1. Usar Claude junto con Google Maps.
2. Buscar un negocio en Google Maps.
3. Copiar toda la información del negocio.
4. Pegar esa información y construir una web con IA.
5. Tener la web lista (el video dice "$10k website ready", pero no queda claro qué significa esa cifra).
6. Conseguir el teléfono del negocio y llamarle para venderle.
7. Cuando el cliente paga, publicar la web.
8. Comprar un dominio y quedar en línea.

No se pudo transcribir la narración, así que esta lista solo viene de los textos en pantalla.

## Proceso con el generador de este repositorio

1. **Elige sector y ciudad.** Por ejemplo, techadores en una ciudad concreta.
2. **Busca negocios en Google Maps.** Prioriza los que tienen reseñas buenas y una web pobre o inexistente.
3. **Copia los datos públicos a mano** en una ficha nueva dentro de `local-sites/businesses/`. Puedes partir de `demo-techados.json` y cambiar los valores. El formato está en `local-sites/README.md`.
4. **Genera la página:**

   ```bash
   node local-sites/generate.mjs local-sites/businesses/<nombre-de-tu-ficha>.json
   ```

5. **Revisa la página en el móvil:** abre `local-sites/dist/<slug>/index.html`.
6. **Llama al negocio** con el guion de abajo.
7. **Si acepta,** cobra y pide lo que falte: logo, fotos, dominio que quiere.
8. **Publica** la carpeta `dist/<slug>/` en un hosting estático y conecta el dominio.

Tiempo estimado por negocio: entre 30 y 50 minutos. Es una estimación, no una medición.

## Guion corto para la llamada

> Hola, buenos días. Soy [tu nombre]. Preparé una página de muestra para [nombre del negocio] con la información pública de su perfil de Google. ¿Le puedo enviar el enlace por WhatsApp o correo para que la vea?

No digas que eres la empresa del negocio ni que ya tienes su aprobación.

## Precios de referencia

Son estimaciones para tu oferta. Las fuentes de mercado están en la conversación.

| Oferta | Precio sugerido (USD) |
|---|---|
| Landing básica (generada con el script) | $200 a $400 |
| Landing personalizada | $500 a $1,000 |
| Mantenimiento mensual (hosting, dominio, cambios menores) | $15 a $30 al mes |

## Reglas importantes

- **Llamadas en frío:** antes de llamar, revisa las reglas de telemarketing de tu país. En muchos lugares hay horarios permitidos y listas de "no llamar".
- **Datos:** usa solo información pública del negocio. No uses fotos si no tienes derecho a usarlas.
- **Consentimiento:** no publiques una web para un negocio que no la haya aceptado.
- **Google Maps:** copia los datos a mano. El scraping automatizado de Google Maps va contra sus condiciones de uso.
- **Datos de ejemplo:** las fichas de `demo-techados.json` son ficticias. No las uses con clientes reales.

## Siguiente paso

Dime la ciudad y el sector, o pega los datos públicos de un negocio, y genero su página.
