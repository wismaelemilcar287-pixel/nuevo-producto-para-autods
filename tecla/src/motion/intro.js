// Apertura: el case vacío aparece con los switches a la vista y las 75 teclas caen en su lugar, en un barrido de
// izquierda a derecha; cada una se hunde un poco al aterrizar y el contador va de 00 a 75. Es el propio hero.
// Empieza cuando la pantalla de carga (loader.js) ya acostó el plano sobre los switches: el canvas aparece debajo de las
// líneas.
import { gsap } from 'gsap';
import { KEYS } from '../three/layout.js';

// altura desde la que caen las teclas (mm): en el celular vertical la cámara está alta y 240 mm todavía quedan dentro
// de la pantalla; ahí empiezan fuera de ella, para que el case aparezca vacío cuando el plano de la carga se posa en él
const dropFor = (stage) => { const { W, H } = stage.size(); return W / H < 0.8 ? 820 : 240; };

/** las teclas suben antes del primer cuadro (que se dibuja todavía oculto, durante la carga) */
export function prepareIntro(stage) {
  const drop = dropFor(stage);
  stage.kb.state.forEach((st) => { st.drop = drop; st.spin = 1; });
  stage.kb.markDirty();
}

// lead: cuánto aparece el canvas antes de que caiga la primera tecla (al venir de la carga, el case ya está dibujado por las líneas)
export function intro({ el, stage, reduced, onReveal, delay = 0.15, lead = 0.45, fade = 0.9 }) {
  const n = el.querySelector('.intro__n');
  const kb = stage.kb;
  const canvas = stage.renderer.domElement;
  if (reduced) {
    el.remove();
    onReveal();
    return;
  }
  // orden de caída: barrido diagonal con un poco de azar
  const order = KEYS.map((k) => ({ k, d: (k.x + 160) / 320 * 1.05 + k.row * 0.07 + Math.random() * 0.12 }));
  prepareIntro(stage);
  const fall = dropFor(stage) > 240 ? 0.62 : 0.5;
  let landed = 0;
  gsap.set(canvas, { opacity: 0 });
  const tl = gsap.timeline({ delay, onUpdate: () => { kb.markDirty(); stage.invalidate(); } });
  tl.to(canvas, { opacity: 1, duration: fade, ease: 'power2.out' }, 0);
  for (const { k, d } of order) {
    const st = kb.state[k.i];
    tl.to(st, { drop: 0, spin: 0, duration: fall, ease: 'power3.in', onComplete: () => {
      st.vel = 70; // el "clac": el resorte se hunde y vuelve
      landed++;
      n.textContent = String(landed).padStart(2, '0');
    } }, lead + d);
  }
  tl.add(() => {
    gsap.to(el.querySelector('.intro__count'), { opacity: 0, y: -8, duration: 0.5, ease: 'power3.in', onComplete: () => el.remove() });
    onReveal();
  }, '-=0.25'); // el título sube mientras las últimas teclas, a la derecha, todavía aterrizan
}
