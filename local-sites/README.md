# local-sites

Genera una landing page sencilla para un negocio local a partir de su ficha pública (nombre, teléfono, dirección, horario, servicios y reseñas).

## Uso

```bash
# Todas las fichas de businesses/
node local-sites/generate.mjs

# Solo una ficha
node local-sites/generate.mjs local-sites/businesses/demo-techados.json
```

La página queda en `local-sites/dist/<slug>/index.html`. Es un único archivo HTML, sin dependencias, listo para subirlo a cualquier hosting estático.

## Formato de la ficha

| Campo | Obligatorio | Descripción |
| --- | --- | --- |
| `name` | sí | Nombre del negocio |
| `phone` o `address` | uno de los dos | Teléfono (botón "Llamar ahora") y/o dirección |
| `slug` | no | Nombre de la carpeta de salida. Si no existe, se usa `name` |
| `category` | no | Sector, por ejemplo "Techados" |
| `city` | no | Ciudad |
| `tagline` | no | Frase principal. Si no existe, se arma con categoría y ciudad |
| `hours` | no | Texto o lista de textos |
| `rating`, `reviewCount` | no | Valoración media y número de reseñas |
| `services` | no | Lista de servicios |
| `reviews` | no | Lista de `{ author, rating, text }` (máximo 6) |
| `mapsUrl` | no | Enlace https al perfil de Google Maps. Si no existe, se usa una búsqueda por nombre y dirección |
| `color` | no | Color de acento en hexadecimal, por ejemplo `#b45309` |

Todo el texto se escapa antes de escribirse en el HTML, así que las reseñas o los nombres con caracteres especiales no rompen la página.

## Notas

- `businesses/demo-techados.json` usa datos **ficticios** (teléfono de la serie 555, dirección y reseñas de ejemplo). Sirve solo para probar el generador.
- Las fichas reales deben basarse en información pública del negocio. Antes de publicar una web para un negocio, conviene confirmar que quiere tenerla.
- El generador no compra dominios, no publica nada y no envía mensajes. Solo escribe archivos en `dist/`.
