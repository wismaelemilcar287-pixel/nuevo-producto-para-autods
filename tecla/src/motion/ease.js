// Las curvas del sitio, en un solo lugar (las mismas de tokens.css).
//   out  entradas: rápida al principio y larga al aterrizar (expo.out)
//   in   salidas: contiene y acelera (power3.in), siempre más corta que la entrada
//   io   desplazamientos grandes que empiezan y terminan quietos (selector, piezas del gimbal)
export const EASE = {
  out: 'expo.out',
  in: 'power3.in',
  io: 'expo.inOut',
};
