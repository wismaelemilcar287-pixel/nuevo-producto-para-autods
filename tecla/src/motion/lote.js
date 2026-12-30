// Odómetro y rayas del lote. El número sigue al scroll, pero cada dígito gira por tiempo (gsap, expo.out) para que
// nunca se quede a medio giro. 001 → 128 sobre el tramo del lote; las 300 rayas se encienden hasta 212 con el scroll.
import { gsap } from 'gsap';

const RAYAS = 300;
const ENCENDIDAS = 212;   // reservados del lote 03
const ULTIMO = 128;       // el número del lote que se graba en el case
const clamp = (v) => Math.min(1, Math.max(0, v));

/** root: el bloque del lote (con .odo__col y .lbar). Devuelve set(p): p = progreso de la sección 0..1 */
export function lote(root) {
  const strips = [...root.querySelectorAll('.odo__col')].map((col) => {
    const s = document.createElement('span');
    s.className = 'odo__strip';
    for (let d = 0; d < 10; d++) { const n = document.createElement('span'); n.textContent = String(d); s.append(n); }
    col.append(s);
    return { s, d: 0 };
  });

  const bar = root.querySelector('.lbar');
  const rayas = Array.from({ length: RAYAS }, () => {
    const i = document.createElement('i');
    bar.append(i);
    return i;
  });

  let num = -1, lit = -1;
  return function set(p) {
    // el tramo útil del lote: entre 0.35 y 0.95 del progreso de la sección
    const k = clamp((p - 0.35) / 0.6);
    const n = Math.min(ULTIMO, 1 + Math.round(k * (ULTIMO - 1)));
    if (n !== num) {
      num = n;
      const str = String(n).padStart(3, '0');
      strips.forEach((c, j) => {
        const d = Number(str[j]);
        if (d !== c.d) {
          c.d = d;
          gsap.to(c.s, { yPercent: -d * 10, duration: 0.7, ease: 'expo.out', overwrite: true });
        }
      });
    }
    const m = Math.round(k * ENCENDIDAS);
    if (m !== lit) {
      lit = m;
      for (let i = 0; i < RAYAS; i++) rayas[i].classList.toggle('on', i < m);
    }
  };
}
