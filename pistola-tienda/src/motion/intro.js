// Apertura: las ocho piezas caen a su sitio, de la carcasa hacia afuera, y el contador va de 00 a 08. Es el propio hero.
// Empieza cuando la pantalla de carga (loader.js) ya se fue: el canvas aparece debajo.
import { gsap } from 'gsap';

export function dropParts(model, { skip = false, invalidate, count }) {
  const parts = model.parts;
  if (skip) {
    parts.forEach((g) => { g.userData.drop = 0; });
    model.apply();
    invalidate();
    count(parts.length);
    return Promise.resolve();
  }
  model.apply();
  invalidate();
  return new Promise((resolve) => {
    let landed = 0;
    const tl = gsap.timeline({
      onUpdate: () => { model.apply(); invalidate(); },
      onComplete: resolve,
    });
    parts.forEach((g, k) => {
      tl.to(g.userData, {
        drop: 0,
        duration: 0.9,
        ease: 'power3.in',
        onComplete: () => { landed++; count(landed); },
      }, 0.2 + k * 0.12);
    });
  });
}
