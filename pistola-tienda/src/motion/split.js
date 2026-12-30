// Líneas con máscara (SplitText con mask: 'lines'). La máscara tiene holgura arriba y abajo (base.css, .ln-mask),
// así que la línea oculta tiene que salir más del 100% de su propia altura: HIDE = 140% pasa la holgura con acento.
// El estado (visible o no) sobrevive al re-split del autoSplit (resize, cambio de fuente).
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { EASE } from './ease.js';

gsap.registerPlugin(SplitText);

export const HIDE = 140;

export function split(el) {
  if (el._ln) return el._ln;
  const state = { lines: [], shown: false, el };
  el._ln = state;
  SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit(self) {
      state.lines = self.lines;
      gsap.set(self.lines, { yPercent: state.shown ? 0 : HIDE });
    },
  });
  return state;
}

/** entra: cada línea sube desde dentro de la máscara. dir 1 = viene de abajo, −1 = viene de arriba */
export function showLines(el, { delay = 0, stagger = 0.075, duration = 1.05, dir = 1, instant = false } = {}) {
  const s = split(el);
  s.shown = true;
  gsap.killTweensOf(s.lines);
  if (instant) return gsap.set(s.lines, { yPercent: 0 });
  return gsap.fromTo(s.lines, { yPercent: HIDE * dir }, { yPercent: 0, duration, ease: EASE.out, stagger, delay, overwrite: true });
}

/** sale: las líneas dejan la máscara por el lado opuesto al que entraron (dir 1 = hacia arriba) */
export function hideLines(el, { delay = 0, stagger = 0.035, duration = 0.42, dir = 1, instant = false } = {}) {
  const s = split(el);
  s.shown = false;
  gsap.killTweensOf(s.lines);
  if (instant) return gsap.set(s.lines, { yPercent: HIDE });
  return gsap.to(s.lines, { yPercent: -HIDE * dir, duration, ease: EASE.in, stagger, delay, overwrite: true });
}
