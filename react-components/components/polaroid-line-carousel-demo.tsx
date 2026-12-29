"use client"

import PolaroidLineCarousel from "./ui/polaroid-line-carousel"
import type { PolaroidLineCarouselProps, Slide } from "./ui/polaroid-line-carousel"

/**
 * Seis fotos de paisaje en un tendedero, ocupando toda la pantalla. Las fotos (cuadradas, en WebP) están en la carpeta
 * public/polaroid-line-carousel del proyecto; photos cambia esa carpeta (un basePath de Next.js, un CDN). Las demás props
 * van directo al carrusel.
 */
export const demoSlides = (photos = "/polaroid-line-carousel"): Slide[] => [
  { image: `${photos}/acima-das-nuvens.webp`, title: "Sobre las nubes", caption: "Valais, Suiza: el amanecer a 3,100 m." },
  { image: `${photos}/lago-de-vidro.webp`, title: "Lago de cristal", caption: "Lago di Braies, un bote de remos al mediodía." },
  { image: `${photos}/vale-dourado.webp`, title: "Valle dorado", caption: "La luz del final de la tarde bajando por la sierra." },
  { image: `${photos}/linha-da-neve.webp`, title: "Línea de nieve", caption: "Pinos, el lecho del río y la sierra alta." },
  { image: `${photos}/serras-azuis.webp`, title: "Sierras azules", caption: "Siete capas de niebla antes del anochecer." },
  { image: `${photos}/ponte-da-cascata.webp`, title: "Puente de la cascada", caption: "Multnomah Falls después de la lluvia." },
]

export default function PolaroidLineCarouselDemo({ photos, ...props }: { photos?: string } & PolaroidLineCarouselProps) {
  return <PolaroidLineCarousel slides={demoSlides(photos)} {...props} />
}
