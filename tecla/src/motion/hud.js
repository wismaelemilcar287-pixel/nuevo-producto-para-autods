// HUD del switch: el recorrido (mm) y la línea de la gráfica siguen al vástago, que sigue al scroll. Las marcas
// (actuación a 2 mm, fin de recorrido a 4 mm) se encienden por tiempo cuando el vástago pasa por ellas.
import { gsap } from 'gsap';

export function switchHud(root) {
  const travel = root.querySelector('.travel');
  const line = root.querySelector('.chart__line');
  const dot = root.querySelector('.chart__dot');
  const act = root.querySelector('.chart__act');
  const end = root.querySelector('.chart__end');
  let last = -1, actOn = false, endOn = false;
  const x0 = 40, y0 = 134.4, x1 = 440, y1 = 42.6;
  return function update(press) {
    const mm = Math.round(press * 40) / 10;
    if (mm !== last) { travel.textContent = mm.toFixed(1); last = mm; }
    line.setAttribute('stroke-dashoffset', String(1000 - press * 1000));
    dot.setAttribute('cx', String(x0 + (x1 - x0) * press));
    dot.setAttribute('cy', String(y0 + (y1 - y0) * press));
    const a = press >= 0.5, e = press >= 0.995;
    if (a !== actOn) { actOn = a; gsap.to(act, { opacity: a ? 1 : 0.18, duration: a ? 0.6 : 0.3, ease: a ? 'expo.out' : 'power3.in', overwrite: true }); }
    if (e !== endOn) { endOn = e; gsap.to(end, { opacity: e ? 1 : 0.18, duration: e ? 0.6 : 0.3, ease: e ? 'expo.out' : 'power3.in', overwrite: true }); }
  };
}
