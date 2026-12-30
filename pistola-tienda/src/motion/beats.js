// Marcas de texto fijas a un pin: cada una tiene una ventana [a, b) en el progreso del pin.
// El texto no se scrubea: cuando el progreso entra en la ventana, entra por tiempo (máscara de línea, expo.out);
// cuando sale, sale por tiempo (power3.in). Al desplazarse hacia abajo, entra por abajo y sale por arriba; hacia
// arriba, al revés. Así ningún título se queda detenido a medio camino de la máscara.
import { gsap } from 'gsap';
import { showLines, hideLines, split } from './split.js';

export function beats(items, { reduced = false } = {}) {
  const list = items.map(({ el, a, b }) => {
    const parts = [...el.querySelectorAll('[data-split]')];
    parts.forEach(split);
    return { el, a, b, parts, timer: null };
  });
  let active = -1;

  function enter(i, dir) {
    const it = list[i];
    it.timer?.kill();
    gsap.set(it.el, { visibility: 'visible' });
    it.el.classList.add('is-on');
    // rótulo, título y texto de apoyo entran en cascada
    it.parts.forEach((p, k) => showLines(p, { dir, delay: k * 0.07 + (dir > 0 ? 0.08 : 0), instant: reduced }));
  }
  function leave(i, dir) {
    const it = list[i];
    it.el.classList.remove('is-on');
    it.parts.forEach((p) => hideLines(p, { dir, instant: reduced }));
    it.timer = gsap.delayedCall(reduced ? 0 : 0.6, () => gsap.set(it.el, { visibility: 'hidden' }));
  }

  return {
    update(p, dir = 1) {
      const next = list.findIndex((it) => p >= it.a && p < it.b);
      if (next === active) return;
      if (active >= 0) leave(active, dir);
      if (next >= 0) enter(next, dir);
      active = next;
    },
    get active() { return active; },
  };
}
